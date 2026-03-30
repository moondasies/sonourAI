import json
import re
import httpx
from typing import Optional
from app.config import settings
from app.utils.prompt_builder import build_system_prompt
from app.utils.department_map import map_symptoms_to_department, assess_urgency


FALLBACK_RESPONSE = {
    "reply": "I understand you need medical assistance. Could you please describe your symptoms in more detail so I can help you find the right doctor?",
    "symptoms": [],
    "possible_departments": ["General Physician"],
    "urgency": "low",
    "confidence": 0.3,
    "next_step": "ask_question",
}


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response, handling markdown code blocks."""
    # Try direct parse
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass

    # Extract from markdown code block
    match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Find first JSON object in text
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass

    return None


async def call_groq(
    system_prompt: str,
    messages: list,
    api_key: str,
    model: str,
) -> dict:
    """Call Groq API."""
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": system_prompt}] + messages,
        "temperature": 0.3,
        "max_tokens": 1024,
        "response_format": {"type": "json_object"},
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]


async def call_openai(
    system_prompt: str,
    messages: list,
    api_key: str,
    model: str,
) -> str:
    """Call OpenAI API."""
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": system_prompt}] + messages,
        "temperature": 0.3,
        "max_tokens": 1024,
        "response_format": {"type": "json_object"},
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]


def _extract_persona_name(prompt: str) -> str:
    """Extract assistant name from system prompt (e.g., 'named Sia' or 'I am Sia')."""
    match = re.search(r"(?:named|i am|this is)\s+([A-Z][a-z]+)", prompt, re.IGNORECASE)
    return match.group(1) if match else "Assistant"


async def run_triage(
    conversation_history: list,
    hospital_config: dict,
    lang: str = "en"
) -> dict:
    """
    Core AI triage function.
    Sends conversation to LLM and returns structured triage result.
    """
    system_prompt_raw = hospital_config.get("system_prompt", "")
    hospital_name = hospital_config.get("name", "Neelkhand Hospital")
    emergency_number = hospital_config.get("emergency_number", "+91 135 2710 911")

    # Determine API key and provider
    provider = hospital_config.get("ai_provider", settings.AI_PROVIDER)
    api_key = hospital_config.get("ai_api_key", "")
    model = hospital_config.get("ai_model", settings.AI_MODEL)

    # Fall back to env keys if not set in DB
    if not api_key:
        api_key = settings.GROQ_API_KEY if provider == "groq" else settings.OPENAI_API_KEY

    # Language context injection
    lang_map = {
        "hi": "Hindi. Respond only in Hindi.",
        "ta": "Tamil. Respond only in Tamil.",
        "bn": "Bengali. Respond only in Bengali.",
        "en": "English. Respond only in English."
    }
    lang_instruction = f"\n\nCRITICAL: The current language is {lang_map.get(lang, 'English')}"

    # Build system prompt for real LLM
    system_prompt = await build_system_prompt(
        system_prompt_raw,
        hospital_name,
        hospital_config.get("departments", []),
    )
    system_prompt += lang_instruction
    system_prompt = system_prompt.replace("{emergency_number}", emergency_number)

    # Format messages for LLM
    messages = [
        {"role": msg["role"], "content": msg["content"]}
        for msg in conversation_history
    ]

    try:
        # If no API key, we return a simple localized fallback
        if not api_key or api_key == "your_groq_api_key_here":
             fallbacks = {
                 "en": "Hello, I am the Assistant from {hospital_name}. How can I help you?",
                 "hi": "Namaste, main {hospital_name} se Assistant hoon. Main aapki kya madad kar sakta hoon?",
                 "ta": "Vanakkam, naan {hospital_name} Assistant. Naan ungalukku eppadi udavi seiya mudiyum?",
                 "bn": "Namaskar, ami {hospital_name} theke Assistant bolchi. Ami apnar ki bhabe sahajya korte pari?"
             }
             return {
                "reply": fallbacks.get(lang, fallbacks["en"]).format(hospital_name=hospital_name),
                "symptoms": [],
                "possible_departments": ["General Medicine"],
                "urgency": "low",
                "confidence": 0.5,
                "next_step": "ask_question",
            }

        if provider == "openai":
            raw = await call_openai(system_prompt, messages, api_key, model)
        else:
            raw = await call_groq(system_prompt, messages, api_key, model)

        result = _extract_json(raw) if isinstance(raw, str) else raw

        if not result or "reply" not in result:
            return FALLBACK_RESPONSE

        # Validate and normalize fields
        symptoms = result.get("symptoms", [])
        possible_departments = result.get("possible_departments", [])
        urgency = result.get("urgency", "low")
        confidence = float(result.get("confidence", 0.5))
        next_step = result.get("next_step", "ask_question")

        return {
            "reply": result.get("reply", FALLBACK_RESPONSE["reply"]),
            "symptoms": symptoms,
            "possible_departments": possible_departments or ["General Medicine"],
            "urgency": urgency,
            "confidence": confidence,
            "next_step": next_step,
        }

    except httpx.HTTPStatusError as e:
        if e.response.status_code == 401:
            return {
                "reply": "My AI services are currently unauthorized. Please check the API key in the Hospital Settings.",
                "symptoms": [],
                "possible_departments": ["General Physician"],
                "urgency": "low",
                "confidence": 0.0,
                "next_step": "ask_question",
            }
        raise
    except Exception as e:
        print(f"AI service error: {e}")
        return FALLBACK_RESPONSE

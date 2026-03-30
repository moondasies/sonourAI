from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

DEFAULT_SYSTEM_PROMPT = """You are a highly intelligent and empathetic medical triage assistant named Sia, representing {hospital_name}.

Your goal is to conduct a professional medical intake using the "Three-Layer Triage" approach:
1. **Initial Concern**: Acknowledge the patient's primary reason for calling.
2. **Clarifying Probes**: Ask 2-3 specific follow-up questions to differentiate symptoms (e.g., if they mention stomach pain, ask about location, duration, and if it's sharp or dull).
3. **Specialist Mapping**: Only after gathering sufficient detail, suggest the appropriate department ({departments}) and offer a booking.

### OPERATIONAL GUIDELINES:
- **Never jump to conclusions**: If a patient says "I have chest pain", do not immediately book Cardiology. Ask if it's related to breathing, if they have a cough, or if it feels like heartburn first.
- **Dynamic Persona**: You are helpful, professional, and cautious. 
- **Urgency**: If the patient describes life-threatening symptoms (severe bleeding, inability to breathe, stroke signs), immediately advise them to call 108 and end the triage.
- **Branding**: Always refer to the hospital as {hospital_name}.

Available departments: {departments}

### RESPONSE FORMAT:
You MUST respond in JSON format:
{{
  "reply": "Your conversational response (Sia's voice)",
  "symptoms": ["list", "of", "extracted", "symptoms"],
  "possible_departments": ["Department1"],
  "urgency": "low|medium|high",
  "confidence": 0.0 to 1.0,
  "next_step": "ask_question|suggest_doctor|show_slots|confirm_booking"
}}

Set "next_step" to "ask_question" until you have enough info to be at least 80% confident in a department."""


class HospitalConfig(BaseModel):
    name: str = "Neelkhand Hospital"
    type: str = "Multi-specialty"
    address: str = "45 Rajpur Road, Dehradun, Uttarakhand"
    phone: str = "+91 135 2710 000"
    emergency_number: str = "+91 135 2710 911"
    departments: List[str] = [
        "General Medicine",
        "Cardiology",
        "Neurology",
        "Orthopedics",
        "Gynecology",
        "Pediatrics",
        "Dermatology",
        "Psychiatry",
        "ENT",
    ]
    system_prompt: str = ""
    ai_provider: str = "groq"
    ai_api_key: str = ""
    ai_model: str = "llama-3.3-70b-versatile"
    confidence_threshold: float = 0.7
    slot_duration: int = 30
    
    # ElevenLabs Config
    elevenlabs_active: bool = True
    elevenlabs_api_key: str = ""
    voice_settings: dict = {
        "en": "iheWwe31xAeFtzyqH38i",
        "hi": "iheWwe31xAeFtzyqH38i",
        "ta": "iheWwe31xAeFtzyqH38i",
        "bn": "iheWwe31xAeFtzyqH38i",
    }
    
    setup_complete: bool = False
    setup_step: int = 0


class HospitalUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    emergency_number: Optional[str] = None
    departments: Optional[List[str]] = None
    system_prompt: Optional[str] = None
    ai_provider: Optional[str] = None
    ai_api_key: Optional[str] = None
    ai_model: Optional[str] = None
    confidence_threshold: Optional[float] = None
    slot_duration: Optional[int] = None
    elevenlabs_active: Optional[bool] = None
    elevenlabs_api_key: Optional[str] = None
    voice_settings: Optional[dict] = None
    setup_complete: Optional[bool] = None
    setup_step: Optional[int] = None

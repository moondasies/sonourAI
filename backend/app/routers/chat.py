from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from bson import ObjectId

from app.database import get_collection
from app.services.ai_service import run_triage, call_groq
from app.services.slot_service import get_available_slots, book_slot
from app.services.tts_service import generate_speech
from app.utils.websocket_manager import manager
from app.config import settings

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None
    patient_name: Optional[str] = None
    patient_phone: Optional[str] = None
    lang: str = "en"


class BookingConfirm(BaseModel):
    conversation_id: str
    doctor_id: str
    date: str
    time_slot: str
    patient_name: str
    patient_phone: Optional[str] = None
    department: str
    symptoms: List[str] = []


def _safe_id(obj_id):
    return str(obj_id) if obj_id else None


@router.post("/chat")
async def chat(req: ChatRequest):
    """Main triage chat endpoint with ElevenLabs TTS integration."""
    conv_col = get_collection("conversations")
    hospital_col = get_collection("hospital")

    # Load hospital config
    hospital = await hospital_col.find_one({}) or {}
    
    # Load or create conversation
    if req.conversation_id:
        try:
            conv = await conv_col.find_one({"_id": ObjectId(req.conversation_id)})
        except Exception:
            conv = None
    else:
        conv = None

    if not conv:
        conv = {
            "patient_name": req.patient_name or "Anonymous Patient",
            "messages": [],
            "extracted_symptoms": [],
            "assigned_department": None,
            "suggested_doctor": None,
            "booking_status": "pending",
            "appointment_id": None,
            "urgency": "low",
            "language": req.lang,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }
        result = await conv_col.insert_one(conv)
        conv["_id"] = result.inserted_id

    # Append user message
    user_msg = {"role": "user", "content": req.message, "timestamp": datetime.utcnow()}
    conv["messages"].append(user_msg)

    # Call AI triage
    triage_result = await run_triage(conv["messages"], hospital, lang=req.lang)

    reply = triage_result["reply"]
    symptoms = triage_result["symptoms"]
    possible_departments = triage_result["possible_departments"]
    urgency = triage_result["urgency"]
    next_step = triage_result["next_step"]

    # Update conversation state
    if symptoms:
        existing = set(conv.get("extracted_symptoms", []))
        existing.update(symptoms)
        conv["extracted_symptoms"] = list(existing)

    if possible_departments:
        conv["assigned_department"] = possible_departments[0]

    assistant_msg = {"role": "assistant", "content": reply, "timestamp": datetime.utcnow()}
    conv["messages"].append(assistant_msg)
    
    await conv_col.update_one(
        {"_id": conv["_id"]},
        {"$set": {
            "messages": conv["messages"],
            "extracted_symptoms": conv["extracted_symptoms"],
            "assigned_department": conv.get("assigned_department"),
            "urgency": urgency,
            "updated_at": datetime.utcnow(),
        }}
    )

    # ElevenLabs TTS
    audio_base64 = None
    # Use hospital settings OR environment fallback
    eleven_active = hospital.get("elevenlabs_active", True) # Default to True if in .env
    eleven_key = hospital.get("elevenlabs_api_key") or settings.ELEVENLABS_API_KEY
    
    if eleven_active and eleven_key:
        voice_ids = hospital.get("voice_settings", {})
        # Map lang to Voice ID, fallback to en, then to settings
        voice_id = voice_ids.get(req.lang)
        if not voice_id:
            if req.lang == 'hi': voice_id = settings.ELEVENLABS_VOICE_ID_HI
            elif req.lang == 'ta': voice_id = settings.ELEVENLABS_VOICE_ID_TA
            elif req.lang == 'bn': voice_id = settings.ELEVENLABS_VOICE_ID_BN
            else: voice_id = settings.ELEVENLABS_VOICE_ID_EN

        audio_content = await generate_speech(reply, voice_id, eleven_key)
        if audio_content:
            import base64
            audio_base64 = base64.b64encode(audio_content).decode('utf-8')
            print(f"TTS Success: {len(audio_content)} bytes generated for {req.lang}")
        else:
            print(f"TTS Failed: Audio generation returned None for {req.lang}")
    else:
        print(f"TTS Skipped: Active={eleven_active}, Key={bool(eleven_key)}")

    # Broadcast for dashboard
    await manager.broadcast({
        "type": "NEW_CONVERSATION",
        "data": {
            "id": str(conv["_id"]),
            "assigned_department": conv.get("assigned_department"),
            "urgency": urgency,
            "patient_name": conv.get("patient_name")
        }
    })

    return {
        "conversation_id": str(conv["_id"]),
        "reply": reply,
        "audio": audio_base64,
        "next_step": next_step,
        "urgency": urgency,
    }


@router.post("/chat/finish/{conv_id}")
async def finish_conversation(conv_id: str):
    """Generate summary and intent for the call log."""
    conv_col = get_collection("conversations")
    hospital_col = get_collection("hospital")
    
    conv = await conv_col.find_one({"_id": ObjectId(conv_id)})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    hospital = await hospital_col.find_one({}) or {}
    api_key = hospital.get("ai_api_key") or settings.GROQ_API_KEY
    model = hospital.get("ai_model") or settings.AI_MODEL
    
    # Build transcript
    transcript = ""
    for m in conv["messages"]:
        transcript += f"{m['role'].upper()}: {m['content']}\n"
        
    prompt = f"""Analyze this medical call transcript and return a JSON object with:
"summary": a 3-5 sentence summary of the call.
"intent": the patient's primary goal (e.g., booking, inquiry).
"recommended_action": next steps for the hospital staff.

Transcript:
{transcript}"""

    try:
        raw_analysis = await call_groq(prompt, [], api_key, model)
        from app.services.ai_service import _extract_json
        analysis = _extract_json(raw_analysis)
        
        await conv_col.update_one(
            {"_id": ObjectId(conv_id)},
            {"$set": {
                "summary": analysis.get("summary", "No summary available"),
                "intent": analysis.get("intent", "General Inquiry"),
                "recommended_action": analysis.get("recommended_action", "Follow up if needed"),
                "booking_status": "booked" if conv.get("appointment_id") else "not booked",
                "updated_at": datetime.utcnow()
            }}
        )
    except Exception as e:
        print(f"Post-call analysis error: {e}")
        
    return {"status": "success"}


@router.post("/chat/book")
async def confirm_booking(req: BookingConfirm):
    """Confirm and finalize an appointment booking."""
    conv_col = get_collection("conversations")

    appointment = await book_slot(
        doctor_id=req.doctor_id,
        date_str=req.date,
        time_slot=req.time_slot,
        patient_name=req.patient_name,
        patient_phone=req.patient_phone or "",
        symptoms=req.symptoms,
        department=req.department,
        conversation_id=req.conversation_id,
    )

    if not appointment:
        raise HTTPException(status_code=409, detail="Slot no longer available. Please choose another.")

    # Update conversation booking status
    try:
        await conv_col.update_one(
            {"_id": ObjectId(req.conversation_id)},
            {"$set": {
                "booking_status": "booked",
                "appointment_id": appointment["id"],
                "updated_at": datetime.utcnow(),
            }},
        )
    except Exception:
        pass

    # Broadcast new booking for real-time dashboard
    await manager.broadcast({
        "type": "NEW_APPOINTMENT",
        "data": appointment
    })

    return {
        "success": True,
        "appointment": appointment,
        "message": f"Appointment confirmed! {appointment['doctor_name']} on {appointment['date']} at {appointment['time_slot']}.",
    }


class NewConvRequest(BaseModel):
    patient_name: Optional[str] = None
    lang: str = "en"


@router.post("/chat/new")
async def new_conversation(req: Optional[NewConvRequest] = None):
    """Start a fresh conversation session."""
    conv_col = get_collection("conversations")
    name = req.patient_name if req and req.patient_name else "Anonymous Patient"
    lang = req.lang if req else "en"
    
    conv = {
        "patient_name": name,
        "messages": [],
        "extracted_symptoms": [],
        "assigned_department": None,
        "suggested_doctor": None,
        "booking_status": "pending",
        "appointment_id": None,
        "urgency": "low",
        "language": lang,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = await conv_col.insert_one(conv)
    return {"conversation_id": str(result.inserted_id)}

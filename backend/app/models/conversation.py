from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class Message(BaseModel):
    role: str       # "user" | "assistant"
    content: str
    timestamp: datetime = None


class ConversationResponse(BaseModel):
    id: str
    patient_name: Optional[str]
    messages: List[Message]
    extracted_symptoms: List[str]
    assigned_department: Optional[str]
    suggested_doctor: Optional[str]
    booking_status: str   # pending | booked | not booked | cancelled
    appointment_id: Optional[str]
    urgency: Optional[str]
    
    # New Analytics fields
    language: str = "en"
    summary: Optional[str] = None
    intent: Optional[str] = None
    recommended_action: Optional[str] = None
    
    created_at: datetime
    updated_at: datetime

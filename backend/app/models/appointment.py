from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class AppointmentCreate(BaseModel):
    patient_name: str
    patient_phone: Optional[str] = None
    doctor_id: str
    doctor_name: str
    department: str
    date: str        # "2024-01-15"
    time_slot: str   # "11:30"
    symptoms: List[str] = []
    conversation_id: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: Optional[str] = None  # scheduled / completed / cancelled


class AppointmentResponse(BaseModel):
    id: str
    patient_name: str
    patient_phone: Optional[str]
    doctor_id: str
    doctor_name: str
    department: str
    date: str
    time_slot: str
    symptoms: List[str]
    conversation_id: Optional[str]
    status: str
    created_at: datetime

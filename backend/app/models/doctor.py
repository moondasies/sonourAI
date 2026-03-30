from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId


class TimeRange(BaseModel):
    start: str  # "09:00"
    end: str    # "17:00"


class DoctorCreate(BaseModel):
    name: str
    department: str
    working_days: List[str]
    time_range: TimeRange
    slot_duration: int = 30
    is_active: bool = True


class DoctorUpdate(BaseModel):
    name: Optional[str] = None
    department: Optional[str] = None
    working_days: Optional[List[str]] = None
    time_range: Optional[TimeRange] = None
    slot_duration: Optional[int] = None
    is_active: Optional[bool] = None


class DoctorResponse(BaseModel):
    id: str
    name: str
    department: str
    working_days: List[str]
    time_range: TimeRange
    slot_duration: int
    is_active: bool
    created_at: datetime

    class Config:
        json_encoders = {ObjectId: str}

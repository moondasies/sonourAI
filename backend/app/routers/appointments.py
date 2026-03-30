from fastapi import APIRouter, HTTPException
from bson import ObjectId
from datetime import datetime
from typing import List, Optional

from app.database import get_collection
from app.models.appointment import AppointmentCreate, AppointmentUpdate
from app.utils.websocket_manager import manager

router = APIRouter()


def appt_to_response(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "patient_name": doc.get("patient_name", ""),
        "patient_phone": doc.get("patient_phone", ""),
        "doctor_id": doc.get("doctor_id", ""),
        "doctor_name": doc.get("doctor_name", ""),
        "department": doc.get("department", ""),
        "date": doc.get("date", ""),
        "time_slot": doc.get("time_slot", ""),
        "symptoms": doc.get("symptoms", []),
        "conversation_id": doc.get("conversation_id"),
        "status": doc.get("status", "scheduled"),
        "created_at": doc.get("created_at", datetime.utcnow()),
    }


@router.get("/", response_model=List[dict])
async def list_appointments(status: Optional[str] = None, department: Optional[str] = None):
    col = get_collection("appointments")
    query = {}
    if status:
        query["status"] = status
    if department:
        query["department"] = department
    appointments = await col.find(query).sort("date", -1).to_list(500)
    return [appt_to_response(a) for a in appointments]


@router.post("/", response_model=dict, status_code=201)
async def create_appointment(data: AppointmentCreate):
    col = get_collection("appointments")

    # Check for double booking
    existing = await col.find_one({
        "doctor_id": data.doctor_id,
        "date": data.date,
        "time_slot": data.time_slot,
        "status": "scheduled",
    })
    if existing:
        raise HTTPException(status_code=409, detail="This slot is already booked")

    doc = data.model_dump()
    doc["status"] = "scheduled"
    doc["created_at"] = datetime.utcnow()

    result = await col.insert_one(doc)
    doc["_id"] = result.inserted_id
    response = appt_to_response(doc)

    # Broadcast new appointment
    await manager.broadcast({"type": "NEW_APPOINTMENT", "data": response})

    return response


@router.get("/{appt_id}", response_model=dict)
async def get_appointment(appt_id: str):
    col = get_collection("appointments")
    try:
        doc = await col.find_one({"_id": ObjectId(appt_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appt_to_response(doc)


@router.put("/{appt_id}")
async def update_appointment(appt_id: str, data: AppointmentUpdate):
    col = get_collection("appointments")
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    try:
        result = await col.update_one({"_id": ObjectId(appt_id)}, {"$set": update_data})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment ID")
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    doc = await col.find_one({"_id": ObjectId(appt_id)})
    response = appt_to_response(doc)

    # Broadcast update
    await manager.broadcast({"type": "UPDATE_APPOINTMENT", "data": response})

    return response


@router.delete("/{appt_id}")
async def cancel_appointment(appt_id: str):
    col = get_collection("appointments")
    try:
        result = await col.update_one(
            {"_id": ObjectId(appt_id)},
            {"$set": {"status": "cancelled"}},
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment ID")
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Broadcast cancellation
    await manager.broadcast({
        "type": "UPDATE_APPOINTMENT", 
        "data": {"id": appt_id, "status": "cancelled"}
    })

    return {"message": "Appointment cancelled"}


@router.get("/stats/summary")
async def appointment_stats():
    col = get_collection("appointments")
    total = await col.count_documents({})
    scheduled = await col.count_documents({"status": "scheduled"})
    completed = await col.count_documents({"status": "completed"})
    cancelled = await col.count_documents({"status": "cancelled"})

    today = datetime.utcnow().strftime("%Y-%m-%d")
    today_count = await col.count_documents({"date": today, "status": "scheduled"})

    return {
        "total": total,
        "scheduled": scheduled,
        "completed": completed,
        "cancelled": cancelled,
        "today": today_count,
    }

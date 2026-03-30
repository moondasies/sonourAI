from fastapi import APIRouter, HTTPException
from bson import ObjectId
from datetime import datetime
from typing import List

from app.database import get_collection
from app.models.doctor import DoctorCreate, DoctorUpdate, DoctorResponse
from app.services.slot_service import get_available_slots

router = APIRouter()


def doc_to_response(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "department": doc["department"],
        "working_days": doc["working_days"],
        "time_range": doc["time_range"],
        "slot_duration": doc.get("slot_duration", 30),
        "is_active": doc.get("is_active", True),
        "created_at": doc.get("created_at", datetime.utcnow()),
    }


@router.get("/", response_model=List[dict])
async def list_doctors(department: str = None):
    col = get_collection("doctors")
    query = {}
    if department:
        query["department"] = department
    doctors = await col.find(query).sort("name", 1).to_list(100)
    return [doc_to_response(d) for d in doctors]


@router.post("/", response_model=dict, status_code=201)
async def create_doctor(data: DoctorCreate):
    col = get_collection("doctors")
    doc = data.model_dump()
    doc["created_at"] = datetime.utcnow()
    result = await col.insert_one(doc)
    doc["_id"] = result.inserted_id
    return doc_to_response(doc)


@router.get("/{doctor_id}", response_model=dict)
async def get_doctor(doctor_id: str):
    col = get_collection("doctors")
    try:
        doc = await col.find_one({"_id": ObjectId(doctor_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid doctor ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doc_to_response(doc)


@router.put("/{doctor_id}", response_model=dict)
async def update_doctor(doctor_id: str, data: DoctorUpdate):
    col = get_collection("doctors")
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    try:
        result = await col.update_one(
            {"_id": ObjectId(doctor_id)},
            {"$set": update_data},
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid doctor ID")
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Doctor not found")
    doc = await col.find_one({"_id": ObjectId(doctor_id)})
    return doc_to_response(doc)


@router.delete("/{doctor_id}")
async def delete_doctor(doctor_id: str):
    col = get_collection("doctors")
    try:
        result = await col.delete_one({"_id": ObjectId(doctor_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid doctor ID")
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return {"message": "Doctor deleted"}


@router.get("/{doctor_id}/slots")
async def doctor_slots(doctor_id: str, date: str = None):
    slots = await get_available_slots(doctor_id, target_date=date)
    return {"doctor_id": doctor_id, "slots": slots}

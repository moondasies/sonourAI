from fastapi import APIRouter, HTTPException
from bson import ObjectId
from datetime import datetime
from typing import List

from app.database import get_collection

router = APIRouter()


def conv_to_response(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "patient_name": doc.get("patient_name", "Anonymous Patient"),
        "messages": doc.get("messages", []),
        "extracted_symptoms": doc.get("extracted_symptoms", []),
        "assigned_department": doc.get("assigned_department"),
        "suggested_doctor": doc.get("suggested_doctor"),
        "booking_status": doc.get("booking_status", "pending"),
        "appointment_id": doc.get("appointment_id"),
        "urgency": doc.get("urgency", "low"),
        "created_at": doc.get("created_at", datetime.utcnow()),
        "updated_at": doc.get("updated_at", datetime.utcnow()),
    }


@router.get("/", response_model=List[dict])
async def list_conversations(booking_status: str = None, limit: int = 50):
    col = get_collection("conversations")
    query = {}
    if booking_status:
        query["booking_status"] = booking_status
    convs = await col.find(query).sort("updated_at", -1).to_list(limit)
    return [conv_to_response(c) for c in convs]


@router.get("/{conv_id}", response_model=dict)
async def get_conversation(conv_id: str):
    col = get_collection("conversations")
    try:
        doc = await col.find_one({"_id": ObjectId(conv_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid conversation ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv_to_response(doc)


@router.delete("/{conv_id}")
async def delete_conversation(conv_id: str):
    col = get_collection("conversations")
    try:
        result = await col.delete_one({"_id": ObjectId(conv_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid conversation ID")
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"message": "Conversation deleted"}

from fastapi import APIRouter, HTTPException
from bson import ObjectId
from datetime import datetime
from typing import List

from app.database import get_collection
from app.models.knowledge_base import KnowledgeBaseCreate, KnowledgeBaseUpdate

router = APIRouter()


def kb_to_response(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "type": doc.get("type", "text"),
        "title": doc.get("title", ""),
        "content": doc.get("content", ""),
        "url": doc.get("url"),
        "file_path": doc.get("file_path"),
        "active": doc.get("active", True),
        "created_at": doc.get("created_at", datetime.utcnow()),
    }


@router.get("/", response_model=List[dict])
async def list_kb(type: str = None, active: bool = None):
    col = get_collection("knowledge_base")
    query = {}
    if type:
        query["type"] = type
    if active is not None:
        query["active"] = active
    entries = await col.find(query).sort("created_at", -1).to_list(200)
    return [kb_to_response(e) for e in entries]


@router.post("/", response_model=dict, status_code=201)
async def create_kb_entry(data: KnowledgeBaseCreate):
    col = get_collection("knowledge_base")
    doc = data.model_dump()
    doc["created_at"] = datetime.utcnow()
    result = await col.insert_one(doc)
    doc["_id"] = result.inserted_id
    return kb_to_response(doc)


@router.put("/{entry_id}", response_model=dict)
async def update_kb_entry(entry_id: str, data: KnowledgeBaseUpdate):
    col = get_collection("knowledge_base")
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    try:
        result = await col.update_one({"_id": ObjectId(entry_id)}, {"$set": update_data})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid entry ID")
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Entry not found")
    doc = await col.find_one({"_id": ObjectId(entry_id)})
    return kb_to_response(doc)


@router.delete("/{entry_id}")
async def delete_kb_entry(entry_id: str):
    col = get_collection("knowledge_base")
    try:
        result = await col.delete_one({"_id": ObjectId(entry_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid entry ID")
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Entry not found")
    return {"message": "Entry deleted"}

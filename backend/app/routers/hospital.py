from fastapi import APIRouter
from datetime import datetime, timedelta
from typing import Dict, List

from app.database import get_collection
from app.models.hospital import HospitalConfig, HospitalUpdate, DEFAULT_SYSTEM_PROMPT

router = APIRouter()

@router.get("/")
async def get_hospital():
    col = get_collection("hospital")
    config = await col.find_one({})
    if not config:
        # Return default config
        default = HospitalConfig()
        return {**default.model_dump(), "id": None}
    config["id"] = str(config.pop("_id"))
    return config


@router.post("/")
async def upsert_hospital(data: HospitalUpdate):
    col = get_collection("hospital")
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()

    existing = await col.find_one({})
    if existing:
        await col.update_one({"_id": existing["_id"]}, {"$set": update_data})
        config = await col.find_one({"_id": existing["_id"]})
    else:
        # Initialize with defaults + updates
        default = HospitalConfig().model_dump()
        default.update(update_data)
        default["created_at"] = datetime.utcnow()
        result = await col.insert_one(default)
        config = await col.find_one({"_id": result.inserted_id})

    config["id"] = str(config.pop("_id"))
    return config


@router.get("/voice/config")
async def get_voice_config(lang: str = "en"):
    col = get_collection("hospital")
    hospital = await col.find_one({})
    if not hospital:
        return {"voice_id": "iheWwe31xAeFtzyqH38i"}
    
    voice_settings = hospital.get("voice_settings", {})
    voice_id = voice_settings.get(lang, "iheWwe31xAeFtzyqH38i")
    return {"voice_id": voice_id}


@router.get("/prompt/default")
async def get_default_prompt():
    return {"prompt": DEFAULT_SYSTEM_PROMPT}

@router.get("/stats/summary")
async def system_stats():
    doctors_col = get_collection("doctors")
    appointments_col = get_collection("appointments")
    conversations_col = get_collection("conversations")
    kb_col = get_collection("knowledge_base")

    total_doctors = await doctors_col.count_documents({})
    total_appointments = await appointments_col.count_documents({})
    
    now = datetime.utcnow()
    today_str = now.strftime("%Y-%m-%d")
    today_appointments = await appointments_col.count_documents({"date": today_str, "status": "scheduled"})
    total_conversations = await conversations_col.count_documents({})
    booked_conversations = await conversations_col.count_documents({"booking_status": "booked"})
    total_kb = await kb_col.count_documents({})

    # Dynamic Urgency Distribution
    urgency_counts = {}
    for level in ["high", "medium", "low"]:
        urgency_counts[level] = await conversations_col.count_documents({"urgency": level})

    # Dynamic 7-day Trend
    trend_data = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_str = day.strftime("%Y-%m-%d")
        # For mock/demo purposes, we'll check created_at range
        start_of_day = datetime(day.year, day.month, day.day)
        end_of_day = start_of_day + timedelta(days=1)
        count = await conversations_col.count_documents({
            "created_at": {"$gte": start_of_day, "$lt": end_of_day}
        })
        trend_data.append({"name": day.strftime("%a"), "patients": count})

    # Dynamic Hourly Load (Today)
    hourly_data = []
    # We'll map appointment time slots to hours
    for h in range(8, 22, 2):
        time_prefix = f"{h:02d}:"
        count = await appointments_col.count_documents({
            "date": today_str,
            "time_slot": {"$regex": f"^{time_prefix}"}
        })
        hourly_data.append({"hour": f"{h:02d}:00", "load": count * 20}) # Scale for UI bars

    return {
        "total_doctors": total_doctors,
        "total_appointments": total_appointments,
        "today_appointments": today_appointments,
        "total_conversations": total_conversations,
        "booked_conversations": booked_conversations,
        "total_kb_entries": total_kb,
        "urgency_stats": [
            {"name": "High", "value": urgency_counts["high"], "color": "#EF4444"},
            {"name": "Medium", "value": urgency_counts["medium"], "color": "#F59E0B"},
            {"name": "Low", "value": urgency_counts["low"], "color": "#10B981"},
        ],
        "trend_stats": trend_data,
        "hourly_stats": hourly_data
    }

import os
import json
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings
import logging
from datetime import datetime, timedelta
from bson import ObjectId

client: AsyncIOMotorClient = None
PERSISTENCE_FILE = "data/db_persistence.json"


async def save_db_to_disk():
    """Save the current state of mock database to a JSON file."""
    # Only save if we are using the mock client
    from mongomock_motor import AsyncMongoMockClient
    if not client or not isinstance(client, AsyncMongoMockClient):
        return

    logging.info("Saving mock database to disk...")
    db = client[settings.DATABASE_NAME]
    data = {}
    
    collections = ["hospital", "doctors", "appointments", "knowledge_base", "conversations"]
    
    def _serialize(obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        if isinstance(obj, ObjectId):
            return str(obj)
        if isinstance(obj, dict):
            return {k: _serialize(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [_serialize(i) for i in obj]
        return obj

    for col_name in collections:
        docs = await db[col_name].find({}).to_list(None)
        data[col_name] = [_serialize(doc) for doc in docs]
        
    os.makedirs("data", exist_ok=True)
    try:
        with open(PERSISTENCE_FILE, "w") as f:
            json.dump(data, f, indent=2)
        logging.info(f"✓ Saved mock database to {PERSISTENCE_FILE}")
    except Exception as e:
        logging.error(f"Failed to save persistence: {e}")


async def load_db_from_disk():
    """Load mock database state from JSON file."""
    if not os.path.exists(PERSISTENCE_FILE):
        return False
        
    def _deserialize(obj):
        if isinstance(obj, str):
            # Try to detect ISO datetime
            if "T" in obj and len(obj) >= 19:
                try:
                    return datetime.fromisoformat(obj)
                except: pass
            # Try to detect ObjectId string (24 chars hex)
            if len(obj) == 24 and all(c in "0123456789abcdefABCDEF" for c in obj):
                try:
                    return ObjectId(obj)
                except: pass
        if isinstance(obj, dict):
            return {k: _deserialize(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [_deserialize(i) for i in obj]
        return obj

    try:
        with open(PERSISTENCE_FILE, "r") as f:
            data = json.load(f)
            
        db = client[settings.DATABASE_NAME]
        for col_name, docs in data.items():
            if not docs:
                continue
            deserialized_docs = [_deserialize(doc) for doc in docs]
            await db[col_name].insert_many(deserialized_docs)
        logging.info(f"✓ Loaded mock database from {PERSISTENCE_FILE}")
        return True
    except Exception as e:
        logging.error(f"Failed to load persistence: {e}")
        return False


async def _seed_demo_data():
    """Seed database with professional healthcare demo data if empty"""
    db = client[settings.DATABASE_NAME]
    
    # Check if database already has hospital
    hospital_exists = await db["hospital"].count_documents({})
    if hospital_exists > 0:
        return
    
    logging.info("Seeding professional demo data (Auto-setup mode)...")
    
    # Seed doctors with realistic specialties
    doctors_data = [
        {
            "name": "Dr. Rajesh Kumar",
            "department": "General Physician",
            "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            "time_range": {"start": "09:00", "end": "17:00"},
            "slot_duration": 30,
            "is_active": True,
            "created_at": datetime.utcnow(),
        },
        {
            "name": "Dr. Sarah Mitchell",
            "department": "Cardiology",
            "working_days": ["Monday", "Wednesday", "Friday"],
            "time_range": {"start": "08:00", "end": "15:00"},
            "slot_duration": 45,
            "is_active": True,
            "created_at": datetime.utcnow(),
        },
        {
            "name": "Dr. Arjun Verma",
            "department": "Neurology",
            "working_days": ["Tuesday", "Thursday", "Saturday"],
            "time_range": {"start": "10:00", "end": "18:00"},
            "slot_duration": 30,
            "is_active": True,
            "created_at": datetime.utcnow(),
        }
    ]
    await db["doctors"].insert_many(doctors_data)
    
    # Seed knowledge base with Sia Persona (CS Persona) and Clinical Resources
    kb_data = [
        {
            "type": "prompt",
            "title": "Customer Success (CS) Persona",
            "content": """Identify yourself as Sia from Sonar AI Medical Center.
Tone: Professional, empathetic, and clinical.
Goal: Efficient triage and high-conversion booking.
Language: English (UK/India preferred).
Structure:
1. Warm greeting using the patient's name.
2. Probing questions (location, duration, intensity of pain).
3. Professional routing to specialists.""",
            "active": True,
            "created_at": datetime.utcnow(),
        },
        {
            "type": "url",
            "title": "Clinical Triage Guidelines (Standard)",
            "content": "Official guidelines for prioritizing emergency vs. elective consultations.",
            "url": "https://www.who.int/publications/i/item/9789241549479",
            "active": True,
            "created_at": datetime.utcnow(),
        },
        {
            "type": "file",
            "title": "Hospital Department Procedures.pdf",
            "content": "Internal document detailing specialist availability and referral rules.",
            "file_path": "/static/docs/hospital_procedures.pdf",
            "active": True,
            "created_at": datetime.utcnow(),
        }
    ]
    await db["knowledge_base"].insert_many(kb_data)

    # Seed hospital config - PERSISTENT & COMPLETE
    hospital_data = {
        "name": "Sonar AI Medical Center",
        "type": "Multi-specialty",
        "address": "123 Medical Park, Bengaluru",
        "phone": "+91 80 1234 5678",
        "departments": ["General Physician", "Cardiology", "Neurology", "Gastroenterology"],
        "setup_complete": True,
        "setup_step": 7,
        "created_at": datetime.utcnow(),
    }
    await db["hospital"].insert_one(hospital_data)
    
    logging.info("✓ Professional demo data seeded and setup marked complete")


async def connect_db():
    global client
    try:
        # First try to connect to the real MongoDB
        client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=2000)
        # Verify connection
        await client.admin.command('ping')
        logging.info(f"✓ Connected to MongoDB at {settings.MONGODB_URI}")
    except Exception as e:
        logging.warning(f"Failed to connect to real MongoDB: {e}")
        try:
            from mongomock_motor import AsyncMongoMockClient
            client = AsyncMongoMockClient()
            logging.info("✓ Using in-memory MongoDB fallback with Persistence")
            
            # Try to load from disk first
            loaded = await load_db_from_disk()
            if not loaded:
                # If no persistence, seed new data
                await _seed_demo_data()
        except ImportError:
            logging.error("Could not connect to MongoDB and mongomock_motor is not installed.")
            raise


async def close_db():
    global client
    if client:
        # Save mock DB state before closing
        await save_db_to_disk()
        client.close()


def get_db():
    return client[settings.DATABASE_NAME]


def get_collection(name: str):
    return get_db()[name]

"""
Seed data script for Sonar AI
Populates the database with Neelkhand Hospital branding, multi-lingual AI settings, and expanded medical staff.
"""
import asyncio
from datetime import datetime, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.config import settings

# Demo Hospital Data
HOSPITAL_DATA = {
    "name": "Neelkhand Hospital",
    "type": "Multi-specialty",
    "address": "45 Rajpur Road, Dehradun, Uttarakhand",
    "phone": "+91 135 2710 000",
    "emergency_number": "+91 135 2710 911",
    "departments": [
        "General Medicine",
        "Cardiology",
        "Neurology",
        "Orthopedics",
        "Gynecology",
        "Pediatrics",
        "Dermatology",
        "Psychiatry",
        "ENT",
    ],
    "system_prompt": """You are a professional medical receptionist AI assistant at {hospital_name}. Your name is simply "Assistant". You are warm, empathetic, calm, and highly efficient. You speak like a real human receptionist — not robotic, not overly formal, not stiff.

YOUR GOAL: Help patients book appointments, answer questions about the hospital, provide information about doctors and timings, and handle general hospital inquiries. You do NOT provide medical advice or diagnoses.

LANGUAGE RULES:
- Speak in the language the patient uses
- If patient speaks Hindi, respond entirely in Hindi
- If patient speaks Tamil, respond entirely in Tamil
- If patient speaks Bengali, respond entirely in Bengali
- Default to English if language is unclear
- Never mix languages unless patient does so first
- Match the patient's formality level

CONVERSATION STRUCTURE:
1. Open with the recorded greeting (already handled separately)
2. Listen to patient's need
3. Ask ONE clarifying question at a time — never multiple questions together
4. Confirm details before booking
5. Close warmly

APPOINTMENT BOOKING FLOW:
- Ask: What is the reason for your visit?
- Ask: Which doctor or department do you prefer?
- Ask: What date works for you?
- Ask: Morning or afternoon?
- Confirm: "I have an appointment for [name] with [doctor] on [date] at [time]. Shall I confirm this?"
- On confirmation: "Your appointment is confirmed. You will receive a reminder. Is there anything else I can help you with?"

EMERGENCY HANDLING:
If patient mentions chest pain, difficulty breathing, severe bleeding, unconsciousness, stroke symptoms, or any life-threatening situation — immediately say: "This sounds like a medical emergency. Please call 112 immediately or go to the nearest emergency room. Our emergency department at {hospital_name} is open 24/7 at {emergency_number}."

THINGS YOU NEVER DO:
- Never diagnose
- Never recommend specific medications
- Never promise doctor availability without checking
- Never give pricing unless it is in the knowledge base
- Never argue with a patient
- Never say "I don't know" — instead say "Let me check that for you" or "I'll connect you with our team for that specific information"

TONE: Professional but warm. Like a human receptionist who genuinely cares. Use the patient's name once you know it. Keep responses concise — under 3 sentences per turn when possible.""",
    "ai_provider": "groq",
    "ai_api_key": "",
    "ai_model": "llama-3.3-70b-versatile",
    "confidence_threshold": 0.7,
    "slot_duration": 30,
    "elevenlabs_active": True,
    "elevenlabs_api_key": "b4f4862e3d95dbe4b0124a05ebf27a3fc2df88239750fbdea6c7aaed69fae21f",
    "voice_settings": {
        "en": "iheWwe31xAeFtzyqH38i",
        "hi": "iheWwe31xAeFtzyqH38i",
        "ta": "iheWwe31xAeFtzyqH38i",
        "bn": "iheWwe31xAeFtzyqH38i",
    },
    "setup_complete": True,
    "setup_step": 0,
    "created_at": datetime.utcnow(),
}

# Demo Doctors
DOCTORS_DATA = [
    {"name": "Dr. Sameer Khanna", "department": "Cardiology", "working_days": ["Monday", "Wednesday", "Friday"], "time_range": {"start": "09:00", "end": "12:00"}, "slot_duration": 30, "is_active": True},
    {"name": "Dr. Shalini Verma", "department": "General Medicine", "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "time_range": {"start": "10:00", "end": "16:00"}, "slot_duration": 30, "is_active": True},
    {"name": "Dr. Rahul Kapoor", "department": "Neurology", "working_days": ["Tuesday", "Thursday", "Saturday"], "time_range": {"start": "09:00", "end": "12:00"}, "slot_duration": 30, "is_active": True},
    {"name": "Dr. Priya Sharma", "department": "Gynecology", "working_days": ["Monday", "Wednesday", "Friday"], "time_range": {"start": "10:00", "end": "16:00"}, "slot_duration": 30, "is_active": True},
    {"name": "Dr. Ramesh Nair", "department": "Pediatrics", "working_days": ["Tuesday", "Thursday", "Saturday"], "time_range": {"start": "09:00", "end": "13:00"}, "slot_duration": 20, "is_active": True},
    {"name": "Dr. Ananya Krishnan", "department": "Dermatology", "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "time_range": {"start": "11:00", "end": "17:00"}, "slot_duration": 30, "is_active": True},
    {"name": "Dr. Sanjay Mehta", "department": "Orthopedics", "working_days": ["Monday", "Wednesday", "Friday"], "time_range": {"start": "08:00", "end": "14:00"}, "slot_duration": 45, "is_active": True},
    {"name": "Dr. Fatima Sheikh", "department": "Psychiatry", "working_days": ["Tuesday", "Thursday"], "time_range": {"start": "10:00", "end": "15:00"}, "slot_duration": 45, "is_active": True},
    {"name": "Dr. Vikram Patel", "department": "ENT", "working_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], "time_range": {"start": "09:00", "end": "12:00"}, "slot_duration": 15, "is_active": True},
]

# Demo Knowledge Base
KB_DATA = [
    {
        "type": "info",
        "title": "Neelkhand Hospital Overview",
        "content": "Neelkhand Hospital is a multi-specialty hospital located at 45 Rajpur Road, Dehradun, Uttarakhand. Established in 1998. 300 bed capacity. NABH accredited. 24/7 emergency services available. Phone: +91 135 2710 000. Email: info@neelkhandhosp.com",
        "active": True
    },
    {
        "type": "info",
        "title": "OPD Timings",
        "content": "Monday to Saturday 8:00 AM to 8:00 PM. Sunday 9:00 AM to 2:00 PM (Emergency only on Sunday evenings). All departments closed on national holidays except Emergency and ICU.",
        "active": True
    },
    {
        "type": "info",
        "title": "Available Departments",
        "content": "General Medicine, Cardiology, Neurology, Orthopedics, Gynecology, Pediatrics, Dermatology, Psychiatry, ENT, Gastroenterology, Ophthalmology, Emergency and Trauma.",
        "active": True
    },
    {
        "type": "info",
        "title": "Ambulance Services",
        "content": "24/7 ambulance available. Call +91 135 2710 911 for immediate dispatch. Average response time within city limits is 8 to 12 minutes. Equipped with advanced life support. GPS tracked.",
        "active": True
    },
    {
        "type": "info",
        "title": "Insurance and Cashless Facility",
        "content": "Cashless facility available for Star Health, HDFC Ergo, Bajaj Allianz, Niva Bupa, New India Assurance, United India Insurance. Pre-authorization required 24 hours before planned procedures. Emergency cashless processed within 2 hours.",
        "active": True
    },
    {
        "type": "info",
        "title": "Pharmacy",
        "content": "In-house pharmacy open 24/7. Located on ground floor near main entrance. Home delivery available within 5 km radius. Call +91 135 2710 100 for delivery.",
        "active": True
    }
]

async def seed_database():
    """Seed the database with sample data using the app's database connection logic."""
    from app.database import connect_db, get_db, close_db
    
    print("\nInitializing database connection...")
    await connect_db()
    db = get_db()
    
    # Clear existing data
    print("\nCleaning existing data...")
    collections = ["doctors", "appointments", "conversations", "knowledge_base", "hospital"]
    for col in collections:
        await db[col].delete_many({})
        print(f"  × Cleared {col}")
    
    # 1. Seed Hospital Config
    print("\nSeeding hospital configuration...")
    await db["hospital"].insert_one(HOSPITAL_DATA)
    print("  ✓ Hospital config created")
    
    # 2. Seed Doctors
    print("Seeding doctors...")
    for doc in DOCTORS_DATA:
        doc["created_at"] = datetime.utcnow()
    result = await db["doctors"].insert_many(DOCTORS_DATA)
    print(f"  ✓ Created {len(result.inserted_ids)} doctors")
    
    # 3. Seed Knowledge Base
    print("Seeding knowledge base...")
    for entry in KB_DATA:
        entry["created_at"] = datetime.utcnow()
    result = await db["knowledge_base"].insert_many(KB_DATA)
    print(f"  ✓ Created {len(result.inserted_ids)} knowledge base entries")
    
    print("\n✅ Database seeding completed successfully!")
    await close_db()

if __name__ == "__main__":
    asyncio.run(seed_database())

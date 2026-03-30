import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

async def check():
    client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = client[settings.DATABASE_NAME]
    h = await db["hospital"].find_one({})
    print("Hospital Config:")
    print(f"Name: {h.get('name')}")
    print(f"ElevenLabs Active: {h.get('elevenlabs_active')}")
    print(f"ElevenLabs Key: {h.get('elevenlabs_api_key')[:5]}..." if h.get('elevenlabs_api_key') else "None")
    print(f"Voice Settings: {h.get('voice_settings')}")
    client.close()

if __name__ == "__main__":
    asyncio.run(check())

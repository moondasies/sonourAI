import httpx
from typing import Optional

async def generate_speech(
    text: str, 
    voice_id: str, 
    api_key: str,
    model_id: str = "eleven_multilingual_v2"
) -> Optional[bytes]:
    """
    Generate speech using ElevenLabs TTS API.
    Returns raw audio bytes (mp3).
    """
    if not api_key or not voice_id:
        return None
        
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    
    headers = {
        "xi-api-key": api_key,
        "Content-Type": "application/json",
        "accept": "audio/mpeg"
    }
    
    payload = {
        "text": text,
        "model_id": model_id,
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
            "style": 0.3,
            "use_speaker_boost": True
        }
    }
    
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            return resp.content
    except Exception as e:
        print(f"ElevenLabs TTS Error: {e}")
        return None

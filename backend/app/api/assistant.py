import base64

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.adapters.speech import SpeechUnavailable, transcribe_clip

router = APIRouter(tags=["assistant"])

_MAX_BYTES = 5_000_000


class TranscribeRequest(BaseModel):
    audio: str = Field(min_length=8)
    mime: str = "audio/mp4"


@router.post("/v1/assistant/transcribe")
def transcribe(body: TranscribeRequest) -> dict[str, str]:
    try:
        payload = base64.b64decode(body.audio, validate=False)
    except Exception:
        raise HTTPException(status_code=422, detail="Recording could not be read") from None
    if len(payload) < 400:
        raise HTTPException(status_code=422, detail="Recording is too short")
    if len(payload) > _MAX_BYTES:
        raise HTTPException(status_code=413, detail="Recording is too long")
    mime = body.mime if body.mime.startswith("audio/") else "audio/mp4"
    try:
        text = transcribe_clip(payload, mime)
    except SpeechUnavailable:
        raise HTTPException(status_code=503, detail="Voice transcription is not configured") from None
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)[:180] or "Could not understand the recording") from None
    if not text:
        raise HTTPException(status_code=422, detail="Could not hear any words")
    return {"text": text}

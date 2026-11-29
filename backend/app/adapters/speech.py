import base64
import json
import urllib.request

from app.config import get_settings

_EMPTY = {"", "empty", "silence", "(silence)", "n/a", "none", "null"}


class SpeechUnavailable(Exception):
    """The speech service has no API key configured."""


def clean_transcript(text: str) -> str:
    cleaned = text.strip().strip("\"'`").strip()
    if cleaned.lower() in _EMPTY:
        return ""
    return " ".join(cleaned.split())


def transcribe_clip(data: bytes, mime_type: str) -> str:
    api_key = get_settings().gemini_api_key
    if not api_key:
        raise SpeechUnavailable("Gemini API key is not set")
    mimes: list[str] = []
    for mime in (mime_type, "audio/mp4", "audio/m4a", "audio/aac"):
        if mime and mime not in mimes:
            mimes.append(mime)
    last_error = "Could not understand the recording"
    for mime in mimes:
        try:
            return _request_transcript(data, mime, api_key)
        except Exception as exc:
            last_error = str(exc).replace(api_key, "")
    raise RuntimeError(last_error[:180])


def _request_transcript(data: bytes, mime_type: str, api_key: str) -> str:
    prompt = (
        "Transcribe this short voice note from an Indian kirana shopkeeper. "
        "They speak Hindi or Hinglish. Return only the words they said, "
        "in Latin script, with digits for numbers. No quotes and no explanation. "
        "If there is no speech, return an empty string."
    )
    body = json.dumps(
        {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inlineData": {"mimeType": mime_type, "data": base64.b64encode(data).decode()}},
                    ]
                }
            ],
            "generationConfig": {"maxOutputTokens": 200, "temperature": 0},
        }
    ).encode()
    request = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"
        f"?key={api_key}",
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=25) as response:
        payload = json.loads(response.read().decode())
    text = payload["candidates"][0]["content"]["parts"][0]["text"]
    return clean_transcript(text)

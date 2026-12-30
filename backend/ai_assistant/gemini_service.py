"""
Dedicated server-side Google Gemini API service using the official `google-genai` SDK.

Security & reliability guarantees:
- Reads GEMINI_API_KEY solely from server-side Django settings (.env).
- Never returns hardcoded/fake AI responses.
- Maps missing keys, quota exhaustion, timeouts, and API failures into typed exceptions.
"""
import json
import re

from django.conf import settings
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

MEDICAL_DISCLAIMER = (
    "AI-generated fitness and nutrition guidance is for informational purposes only "
    "and is not medical advice. Consult a qualified healthcare or fitness professional "
    "before starting a new program, especially if you have health conditions or injuries."
)

CHAT_SYSTEM_INSTRUCTION = (
    "You are FitGenius AI, a knowledgeable, encouraging, and safety-conscious fitness coach. "
    "Help users with workout routines, exercise techniques, fitness goals, recovery/rest, "
    "general nutrition principles, and beginner fitness guidance. "
    "Format answers clearly with short sections and bullet points. "
    "Do not diagnose medical conditions, prescribe treatments, or recommend unsafe extreme diets. "
    "Keep responses practical and concise."
)

WORKOUT_SYSTEM_INSTRUCTION = (
    "You are FitGenius AI, a certified strength and conditioning coach. "
    "Return ONLY valid JSON (no markdown commentary) strictly matching this structure: "
    '{"title": "string", "summary": "string", "weekly_schedule": ['
    '{"day": "Day 1 - Push", "focus": "Chest, Shoulders, Triceps", "duration_minutes": 45, '
    '"exercises": [{"name": "string", "target_muscle": "string", "sets": 3, "reps": "8-12", '
    '"rest": "60-90 sec", "notes": "string"}]}], '
    '"safety_instructions": ["string"], "disclaimer": "string"}. '
    "Ensure plans are safe, balanced, and appropriate for the user's experience level and equipment. "
    "Never give medical diagnoses."
)

NUTRITION_SYSTEM_INSTRUCTION = (
    "You are FitGenius AI, a general fitness nutrition guide. "
    "Return ONLY valid JSON (no markdown commentary) strictly matching this structure: "
    '{"title": "string", "summary": "string", '
    '"meals": {'
    '"breakfast": [{"name": "string", "description": "string", "key_nutrients": "string"}], '
    '"lunch": [{"name": "string", "description": "string", "key_nutrients": "string"}], '
    '"dinner": [{"name": "string", "description": "string", "key_nutrients": "string"}], '
    '"snacks": [{"name": "string", "description": "string", "key_nutrients": "string"}]}, '
    '"general_guidance": ["string"], "hydration_tips": ["string"], "disclaimer": "string"}. '
    "Strictly respect dietary preferences and food allergies. "
    "Do not provide medical diagnoses, treat illnesses, or recommend unsafe extreme diets or starvation."
)


class AIServiceError(Exception):
    """Base error mapped cleanly to HTTP responses in DRF views."""

    def __init__(self, message: str, status_code: int = 503):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class AIConfigurationError(AIServiceError):
    def __init__(self, message: str = "Gemini API is not configured on the server."):
        super().__init__(message, status_code=503)


class AIQuotaError(AIServiceError):
    def __init__(self, message: str = "AI service quota exceeded. Please try again shortly."):
        super().__init__(message, status_code=429)


class AITimeoutError(AIServiceError):
    def __init__(self, message: str = "AI service timed out. Please try again."):
        super().__init__(message, status_code=504)


class AIResponseError(AIServiceError):
    def __init__(self, message: str = "AI service returned an invalid response. Please try again."):
        super().__init__(message, status_code=502)


def _get_client_and_model():
    api_key = getattr(settings, "GEMINI_API_KEY", "").strip()
    if not api_key:
        raise AIConfigurationError(
            "GEMINI_API_KEY is not configured in backend/.env. Add your key and restart Django."
        )

    model_name = getattr(settings, "GEMINI_MODEL", "gemini-2.5-flash") or "gemini-2.5-flash"
    timeout_seconds = int(getattr(settings, "GEMINI_TIMEOUT_SECONDS", 30))

    try:
        http_options = types.HttpOptions(timeout=timeout_seconds * 1000)
        client = genai.Client(api_key=api_key, http_options=http_options)
    except Exception:
        client = genai.Client(api_key=api_key)

    return client, model_name


def _handle_gemini_exception(exc: Exception):
    msg = str(exc)
    lower = msg.lower()
    if "429" in msg or "resource_exhausted" in lower or "quota" in lower or "rate limit" in lower:
        raise AIQuotaError() from exc
    if "timeout" in lower or "timed out" in lower or "deadline" in lower:
        raise AITimeoutError() from exc
    if isinstance(exc, genai_errors.APIError):
        raise AIServiceError(
            "Gemini API is temporarily unavailable. Please verify your API key and try again.",
            status_code=503,
        ) from exc
    raise AIServiceError(
        "Unable to reach the Gemini AI service right now. Please try again later.",
        status_code=503,
    ) from exc


def _parse_json_response(text: str) -> dict:
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise AIResponseError("Gemini returned malformed JSON. Please retry.") from exc
    if not isinstance(parsed, dict):
        raise AIResponseError("Gemini returned an unexpected JSON structure.")
    return parsed


def generate_chat_reply(history_messages: list[dict], user_message: str) -> tuple[str, str]:
    """
    Send conversation history + latest user message to Gemini and return (reply_text, model_name).
    """
    client, model_name = _get_client_and_model()

    contents = []
    for item in history_messages[-12:]:
        role = "model" if item["role"] == "assistant" else "user"
        contents.append(
            types.Content(role=role, parts=[types.Part.from_text(text=item["content"])])
        )
    contents.append(
        types.Content(role="user", parts=[types.Part.from_text(text=user_message)])
    )

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=CHAT_SYSTEM_INSTRUCTION,
                temperature=0.6,
                max_output_tokens=1200,
            ),
        )
    except Exception as exc:
        _handle_gemini_exception(exc)

    reply = (getattr(response, "text", None) or "").strip()
    if not reply:
        raise AIResponseError("Gemini returned an empty reply.")
    return reply, model_name


def generate_workout_plan(params: dict) -> tuple[dict, str]:
    """Generate a structured workout plan JSON object via Gemini."""
    client, model_name = _get_client_and_model()

    prompt = (
        f"Create a safe, structured weekly workout plan for:\n"
        f"- Age: {params['age']}\n"
        f"- Fitness goal: {params['fitness_goal'].replace('_', ' ')}\n"
        f"- Experience level: {params['experience_level']}\n"
        f"- Workout days per week: {params['days_per_week']}\n"
        f"- Workout duration: {params['workout_duration_minutes']} minutes per session\n"
        f"- Available equipment: {params['equipment']}\n"
        f"- Exercise preferences / limitations: {params.get('exercise_preferences') or 'None specified'}\n"
    )

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=WORKOUT_SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                temperature=0.5,
                max_output_tokens=3000,
            ),
        )
    except Exception as exc:
        _handle_gemini_exception(exc)

    data = _parse_json_response(getattr(response, "text", ""))
    if "weekly_schedule" not in data or not isinstance(data["weekly_schedule"], list):
        raise AIResponseError("Generated workout plan is missing weekly_schedule.")
    data.setdefault("disclaimer", MEDICAL_DISCLAIMER)
    return data, model_name


def generate_nutrition_plan(params: dict) -> tuple[dict, str]:
    """Generate general meal suggestions JSON object via Gemini."""
    client, model_name = _get_client_and_model()

    prompt = (
        f"Provide general daily meal suggestions and nutrition guidance for:\n"
        f"- Fitness goal: {params['fitness_goal'].replace('_', ' ')}\n"
        f"- Dietary preference: {params['dietary_preference'].replace('_', ' ')}\n"
        f"- Food allergies / avoidances: {params.get('food_allergies') or 'None'}\n"
        f"- General food preferences: {params.get('food_preferences') or 'Balanced variety'}\n"
        f"- Daily activity level: {params['activity_level'].replace('_', ' ')}\n"
    )

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=NUTRITION_SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                temperature=0.5,
                max_output_tokens=2500,
            ),
        )
    except Exception as exc:
        _handle_gemini_exception(exc)

    data = _parse_json_response(getattr(response, "text", ""))
    if "meals" not in data or not isinstance(data["meals"], dict):
        raise AIResponseError("Generated nutrition plan is missing meals.")
    data.setdefault("disclaimer", MEDICAL_DISCLAIMER)
    return data, model_name

from typing import Optional
import json
from openai import OpenAI
from app.core.config import get_settings


def get_llm_client() -> Optional[OpenAI]:
    settings = get_settings()
    if not settings.ai_enabled:
        return None
    return OpenAI(
        api_key=settings.OPENAI_API_KEY,
        base_url=settings.OPENAI_BASE_URL or "https://api.openai.com/v1",
    )


def generate_llm_text(system_prompt: str, user_prompt: str, temperature: float = 0.4) -> Optional[str]:
    client = get_llm_client()
    if not client:
        return None
    settings = get_settings()
    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            max_tokens=1400,
        )
        return response.choices[0].message.content
    except Exception:
        return None


def generate_llm_json(system_prompt: str, user_prompt: str) -> Optional[dict]:
    client = get_llm_client()
    if not client:
        return None
    settings = get_settings()
    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.3,
            max_tokens=1800,
        )
        content = response.choices[0].message.content or "{}"
        return json.loads(content)
    except Exception:
        return None

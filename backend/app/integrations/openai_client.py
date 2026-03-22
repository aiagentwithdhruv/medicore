"""OpenAI API wrapper for MediCore AI services."""

from functools import lru_cache

from openai import AsyncOpenAI

from app.core.config import get_settings


@lru_cache
def get_openai_client() -> AsyncOpenAI:
    settings = get_settings()
    return AsyncOpenAI(api_key=settings.openai_api_key)


async def get_openai() -> AsyncOpenAI:
    """Dependency for route injection."""
    return get_openai_client()

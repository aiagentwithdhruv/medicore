"""RAG service — embedding, vector retrieval, context-augmented generation."""

from __future__ import annotations

import time

import structlog

from app.core.config import get_settings
from app.integrations.openai_client import get_openai_client
from app.repositories.knowledge_repo import KnowledgeRepository

logger = structlog.get_logger()

MEDICAL_DISCLAIMER = (
    "This is an AI-generated assessment and does not constitute a medical diagnosis. "
    "Please consult a healthcare professional for medical advice."
)


class RAGService:
    def __init__(self):
        self.knowledge_repo = KnowledgeRepository()
        self.openai = get_openai_client()
        self.settings = get_settings()

    async def embed_text(self, text: str) -> list[float]:
        """Generate embedding for a text string."""
        response = await self.openai.embeddings.create(
            model="text-embedding-3-small",
            input=text,
        )
        return response.data[0].embedding

    async def retrieve_context(
        self,
        query: str,
        organization_id: str,
        top_k: int = 5,
        collection_id: str | None = None,
    ) -> list[dict]:
        """Embed query and search for similar knowledge chunks."""
        embedding = await self.embed_text(query)
        results = await self.knowledge_repo.search_similar(
            organization_id=organization_id,
            embedding=embedding,
            top_k=top_k,
            collection_id=collection_id,
        )
        return results

    async def generate_response(
        self,
        query: str,
        context: list[dict],
        system_prompt: str,
        model: str | None = None,
        max_tokens: int | None = None,
    ) -> dict:
        """Call GPT-4o with retrieved context to generate a grounded response."""
        model = model or self.settings.ai_default_model
        max_tokens = max_tokens or self.settings.ai_max_tokens

        # Build context string from retrieved chunks
        context_text = "\n\n---\n\n".join(
            [
                f"Source: {c.get('document_title', 'Unknown')}\n{c.get('content', '')}"
                for c in context
            ]
        )

        messages = [
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": (
                    f"Medical Knowledge Context:\n{context_text}\n\n---\n\n"
                    f"Query: {query}\n\n"
                    "Use the provided medical context to ground your response. "
                    "If the context is insufficient, state what is missing. "
                    "Always include relevant disclaimers."
                ),
            },
        ]

        start_time = time.time()
        response = await self.openai.chat.completions.create(
            model=model,
            messages=messages,
            max_tokens=max_tokens,
            temperature=0.3,
        )
        latency_ms = int((time.time() - start_time) * 1000)

        usage = response.usage
        content = response.choices[0].message.content or ""

        return {
            "content": content,
            "model": model,
            "tokens_used": (usage.prompt_tokens + usage.completion_tokens) if usage else 0,
            "input_tokens": usage.prompt_tokens if usage else 0,
            "output_tokens": usage.completion_tokens if usage else 0,
            "cost_usd": _estimate_cost(model, usage),
            "latency_ms": latency_ms,
            "sources": [
                {"title": c.get("document_title", ""), "metadata": c.get("metadata", {})}
                for c in context
            ],
        }


def _estimate_cost(model: str, usage) -> float:
    """Rough cost estimation for OpenAI models."""
    if not usage:
        return 0.0
    input_tokens = usage.prompt_tokens
    output_tokens = usage.completion_tokens
    if "gpt-4o" in model:
        return (input_tokens * 2.50 / 1_000_000) + (output_tokens * 10.0 / 1_000_000)
    if "gpt-4o-mini" in model:
        return (input_tokens * 0.15 / 1_000_000) + (output_tokens * 0.60 / 1_000_000)
    # Default fallback
    return (input_tokens * 0.50 / 1_000_000) + (output_tokens * 1.50 / 1_000_000)


def get_rag_service() -> RAGService:
    return RAGService()

"""Symptom analysis schemas."""

from __future__ import annotations

from pydantic import BaseModel, Field


class SymptomAnalysisRequest(BaseModel):
    patient_id: str
    symptoms_text: str = Field(min_length=5, max_length=5000)
    duration: str | None = None
    severity: str | None = None
    additional_context: str | None = None


class PossibleCondition(BaseModel):
    condition: str
    confidence: float = Field(ge=0.0, le=1.0)
    icd10: str | None = None
    reasoning: str


class AIMetadata(BaseModel):
    model: str
    tokens_used: int
    cost_usd: float
    latency_ms: int


class SymptomAnalysisResponse(BaseModel):
    analysis_id: str
    urgency: str
    urgency_confidence: float
    possible_conditions: list[PossibleCondition]
    recommended_action: str
    follow_up_questions: list[str]
    sources: list[dict]
    disclaimer: str
    ai_metadata: AIMetadata

    model_config = {"from_attributes": True}

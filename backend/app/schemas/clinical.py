"""Clinical decision support schemas."""

from __future__ import annotations

from pydantic import BaseModel, Field


class DrugInteractionRequest(BaseModel):
    patient_id: str
    medications: list[str] = Field(min_length=1)
    new_medication: str = Field(min_length=1)


class DrugInteraction(BaseModel):
    drugs: list[str]
    severity: str
    description: str
    recommendation: str
    source: str


class DrugInteractionResponse(BaseModel):
    interactions: list[DrugInteraction]
    safe_to_prescribe: bool
    disclaimer: str


class DosageCheckRequest(BaseModel):
    patient_id: str
    medication: str = Field(min_length=1)
    dosage: str = Field(min_length=1)
    frequency: str = Field(min_length=1)


class DosageCheckResponse(BaseModel):
    valid: bool
    recommendation: str
    warnings: list[str]
    source: str


class TreatmentSuggestRequest(BaseModel):
    patient_id: str
    condition: str = Field(min_length=1)
    current_medications: list[str] | None = None
    notes: str | None = None


class TreatmentSuggestResponse(BaseModel):
    suggestions: list[dict]
    disclaimer: str
    sources: list[dict]


class ICD10SearchResult(BaseModel):
    code: str
    description: str
    category: str | None = None

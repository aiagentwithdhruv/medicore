"""Clinical decision support — drug interactions, dosage checks, treatment suggestions."""

from __future__ import annotations

import json
import time

import structlog

from app.core.config import get_settings
from app.core.exceptions import AIServiceError
from app.integrations.openai_client import get_openai_client
from app.integrations.supabase_client import get_supabase
from app.services.audit_service import AuditService
from app.services.rag_service import RAGService

logger = structlog.get_logger()

DRUG_INTERACTION_PROMPT = """You are a clinical pharmacology AI assistant.
Given a patient's current medications and a proposed new medication, check for drug-drug interactions.

Respond with valid JSON:
{
  "interactions": [
    {
      "drugs": ["drug1", "drug2"],
      "severity": "minor|moderate|severe|contraindicated",
      "description": "description of interaction",
      "recommendation": "clinical recommendation",
      "source": "reference source"
    }
  ],
  "safe_to_prescribe": true/false
}

IMPORTANT: This is a decision support tool. Final prescribing decisions must be made by a qualified healthcare professional.
"""

DOSAGE_CHECK_PROMPT = """You are a clinical pharmacology AI assistant.
Validate the proposed dosage of a medication for a patient.

Respond with valid JSON:
{
  "valid": true/false,
  "recommendation": "dosage recommendation",
  "warnings": ["warning1", "warning2"],
  "source": "reference source"
}

Consider standard dosing guidelines, patient factors, and safety margins.
"""

TREATMENT_SUGGEST_PROMPT = """You are a medical AI assistant providing treatment protocol suggestions.
Based on the condition and patient context, suggest evidence-based treatment options.

Respond with valid JSON:
{
  "suggestions": [
    {
      "treatment": "treatment name",
      "type": "medication|procedure|lifestyle|monitoring",
      "rationale": "evidence-based rationale",
      "evidence_level": "Level I|Level II|Level III|Expert Opinion",
      "considerations": "patient-specific considerations"
    }
  ],
  "sources": [{"title": "source", "type": "clinical_guideline|research"}]
}

IMPORTANT: These are suggestions only. Treatment decisions must be made by the treating physician.
"""

CLINICAL_DISCLAIMER = "AI-generated clinical decision support. Verify with pharmacist or specialist."


class ClinicalService:
    def __init__(self):
        self.openai = get_openai_client()
        self.rag_service = RAGService()
        self.audit_service = AuditService()
        self.settings = get_settings()
        self.db = get_supabase()

    async def check_drug_interactions(
        self,
        organization_id: str,
        patient_id: str,
        medications: list[str],
        new_medication: str,
        checked_by: str,
    ) -> dict:
        """Check for drug-drug interactions using RAG + GPT-4o."""
        start_time = time.time()

        query = f"Drug interactions between {', '.join(medications)} and {new_medication}"
        context = await self.rag_service.retrieve_context(
            query=query, organization_id=organization_id, top_k=5
        )

        result = await self.rag_service.generate_response(
            query=query,
            context=context,
            system_prompt=DRUG_INTERACTION_PROMPT,
            model=self.settings.ai_default_model,
        )

        try:
            parsed = json.loads(result["content"])
        except json.JSONDecodeError:
            if "```json" in result["content"]:
                json_str = result["content"].split("```json")[1].split("```")[0].strip()
                parsed = json.loads(json_str)
            else:
                parsed = {"interactions": [], "safe_to_prescribe": True}

        latency_ms = int((time.time() - start_time) * 1000)

        # Log to drug_interaction_checks table
        check_record = {
            "organization_id": organization_id,
            "patient_id": patient_id,
            "current_medications": medications,
            "new_medication": new_medication,
            "interactions": parsed.get("interactions", []),
            "safe_to_prescribe": parsed.get("safe_to_prescribe", True),
            "checked_by": checked_by,
            "source": "AI-assisted (RAG + GPT-4o)",
        }
        self.db.table("drug_interaction_checks").insert(check_record).execute()

        # Log AI decision
        await self.audit_service.log_ai_decision(
            organization_id=organization_id,
            patient_id=patient_id,
            decision_type="drug_interaction",
            model=result["model"],
            input_summary=f"Meds: {', '.join(medications)} + {new_medication}",
            output_summary=f"Interactions: {len(parsed.get('interactions', []))}, Safe: {parsed.get('safe_to_prescribe')}",
            confidence=0.8,
            input_tokens=result.get("input_tokens", 0),
            output_tokens=result.get("output_tokens", 0),
            cost_usd=result["cost_usd"],
            latency_ms=latency_ms,
        )

        return {
            "interactions": parsed.get("interactions", []),
            "safe_to_prescribe": parsed.get("safe_to_prescribe", True),
            "disclaimer": CLINICAL_DISCLAIMER,
        }

    async def check_dosage(
        self,
        organization_id: str,
        patient_id: str,
        medication: str,
        dosage: str,
        frequency: str,
    ) -> dict:
        """Validate medication dosage."""
        start_time = time.time()

        query = f"Standard dosage for {medication}: {dosage} {frequency}"
        context = await self.rag_service.retrieve_context(
            query=query, organization_id=organization_id, top_k=3
        )

        result = await self.rag_service.generate_response(
            query=f"Medication: {medication}\nProposed dosage: {dosage}\nFrequency: {frequency}",
            context=context,
            system_prompt=DOSAGE_CHECK_PROMPT,
            model=self.settings.ai_default_model,
        )

        try:
            parsed = json.loads(result["content"])
        except json.JSONDecodeError:
            if "```json" in result["content"]:
                json_str = result["content"].split("```json")[1].split("```")[0].strip()
                parsed = json.loads(json_str)
            else:
                parsed = {"valid": True, "recommendation": result["content"], "warnings": []}

        latency_ms = int((time.time() - start_time) * 1000)

        await self.audit_service.log_ai_decision(
            organization_id=organization_id,
            patient_id=patient_id,
            decision_type="dosage_check",
            model=result["model"],
            input_summary=f"{medication} {dosage} {frequency}",
            output_summary=f"Valid: {parsed.get('valid')}, Warnings: {len(parsed.get('warnings', []))}",
            confidence=0.75,
            cost_usd=result["cost_usd"],
            latency_ms=latency_ms,
        )

        return {
            "valid": parsed.get("valid", True),
            "recommendation": parsed.get("recommendation", ""),
            "warnings": parsed.get("warnings", []),
            "source": parsed.get("source", "AI-assisted clinical decision support"),
        }

    async def suggest_treatment(
        self,
        organization_id: str,
        patient_id: str,
        condition: str,
        current_medications: list[str] | None = None,
        notes: str | None = None,
    ) -> dict:
        """AI treatment protocol suggestions."""
        start_time = time.time()

        query = f"Treatment protocol for {condition}"
        if current_medications:
            query += f", patient on {', '.join(current_medications)}"
        if notes:
            query += f". Notes: {notes}"

        context = await self.rag_service.retrieve_context(
            query=query, organization_id=organization_id, top_k=5
        )

        result = await self.rag_service.generate_response(
            query=query,
            context=context,
            system_prompt=TREATMENT_SUGGEST_PROMPT,
            model=self.settings.ai_default_model,
        )

        try:
            parsed = json.loads(result["content"])
        except json.JSONDecodeError:
            if "```json" in result["content"]:
                json_str = result["content"].split("```json")[1].split("```")[0].strip()
                parsed = json.loads(json_str)
            else:
                parsed = {"suggestions": [], "sources": []}

        latency_ms = int((time.time() - start_time) * 1000)

        await self.audit_service.log_ai_decision(
            organization_id=organization_id,
            patient_id=patient_id,
            decision_type="treatment_suggestion",
            model=result["model"],
            input_summary=f"Condition: {condition}",
            output_summary=f"Suggestions: {len(parsed.get('suggestions', []))}",
            confidence=0.7,
            cost_usd=result["cost_usd"],
            latency_ms=latency_ms,
        )

        return {
            "suggestions": parsed.get("suggestions", []),
            "disclaimer": CLINICAL_DISCLAIMER,
            "sources": parsed.get("sources", result.get("sources", [])),
        }

    async def search_icd10(self, query: str) -> list[dict]:
        """Search ICD-10 codes. Uses GPT for now; could use a dedicated ICD-10 DB."""
        try:
            response = await self.openai.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": "Return ICD-10 codes matching the query as JSON array: [{\"code\":\"...\",\"description\":\"...\",\"category\":\"...\"}]. Max 10 results.",
                    },
                    {"role": "user", "content": query},
                ],
                max_tokens=500,
                temperature=0.1,
                response_format={"type": "json_object"},
            )
            content = response.choices[0].message.content or "{}"
            parsed = json.loads(content)
            return parsed.get("codes", parsed.get("results", []))
        except Exception as e:
            logger.error("icd10_search_failed", error=str(e))
            return []


def get_clinical_service() -> ClinicalService:
    return ClinicalService()

"""Symptom service — NLP extraction, urgency classification, RAG-grounded analysis."""

from __future__ import annotations

import json
import time
import uuid

import structlog

from app.core.config import get_settings
from app.core.exceptions import AIServiceError
from app.integrations.openai_client import get_openai_client
from app.integrations.supabase_client import get_supabase
from app.services.rag_service import RAGService, MEDICAL_DISCLAIMER
from app.services.audit_service import AuditService

logger = structlog.get_logger()

URGENCY_CLASSIFICATION_PROMPT = """You are a medical triage classifier. Given patient symptoms, classify the urgency level.

Respond ONLY with valid JSON:
{
  "urgency": "emergency|urgent|routine|self_care",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}

Rules:
- emergency: life-threatening (chest pain, difficulty breathing, stroke symptoms, severe bleeding)
- urgent: needs medical attention within 24 hours
- routine: can wait for scheduled appointment
- self_care: can be managed at home with OTC remedies
"""

SYMPTOM_ANALYSIS_PROMPT = """You are a medical AI assistant providing preliminary symptom analysis.
You MUST NOT provide definitive diagnoses.
You MUST include disclaimers that this is AI-generated and not a substitute for professional medical advice.

Given the patient symptoms and medical knowledge context, provide:
1. Possible conditions with confidence levels (0-1) and ICD-10 codes
2. Recommended action (emergency_visit, schedule_appointment, self_care, monitor, call_doctor)
3. Follow-up questions for the patient
4. Sources/references used

Respond with valid JSON:
{
  "possible_conditions": [
    {"condition": "name", "confidence": 0.0-1.0, "icd10": "code or null", "reasoning": "explanation"}
  ],
  "recommended_action": "emergency_visit|schedule_appointment|self_care|monitor|call_doctor",
  "follow_up_questions": ["question1", "question2"],
  "sources": [{"title": "source", "type": "clinical_guideline|research|drug_database"}]
}
"""


class SymptomService:
    def __init__(self):
        self.openai = get_openai_client()
        self.rag_service = RAGService()
        self.audit_service = AuditService()
        self.settings = get_settings()
        self.db = get_supabase()

    async def analyze_symptoms(
        self,
        organization_id: str,
        patient_id: str,
        symptoms_text: str,
        duration: str | None = None,
        severity: str | None = None,
        additional_context: str | None = None,
    ) -> dict:
        """Full symptom analysis pipeline:
        1. Urgency classification (fast model)
        2. RAG context retrieval
        3. Detailed analysis (GPT-4o)
        4. Log AI decision
        """
        analysis_id = str(uuid.uuid4())
        total_start = time.time()

        # Build the full symptom description
        full_text = symptoms_text
        if duration:
            full_text += f"\nDuration: {duration}"
        if severity:
            full_text += f"\nSeverity: {severity}"
        if additional_context:
            full_text += f"\nAdditional context: {additional_context}"

        # Step 1: Urgency classification (Haiku-equivalent fast model)
        urgency_result = await self._classify_urgency(full_text)

        # Step 2: RAG retrieval
        context = await self.rag_service.retrieve_context(
            query=symptoms_text,
            organization_id=organization_id,
            top_k=5,
        )

        # Step 3: Detailed analysis with GPT-4o
        analysis_result = await self._detailed_analysis(full_text, context)

        total_latency = int((time.time() - total_start) * 1000)
        total_tokens = urgency_result["tokens_used"] + analysis_result["tokens_used"]
        total_cost = urgency_result["cost_usd"] + analysis_result["cost_usd"]

        # Store symptom analysis in DB
        analysis_record = {
            "id": analysis_id,
            "organization_id": organization_id,
            "patient_id": patient_id,
            "symptoms_text": symptoms_text,
            "urgency": urgency_result["urgency"],
            "urgency_confidence": urgency_result["confidence"],
            "possible_conditions": analysis_result.get("possible_conditions", []),
            "recommended_action": analysis_result.get("recommended_action", "monitor"),
            "follow_up_questions": analysis_result.get("follow_up_questions", []),
            "sources": analysis_result.get("sources", []),
            "disclaimer": MEDICAL_DISCLAIMER,
            "model_used": self.settings.ai_default_model,
            "tokens_used": total_tokens,
            "cost_usd": total_cost,
            "latency_ms": total_latency,
        }
        self.db.table("symptom_analyses").insert(analysis_record).execute()

        # Log AI decision
        await self.audit_service.log_ai_decision(
            organization_id=organization_id,
            patient_id=patient_id,
            decision_type="symptom_analysis",
            model=self.settings.ai_default_model,
            input_summary=f"Symptoms: {symptoms_text[:200]}",
            output_summary=f"Urgency: {urgency_result['urgency']}, Conditions: {len(analysis_result.get('possible_conditions', []))}",
            confidence=urgency_result["confidence"],
            input_tokens=urgency_result.get("input_tokens", 0) + analysis_result.get("input_tokens", 0),
            output_tokens=urgency_result.get("output_tokens", 0) + analysis_result.get("output_tokens", 0),
            cost_usd=total_cost,
            latency_ms=total_latency,
        )

        return {
            "analysis_id": analysis_id,
            "urgency": urgency_result["urgency"],
            "urgency_confidence": urgency_result["confidence"],
            "possible_conditions": analysis_result.get("possible_conditions", []),
            "recommended_action": analysis_result.get("recommended_action", "monitor"),
            "follow_up_questions": analysis_result.get("follow_up_questions", []),
            "sources": analysis_result.get("sources", []),
            "disclaimer": MEDICAL_DISCLAIMER,
            "ai_metadata": {
                "model": self.settings.ai_default_model,
                "tokens_used": total_tokens,
                "cost_usd": total_cost,
                "latency_ms": total_latency,
            },
        }

    async def _classify_urgency(self, symptoms_text: str) -> dict:
        """Fast urgency classification using lightweight model."""
        start = time.time()
        try:
            response = await self.openai.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": URGENCY_CLASSIFICATION_PROMPT},
                    {"role": "user", "content": symptoms_text},
                ],
                max_tokens=200,
                temperature=0.1,
                response_format={"type": "json_object"},
            )
            latency = int((time.time() - start) * 1000)
            content = response.choices[0].message.content or "{}"
            result = json.loads(content)
            usage = response.usage
            return {
                "urgency": result.get("urgency", "routine"),
                "confidence": result.get("confidence", 0.5),
                "reasoning": result.get("reasoning", ""),
                "tokens_used": (usage.prompt_tokens + usage.completion_tokens) if usage else 0,
                "input_tokens": usage.prompt_tokens if usage else 0,
                "output_tokens": usage.completion_tokens if usage else 0,
                "cost_usd": (
                    (usage.prompt_tokens * 0.15 / 1_000_000 + usage.completion_tokens * 0.60 / 1_000_000)
                    if usage else 0.0
                ),
                "latency_ms": latency,
            }
        except Exception as e:
            logger.error("urgency_classification_failed", error=str(e))
            return {
                "urgency": "routine",
                "confidence": 0.0,
                "reasoning": "Classification failed, defaulting to routine",
                "tokens_used": 0,
                "input_tokens": 0,
                "output_tokens": 0,
                "cost_usd": 0.0,
                "latency_ms": int((time.time() - start) * 1000),
            }

    async def _detailed_analysis(self, symptoms_text: str, context: list[dict]) -> dict:
        """Detailed symptom analysis using GPT-4o with RAG context."""
        start = time.time()
        try:
            result = await self.rag_service.generate_response(
                query=symptoms_text,
                context=context,
                system_prompt=SYMPTOM_ANALYSIS_PROMPT,
                model=self.settings.ai_default_model,
            )
            content = result["content"]
            # Parse JSON from response
            try:
                parsed = json.loads(content)
            except json.JSONDecodeError:
                # Try to extract JSON from markdown code block
                if "```json" in content:
                    json_str = content.split("```json")[1].split("```")[0].strip()
                    parsed = json.loads(json_str)
                elif "```" in content:
                    json_str = content.split("```")[1].split("```")[0].strip()
                    parsed = json.loads(json_str)
                else:
                    parsed = {}

            return {
                **parsed,
                "tokens_used": result["tokens_used"],
                "input_tokens": result["input_tokens"],
                "output_tokens": result["output_tokens"],
                "cost_usd": result["cost_usd"],
                "latency_ms": result["latency_ms"],
            }
        except Exception as e:
            logger.error("detailed_analysis_failed", error=str(e))
            raise AIServiceError(
                message="Failed to analyze symptoms",
                details={"error": str(e)},
            )

    async def get_analysis(self, analysis_id: str, organization_id: str) -> dict | None:
        result = (
            self.db.table("symptom_analyses")
            .select("*")
            .eq("id", analysis_id)
            .eq("organization_id", organization_id)
            .maybe_single()
            .execute()
        )
        return result.data

    async def get_history(
        self,
        patient_id: str,
        organization_id: str,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[dict], int]:
        result = (
            self.db.table("symptom_analyses")
            .select("*", count="exact")
            .eq("patient_id", patient_id)
            .eq("organization_id", organization_id)
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )
        return result.data or [], result.count or 0


def get_symptom_service() -> SymptomService:
    return SymptomService()

"""Report service — upload, AI analysis, doctor review."""

from __future__ import annotations

import json
import time
import uuid

import structlog

from app.core.config import get_settings
from app.core.exceptions import AIServiceError, NotFoundError
from app.integrations.openai_client import get_openai_client
from app.integrations.s3_client import generate_presigned_url, upload_file
from app.repositories.report_repo import ReportRepository
from app.services.audit_service import AuditService
from app.services.rag_service import RAGService

logger = structlog.get_logger()

REPORT_ANALYSIS_PROMPT = """You are a medical AI assistant analyzing a lab report.

Provide two summaries:
1. summary_patient: Plain language explanation for the patient (no jargon)
2. summary_doctor: Clinical summary for the doctor (include values, ranges, significance)

Also identify abnormal values and provide trend context if previous results are available.

Respond with valid JSON:
{
  "summary_patient": "string",
  "summary_doctor": "string",
  "abnormal_values": [
    {
      "parameter": "string",
      "value": "number or string",
      "unit": "string",
      "reference_range": "string",
      "severity": "normal|elevated|low|critical",
      "clinical_significance": "string"
    }
  ],
  "trend_comparison": null,
  "sources": [{"title": "string", "type": "clinical_guideline|research"}],
  "confidence": 0.0-1.0
}

IMPORTANT: This analysis does NOT constitute a diagnosis. Include caveats where appropriate.
"""


class ReportService:
    def __init__(self):
        self.report_repo = ReportRepository()
        self.rag_service = RAGService()
        self.audit_service = AuditService()
        self.openai = get_openai_client()
        self.settings = get_settings()

    async def upload_report(
        self,
        organization_id: str,
        patient_id: str,
        file_bytes: bytes,
        file_name: str,
        report_type: str,
        uploaded_by: str,
        report_date: str | None = None,
        notes: str | None = None,
        content_type: str = "application/pdf",
    ) -> dict:
        """Upload report file to S3 and create DB record."""
        report_id = str(uuid.uuid4())
        s3_key = f"reports/{organization_id}/{patient_id}/{report_id}/{file_name}"

        # Upload to S3
        upload_file(file_bytes, s3_key, content_type)
        file_url = generate_presigned_url(s3_key)

        # Create DB record
        report_data = {
            "id": report_id,
            "organization_id": organization_id,
            "patient_id": patient_id,
            "report_type": report_type,
            "report_date": report_date,
            "file_url": s3_key,
            "file_name": file_name,
            "status": "uploaded",
            "uploaded_by": uploaded_by,
            "notes": notes,
        }
        record = await self.report_repo.create(report_data)
        record["file_url"] = file_url
        return record

    async def analyze_report(
        self, report_id: str, organization_id: str
    ) -> dict:
        """AI analysis of a medical report."""
        report = await self.report_repo.get_by_id(report_id, organization_id)
        if not report:
            raise NotFoundError("Report", report_id)

        # Update status to processing
        await self.report_repo.update_status(report_id, organization_id, "processing")

        start_time = time.time()

        try:
            # For now, we use the report metadata and notes for analysis
            # In production, this would parse the PDF text via OCR/text extraction
            report_text = f"Report type: {report.get('report_type', 'unknown')}"
            if report.get("notes"):
                report_text += f"\nNotes: {report['notes']}"

            # Retrieve relevant medical context
            context = await self.rag_service.retrieve_context(
                query=f"lab report {report.get('report_type', '')} analysis reference ranges",
                organization_id=organization_id,
                top_k=3,
            )

            # Generate analysis
            result = await self.rag_service.generate_response(
                query=report_text,
                context=context,
                system_prompt=REPORT_ANALYSIS_PROMPT,
                model=self.settings.ai_default_model,
            )

            # Parse the response
            content = result["content"]
            try:
                parsed = json.loads(content)
            except json.JSONDecodeError:
                if "```json" in content:
                    json_str = content.split("```json")[1].split("```")[0].strip()
                    parsed = json.loads(json_str)
                else:
                    parsed = {
                        "summary_patient": content,
                        "summary_doctor": content,
                        "abnormal_values": [],
                        "confidence": 0.5,
                    }

            latency_ms = int((time.time() - start_time) * 1000)

            # Store analysis
            analysis_data = {
                "organization_id": organization_id,
                "report_id": report_id,
                "patient_id": report["patient_id"],
                "summary_patient": parsed.get("summary_patient", ""),
                "summary_doctor": parsed.get("summary_doctor", ""),
                "abnormal_values": parsed.get("abnormal_values", []),
                "trend_comparison": parsed.get("trend_comparison"),
                "sources": parsed.get("sources", result.get("sources", [])),
                "confidence": parsed.get("confidence", 0.5),
                "model_used": result["model"],
                "tokens_used": result["tokens_used"],
                "cost_usd": result["cost_usd"],
                "review_status": "pending",
            }
            analysis = await self.report_repo.create_analysis(analysis_data)

            # Update report status
            await self.report_repo.update_status(report_id, organization_id, "analyzed")

            # Log AI decision
            await self.audit_service.log_ai_decision(
                organization_id=organization_id,
                patient_id=report["patient_id"],
                decision_type="report_interpretation",
                model=result["model"],
                input_summary=f"Report type: {report.get('report_type', '')}",
                output_summary=f"Abnormal values: {len(parsed.get('abnormal_values', []))}",
                confidence=parsed.get("confidence", 0.5),
                input_tokens=result.get("input_tokens", 0),
                output_tokens=result.get("output_tokens", 0),
                cost_usd=result["cost_usd"],
                latency_ms=latency_ms,
            )

            return analysis

        except Exception as e:
            await self.report_repo.update_status(report_id, organization_id, "failed")
            logger.error("report_analysis_failed", report_id=report_id, error=str(e))
            raise AIServiceError(
                message="Failed to analyze report",
                details={"report_id": report_id, "error": str(e)},
            )

    async def get_report_detail(self, report_id: str, organization_id: str) -> dict:
        """Get report with AI analysis and doctor review."""
        report = await self.report_repo.get_by_id(report_id, organization_id)
        if not report:
            raise NotFoundError("Report", report_id)

        # Generate presigned URL for file access
        if report.get("file_url"):
            report["file_url"] = generate_presigned_url(report["file_url"])

        # Get analysis if available
        analysis = await self.report_repo.get_analysis(report_id, organization_id)

        result = {**report}
        if analysis:
            result["ai_analysis"] = {
                "summary_patient": analysis.get("summary_patient", ""),
                "summary_doctor": analysis.get("summary_doctor", ""),
                "abnormal_values": analysis.get("abnormal_values", []),
                "trend_comparison": analysis.get("trend_comparison"),
                "sources": analysis.get("sources", []),
                "confidence": analysis.get("confidence", 0.0),
            }
            if analysis.get("reviewed_by"):
                result["doctor_review"] = {
                    "reviewed_by": analysis["reviewed_by"],
                    "reviewed_at": analysis.get("reviewed_at"),
                    "notes": analysis.get("review_notes"),
                    "status": analysis.get("review_status"),
                }
        else:
            result["ai_analysis"] = None
            result["doctor_review"] = None

        return result

    async def get_patient_reports(
        self,
        patient_id: str,
        organization_id: str,
        report_type: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        reports, total = await self.report_repo.get_by_patient(
            patient_id=patient_id,
            organization_id=organization_id,
            report_type=report_type,
            offset=offset,
            limit=page_size,
        )
        # Generate presigned URLs
        for report in reports:
            if report.get("file_url"):
                report["file_url"] = generate_presigned_url(report["file_url"])
        return reports, total

    async def review_report(
        self,
        report_id: str,
        organization_id: str,
        doctor_id: str,
        status: str,
        notes: str | None = None,
    ) -> dict:
        """Doctor reviews and validates AI analysis."""
        report = await self.report_repo.get_by_id(report_id, organization_id)
        if not report:
            raise NotFoundError("Report", report_id)

        from datetime import datetime, timezone

        review_data = {
            "reviewed_by": doctor_id,
            "reviewed_at": datetime.now(timezone.utc).isoformat(),
            "review_status": status,
            "review_notes": notes,
        }
        result = await self.report_repo.update_review(report_id, organization_id, review_data)

        # Update report status to reviewed
        await self.report_repo.update_status(report_id, organization_id, "reviewed")

        return result or review_data


def get_report_service() -> ReportService:
    return ReportService()

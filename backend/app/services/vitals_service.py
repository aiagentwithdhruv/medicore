"""Vitals service — ingestion, threshold checking, trend analysis."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import structlog

from app.repositories.vitals_repo import VitalsRepository
from app.repositories.patient_repo import PatientRepository
from app.services.alert_service import AlertService

logger = structlog.get_logger()

# Default vitals thresholds (can be overridden per department or per patient)
DEFAULT_THRESHOLDS: dict[str, dict] = {
    "heart_rate": {"min": 50, "max": 120, "critical_min": 40, "critical_max": 150},
    "blood_pressure_systolic": {"min": 90, "max": 140, "critical_min": 70, "critical_max": 180},
    "blood_pressure_diastolic": {"min": 60, "max": 90, "critical_min": 40, "critical_max": 120},
    "spo2": {"min": 92, "max": 100, "critical_min": 85, "critical_max": 100},
    "temperature": {"min": 36.0, "max": 37.8, "critical_min": 35.0, "critical_max": 39.5},
    "respiratory_rate": {"min": 12, "max": 20, "critical_min": 8, "critical_max": 30},
    "blood_glucose": {"min": 70, "max": 140, "critical_min": 50, "critical_max": 300},
}


class VitalsService:
    def __init__(self):
        self.vitals_repo = VitalsRepository()
        self.patient_repo = PatientRepository()
        self.alert_service = AlertService()

    async def ingest_vitals(
        self,
        organization_id: str,
        patient_id: str,
        readings: list[dict],
        recorded_by: str,
        notes: str | None = None,
    ) -> dict:
        """Store vitals readings and check for threshold violations."""
        # Prepare records for batch insert
        records = []
        for reading in readings:
            records.append({
                "organization_id": organization_id,
                "patient_id": patient_id,
                "vital_type": reading["type"],
                "value": reading["value"],
                "unit": reading["unit"],
                "recorded_at": reading["recorded_at"],
                "recorded_by": recorded_by,
                "source": "manual",
                "notes": notes,
            })

        await self.vitals_repo.create_readings(records)

        # Check thresholds and trigger alerts
        alerts_triggered = await self._check_thresholds(
            organization_id, patient_id, readings
        )

        return {
            "patient_id": patient_id,
            "readings_count": len(readings),
            "alerts_triggered": alerts_triggered,
        }

    async def _check_thresholds(
        self,
        organization_id: str,
        patient_id: str,
        readings: list[dict],
    ) -> list[dict]:
        """Check each reading against thresholds and create alerts for violations."""
        # Get patient-specific thresholds
        patient_thresholds = await self.vitals_repo.get_thresholds(patient_id, organization_id)
        threshold_map: dict[str, dict] = {}
        for pt in patient_thresholds:
            threshold_map[pt["vital_type"]] = pt

        # Get patient info for department-level thresholds
        patient = await self.patient_repo.get_by_id(patient_id, organization_id)
        dept_thresholds: dict | None = None
        if patient and patient.get("department_id"):
            dept_thresholds = await self.vitals_repo.get_department_thresholds(
                patient["department_id"], organization_id
            )

        alerts_triggered: list[dict] = []

        for reading in readings:
            vital_type = reading["type"]
            value = reading["value"]

            # Priority: patient-specific > department > default
            thresholds = threshold_map.get(vital_type)
            if not thresholds and dept_thresholds:
                thresholds = dept_thresholds.get(vital_type)
            if not thresholds:
                thresholds = DEFAULT_THRESHOLDS.get(vital_type)

            if not thresholds:
                continue

            min_val = thresholds.get("min") or thresholds.get("min_value")
            max_val = thresholds.get("max") or thresholds.get("max_value")
            crit_min = thresholds.get("critical_min") or thresholds.get("critical_min")
            crit_max = thresholds.get("critical_max") or thresholds.get("critical_max")

            severity = None
            if crit_min is not None and value < crit_min:
                severity = "critical"
            elif crit_max is not None and value > crit_max:
                severity = "critical"
            elif min_val is not None and value < min_val:
                severity = "warning"
            elif max_val is not None and value > max_val:
                severity = "warning"

            if severity:
                alert = await self.alert_service.create_alert(
                    organization_id=organization_id,
                    patient_id=patient_id,
                    alert_type="vitals_anomaly",
                    severity=severity,
                    title=f"{vital_type.replace('_', ' ').title()} out of range",
                    message=f"{vital_type.replace('_', ' ').title()} reading of {value} {reading.get('unit', '')} is outside normal range",
                    trigger_data={
                        "vital_type": vital_type,
                        "value": value,
                        "unit": reading.get("unit", ""),
                        "threshold": thresholds,
                    },
                )
                alerts_triggered.append({
                    "alert_id": alert["id"],
                    "vital_type": vital_type,
                    "severity": severity,
                    "value": value,
                })

        return alerts_triggered

    async def get_vitals(
        self,
        patient_id: str,
        organization_id: str,
        vital_type: str | None = None,
        start_time: str | None = None,
        end_time: str | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        return await self.vitals_repo.get_by_patient(
            patient_id=patient_id,
            organization_id=organization_id,
            vital_type=vital_type,
            start_time=start_time,
            end_time=end_time,
            offset=offset,
            limit=page_size,
        )

    async def get_latest(self, patient_id: str, organization_id: str) -> list[dict]:
        return await self.vitals_repo.get_latest(patient_id, organization_id)

    async def get_trends(
        self,
        patient_id: str,
        organization_id: str,
        vital_type: str,
        days: int = 7,
    ) -> dict:
        """Compute trend analysis for a specific vital type over N days."""
        start_time = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        readings, _ = await self.vitals_repo.get_by_patient(
            patient_id=patient_id,
            organization_id=organization_id,
            vital_type=vital_type,
            start_time=start_time,
            offset=0,
            limit=1000,
        )

        if not readings:
            return {
                "vital_type": vital_type,
                "readings": [],
                "average": 0.0,
                "min": 0.0,
                "max": 0.0,
                "direction": "stable",
            }

        values = [r["value"] for r in readings]
        avg = sum(values) / len(values)
        min_val = min(values)
        max_val = max(values)

        # Determine direction by comparing first half vs second half averages
        if len(values) >= 4:
            mid = len(values) // 2
            first_half_avg = sum(values[:mid]) / mid
            second_half_avg = sum(values[mid:]) / (len(values) - mid)
            diff_pct = abs(second_half_avg - first_half_avg) / (first_half_avg or 1)
            if diff_pct < 0.05:
                direction = "stable"
            elif second_half_avg > first_half_avg:
                direction = "increasing"
            else:
                direction = "decreasing"
        else:
            direction = "stable"

        return {
            "vital_type": vital_type,
            "readings": [
                {"value": r["value"], "recorded_at": r["recorded_at"]} for r in readings
            ],
            "average": round(avg, 2),
            "min": min_val,
            "max": max_val,
            "direction": direction,
        }


def get_vitals_service() -> VitalsService:
    return VitalsService()

"""Patient service — CRUD with PHI encryption, medical history, consent."""

from __future__ import annotations

import json
from datetime import datetime, timezone

import structlog

from app.core.encryption import decrypt_phi, encrypt_phi
from app.core.exceptions import NotFoundError
from app.repositories.patient_repo import PatientRepository
from app.repositories.encounter_repo import EncounterRepository

logger = structlog.get_logger()

# Fields that contain PHI and must be encrypted at rest
PHI_FIELDS = ["first_name", "last_name", "date_of_birth", "phone", "email", "emergency_contact"]


def _encrypt_patient_data(data: dict) -> dict:
    """Encrypt PHI fields before storage."""
    encrypted = data.copy()
    for field in PHI_FIELDS:
        if field in encrypted and encrypted[field] is not None:
            value = encrypted[field]
            if isinstance(value, dict):
                value = json.dumps(value)
            elif not isinstance(value, str):
                value = str(value)
            encrypted[field] = encrypt_phi(value)
    return encrypted


def _decrypt_patient_data(data: dict) -> dict:
    """Decrypt PHI fields after retrieval."""
    decrypted = data.copy()
    for field in PHI_FIELDS:
        if field in decrypted and decrypted[field]:
            raw = decrypt_phi(decrypted[field])
            if field == "emergency_contact":
                try:
                    decrypted[field] = json.loads(raw)
                except (json.JSONDecodeError, TypeError):
                    decrypted[field] = raw
            else:
                decrypted[field] = raw
    return decrypted


class PatientService:
    def __init__(self):
        self.patient_repo = PatientRepository()
        self.encounter_repo = EncounterRepository()

    async def create_patient(self, organization_id: str, data: dict) -> dict:
        patient_data = {**data, "organization_id": organization_id, "status": "active"}
        encrypted = _encrypt_patient_data(patient_data)
        record = await self.patient_repo.create(encrypted)
        return _decrypt_patient_data(record)

    async def get_patient(self, patient_id: str, organization_id: str) -> dict:
        record = await self.patient_repo.get_by_id(patient_id, organization_id)
        if not record:
            raise NotFoundError("Patient", patient_id)
        return _decrypt_patient_data(record)

    async def update_patient(self, patient_id: str, organization_id: str, data: dict) -> dict:
        # Only encrypt fields that are actually being updated
        update_data = {k: v for k, v in data.items() if v is not None}
        if not update_data:
            return await self.get_patient(patient_id, organization_id)

        encrypted = _encrypt_patient_data(update_data)
        record = await self.patient_repo.update(patient_id, organization_id, encrypted)
        if not record:
            raise NotFoundError("Patient", patient_id)
        return _decrypt_patient_data(record)

    async def list_patients(
        self,
        organization_id: str,
        department_id: str | None = None,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        records, total = await self.patient_repo.list_by_org(
            organization_id=organization_id,
            department_id=department_id,
            status=status,
            offset=offset,
            limit=page_size,
        )
        decrypted = [_decrypt_patient_data(r) for r in records]
        return decrypted, total

    # ── Medical History ──

    async def add_medical_history(
        self,
        patient_id: str,
        organization_id: str,
        recorded_by: str,
        data: dict,
    ) -> dict:
        # Verify patient exists
        await self.get_patient(patient_id, organization_id)
        history_data = {
            **data,
            "patient_id": patient_id,
            "organization_id": organization_id,
            "recorded_by": recorded_by,
        }
        return await self.patient_repo.add_history(history_data)

    async def get_medical_history(
        self,
        patient_id: str,
        organization_id: str,
        history_type: str | None = None,
    ) -> list[dict]:
        return await self.patient_repo.get_history(patient_id, organization_id, history_type)

    # ── Encounters ──

    async def create_encounter(
        self, patient_id: str, organization_id: str, data: dict
    ) -> dict:
        await self.get_patient(patient_id, organization_id)
        encounter_data = {
            **data,
            "patient_id": patient_id,
            "organization_id": organization_id,
            "status": "in_progress",
            "started_at": datetime.now(timezone.utc).isoformat(),
        }
        return await self.encounter_repo.create(encounter_data)

    async def get_encounters(
        self,
        patient_id: str,
        organization_id: str,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        offset = (page - 1) * page_size
        return await self.encounter_repo.get_by_patient(
            patient_id, organization_id, offset=offset, limit=page_size
        )

    # ── Timeline ──

    async def get_timeline(self, patient_id: str, organization_id: str) -> list[dict]:
        """Build a unified timeline of encounters, vitals, alerts, reports for a patient."""
        encounters, _ = await self.encounter_repo.get_by_patient(
            patient_id, organization_id, offset=0, limit=50
        )
        timeline: list[dict] = []
        for enc in encounters:
            timeline.append({
                "type": "encounter",
                "timestamp": enc.get("started_at") or enc.get("created_at"),
                "data": enc,
            })
        timeline.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
        return timeline

    # ── Consent ──

    async def set_consent(
        self,
        patient_id: str,
        organization_id: str,
        recorded_by: str,
        consent_type: str,
        granted: bool,
    ) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        data = {
            "patient_id": patient_id,
            "organization_id": organization_id,
            "consent_type": consent_type,
            "granted": granted,
            "recorded_by": recorded_by,
            "granted_at": now if granted else None,
            "revoked_at": now if not granted else None,
        }
        return await self.patient_repo.set_consent(data)

    async def get_consent(self, patient_id: str, organization_id: str) -> list[dict]:
        return await self.patient_repo.get_consent(patient_id, organization_id)


def get_patient_service() -> PatientService:
    return PatientService()

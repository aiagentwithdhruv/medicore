"""Patient schemas for CRUD, medical history, and consent."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, EmailStr, Field


class PatientCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    date_of_birth: date
    gender: str = Field(pattern="^(male|female|other|prefer_not_to_say)$")
    blood_type: str | None = None
    phone: str | None = None
    email: EmailStr | None = None
    emergency_contact: dict | None = None
    department_id: str | None = None
    ward: str | None = None
    bed: str | None = None


class PatientUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    blood_type: str | None = None
    phone: str | None = None
    email: str | None = None
    emergency_contact: dict | None = None
    department_id: str | None = None
    ward: str | None = None
    bed: str | None = None
    status: str | None = None


class PatientResponse(BaseModel):
    id: str
    organization_id: str
    user_id: str | None = None
    first_name: str
    last_name: str
    date_of_birth: str
    gender: str
    blood_type: str | None = None
    phone: str | None = None
    email: str | None = None
    department_id: str | None = None
    ward: str | None = None
    bed: str | None = None
    status: str = "active"
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class MedicalHistoryCreate(BaseModel):
    type: str = Field(pattern="^(condition|allergy|medication|surgery|family_history)$")
    name: str = Field(min_length=1, max_length=500)
    details: dict | None = None
    status: str = "active"
    start_date: date | None = None
    end_date: date | None = None


class MedicalHistoryResponse(BaseModel):
    id: str
    patient_id: str
    type: str
    name: str
    details: dict | None = None
    status: str
    start_date: date | None = None
    end_date: date | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class EncounterCreate(BaseModel):
    doctor_id: str | None = None
    nurse_id: str | None = None
    encounter_type: str = Field(pattern="^(outpatient|inpatient|emergency|telemedicine)$")
    department_id: str | None = None
    chief_complaint: str = Field(min_length=1)
    notes: str | None = None
    diagnosis: dict | None = None
    treatment_plan: dict | None = None


class EncounterResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: str | None = None
    nurse_id: str | None = None
    encounter_type: str
    department_id: str | None = None
    status: str
    chief_complaint: str
    notes: str | None = None
    diagnosis: dict | None = None
    treatment_plan: dict | None = None
    started_at: datetime | None = None
    ended_at: datetime | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class ConsentCreate(BaseModel):
    consent_type: str = Field(pattern="^(data_sharing|ai_interaction|research|voice_recording)$")
    granted: bool


class ConsentResponse(BaseModel):
    id: str
    patient_id: str
    consent_type: str
    granted: bool
    granted_at: datetime | None = None
    revoked_at: datetime | None = None

    model_config = {"from_attributes": True}

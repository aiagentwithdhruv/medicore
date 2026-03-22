---
name: MediCore Frontend Project
description: MediCore AI Medical Assistant frontend — Next.js 14 App Router with role-based layouts for patient/nurse/doctor/lab/admin
type: project
---

MediCore frontend is at `/Volumes/Dhruv_SSD/AIwithDhruv/Claude/Euron/Zero-to-Production-AI-Product-Engineering/medical-ai/frontend/`.

**Why:** Part of Euron Zero-to-Production course, Project 5 (MediCore). Sellable SaaS for medical AI monitoring.

**Stack:** Next.js 14, React 18, TypeScript strict, Tailwind CSS, Recharts, Supabase SSR, date-fns, lucide-react

**Design system:** sky blue primary (#0EA5E9), flat cards (no shadows), pill buttons (rounded-full), Inter font, no inline styles

**Role-based routing:**
- Patient: `/symptoms`, `/reports`, `/history`, `/appointments`
- Nurse: `/nurse/dashboard`, `/nurse/patients`, `/nurse/alerts`
- Doctor: `/doctor/dashboard`, `/doctor/patients`, `/doctor/reports/[id]`, `/doctor/alerts`
- Lab: `/lab/upload`, `/lab/reports`
- Admin: `/admin/dashboard`, `/admin/users`, `/admin/departments`, `/admin/knowledge`, `/admin/settings`

**Route group layouts:** Each role has its own `(role)/layout.tsx` that wraps in `AppShell` with role enforcement.

**Key patterns:**
- `AppShell` component at `components/layout/app-shell.tsx` handles auth redirect + role guard
- All API calls go through `lib/api.ts` centralized fetch wrapper
- Auth tokens stored in localStorage (`medicore_access_token`)
- WebSocket hook at `hooks/useWebSocket.ts` for real-time vitals/alerts (stub, ready to wire)
- `VitalsDashboard` component renders multi-patient vitals grid for nurses

**How to apply:** When modifying or extending MediCore frontend, follow the existing AppShell + service + hook patterns. Don't break role-based routing.

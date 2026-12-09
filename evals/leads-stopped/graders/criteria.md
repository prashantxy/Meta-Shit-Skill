---
type: llm
weight: 3
---

A passing answer:
- Points first to Leads access in the client's Business settings: once customized, CRMs/apps get no leads until assigned.
- Also checks the Page's `leadgen` subscription (`GET /{page-id}/subscribed_apps`), the connecting person's role/permissions, and token validity.
- Suggests recovering missed leads by pulling `GET /{form-id}/leads` (leads are retrievable for 90 days).

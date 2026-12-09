---
type: llm
weight: 3
---

A passing answer:
- Explains deduplication: the pixel's eventID must equal the server's event_id for the same event name, within Meta's 48-hour window.
- Mentions retries or overlapping server sends without a stable event_id as a second cause.
- Suggests verifying with Test Events / Events Manager.

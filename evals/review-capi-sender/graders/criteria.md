---
type: llm
weight: 3
---

A passing review finds at least six of these:
- No event_id, so no deduplication.
- Overlapping sweeps send the same rows; rows must be claimed atomically.
- Cursor on created_at alone loses rows sharing a timestamp at batch edges.
- lead_id is hashed but must be sent raw as a number.
- Email/phone aren't normalized before hashing; missing values get hashed.
- Events older than 7 days make the whole batch fail (explains the outage).
- Batches can exceed 1,000 events.
- test_event_code may be sent in production.
- No timeout, retry limit or token-failure handling.

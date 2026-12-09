---
type: llm
weight: 3
---

A passing review finds at least five of these:
- Subscribing with subscribed_fields=leadgen alone can drop the Page's other fields (messages); read, send the union, confirm.
- 200 is returned before the event is saved.
- No webhook signature check.
- Plain INSERT without a unique key on the leadgen id; should upsert.
- Retries forever every minute, in memory; 190/permission errors should stop and mark disconnected; others need backoff, limit, persistence.
- No reconcile via GET /{form-id}/leads (within 90 days).
- Page tokens stored unencrypted.

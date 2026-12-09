---
type: llm
weight: 3
---

A passing review finds at least five of these, with the first two near the top:
- Only `text` messages are kept, so `button`/`interactive` replies (taps) are dropped.
- 200 is returned before the queue publish, and publish failures are only logged, so messages are lost and Meta won't retry.
- The signature is computed over re-serialized JSON instead of the raw body.
- Signature comparison isn't constant-time.
- The GET verification doesn't check hub.verify_token.
- No deduplication of retried events (by message id / wamid).
- Failed statuses' error codes aren't stored.
- Mentions that conversation routing to another partner could also explain missing taps.

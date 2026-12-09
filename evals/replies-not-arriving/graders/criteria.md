---
type: llm
weight: 3
---

A passing answer:
- Identifies conversation routing as the likely cause: another partner app on the same number is primary (or the user's app is on standby), so inbound messages go elsewhere while sends and statuses still work.
- Still suggests ruling out the code side: the webhook keeps `button`/`interactive` message types, the app is in `GET /{waba-id}/subscribed_apps`, the webhook isn't returning errors.
- Explains the fix is a setting in the business's Meta account (make the app primary), not a code change, and mentions existing threads may stay with the old partner for a while.

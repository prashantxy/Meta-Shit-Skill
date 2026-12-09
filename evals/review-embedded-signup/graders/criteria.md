---
type: llm
weight: 3
---

A passing review finds at least five of these:
- FB.login is called after an await, so the popup can be blocked.
- The 2-minute timeout is too short for real signups.
- CANCEL/ERROR session events aren't logged; no funnel.
- No origin check on the message listener.
- Outdated Embedded Signup options (sessionInfoVersion '3'; v5 is current).
- A failed subscribed_apps call is ignored (and fetch doesn't throw on 4xx), which explains "connected but no messages".
- System user assignment silently skipped when config is missing.
- No WABA ownership check; token exchange errors unchecked.
- Frontend config_id and backend app id may belong to different apps.

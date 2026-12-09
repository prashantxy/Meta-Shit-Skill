# Examples

Try the skill on these. Each code example is a small, realistic piece of a Meta integration with bugs that are common in production, a symptom as a user would report it, and an answer key of what the skill should find.

| Example | Symptom | Covers |
|---|---|---|
| [whatsapp-webhook](whatsapp-webhook) | Button taps never reach us; some replies go missing | Message types, acknowledge-after-save, signatures on raw bytes, dedupe, routing |
| [embedded-signup](embedded-signup) | Most WhatsApp connects fail and we can't reproduce it | Popup blocking, timeouts, session events, Embedded Signup v5, `subscribed_apps`, config drift |
| [capi-sender](capi-sender) | Meta counts our lead conversions several times and misses others | `event_id`, row claiming, cursors, `lead_id` hashing, the 7-day and 1,000-event rules |
| [lead-ads-webhook](lead-ads-webhook) | Connecting leads broke Messenger; duplicates; retry storms | `subscribed_fields`, save-before-200, upserts, error classes, reconcile |
| [use-cases.md](use-cases.md) | Eight problems with no code: 131037, missing replies, client-only failures, App Review, leads stopped, bill went up, double counting, retired tags | Diagnosis and what to tell the business |

Run one in Claude Code from the repo root:

```
/meta-business review examples/capi-sender/sender.js — Meta counts our lead conversions several times and misses others
```

Compare the answer with the README in that folder. The code is deliberately wrong; don't copy it.

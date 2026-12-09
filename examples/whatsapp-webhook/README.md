# Example: WhatsApp webhook receiver

## Symptom

> Customers say they tapped "Confirm order" on our WhatsApp message and nothing happened. Some text replies also go missing, a few a day. Sends work fine.

## Try it

```
/meta-business review examples/whatsapp-webhook/webhook.js — customers' button taps never reach us and some replies go missing
```

## What the skill should find

The answer key. A good review finds most of these and puts the first three at the top.

1. **Button taps are dropped in code.** The handler keeps only `type === "text"`. Button replies arrive as `button` (template quick replies) or `interactive` (`button_reply`, `list_reply`). Keep them.
2. **200 is sent before the message is safe.** `res.sendStatus(200)` runs before `queue.publish`, and a publish failure is only logged. Meta never retries, so those messages are lost for good. Publish (or persist) first, return 5xx if it fails.
3. **Rule out routing too.** Even with 1 fixed, taps can go to another partner app that is primary in Conversation Routing for the number. Check `GET /{waba-id}/subscribed_apps`, the number's `webhook_configuration`, and the routing settings in the business portfolio.
4. **The signature is computed over re-serialized JSON**, not the raw bytes Meta signed. Valid requests can fail the check (Unicode escapes, key order, number formats). Capture the raw body (`express.raw` or the `verify` hook of `express.json`) and HMAC that.
5. **Plain `===` comparison** of signatures leaks timing; use `crypto.timingSafeEqual` on equal-length buffers.
6. **The GET verification never checks `hub.verify_token`.** Anyone can register your URL.
7. **No deduplication.** Meta retries for up to 7 days and can deliver an event twice. Dedupe on `message.id` (`wamid`).
8. **Failed statuses are only logged.** `status.errors[]` carries the real error code (131047, 131026, ...). Store it against the message and surface it.
9. **No handling for other fields** a real integration needs to see: `message_template_status_update`, `template_category_update`, account updates.

References: [whatsapp-messaging.md](../../skills/meta-business/references/whatsapp-messaging.md), [triage.md](../../skills/meta-business/references/triage.md).

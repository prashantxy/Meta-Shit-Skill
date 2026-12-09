# WhatsApp: sending and receiving

## Inbound webhooks

Meta sends every inbound message, button tap, interactive reply and status update (sent, delivered, read, failed) to your webhook.

- **Verification.** Answer `GET` with `hub.mode=subscribe` by checking `hub.verify_token` and echoing `hub.challenge`.
- **Signature.** Check `X-Hub-Signature-256` = `sha256=` + HMAC-SHA256(app secret, raw body). Capture the raw body before any JSON middleware.
- **Acknowledge last.** Persist or enqueue the event, then return 200. If the enqueue fails, return 5xx so Meta retries. A common bug: the handler returns 200 and the queue publish fails afterwards; the message is lost and Meta never retries.
- **Answer fast.** Do the work after enqueueing, not inside the request. Slow or failing webhooks get retried and, if it goes on, Meta can disable delivery to the URL.
- **Idempotency.** Meta can deliver the same event more than once. Key on the message id (`wamid`).
- **Statuses matter.** A send that returned 200 can still fail later; the `failed` status carries the real error code. Store and surface it.

## Conversation routing: who receives inbound messages

A WhatsApp number can be connected to several partner apps (your platform, a BSP, a helpdesk). Meta delivers inbound messages only to the partner set as **primary** for that message type, under Business settings → WhatsApp accounts → the account → conversation routing (wording in the dashboard changes over time).

The tell: **your sends work, but replies and button taps never reach your webhook.** Sending doesn't depend on routing, receiving does.

The sharper tell: **status webhooks (sent, delivered, read) for your own sends still arrive, but inbound messages don't.** Statuses go to the app that sent the message; inbound messages go to the primary partner. If your logs show read receipts but no replies for the same chats, stop reading code and check routing.

Before blaming routing, rule out your side in one pass: the webhook verifies signatures on the raw body; the inbound filter keeps `button` and `interactive` types, not only `text`; non-2xx responses are logged with the body; `GET /{waba-id}/subscribed_apps` lists your app; `GET /{phone-number-id}?fields=webhook_configuration` shows where Meta sends this number's events. If all of that is clean, it's routing.

From a real incident: a merchant's cash-on-delivery confirmation template had "Confirm" and "Cancel" buttons. Taps never arrived. The number was also connected to an SMS/WhatsApp vendor that was primary for every message type, so every reply went to the vendor. The fix was in the merchant's Business settings, not in code:

1. The business admin opens conversation routing for the number and makes your app primary. Meta may require two-factor authentication on the admin's account first: even a "Full access" role was blocked until it was on.
   - In WhatsApp Manager the same number can show up under two messaging accounts, one per partner. That's normal; routing picks which one receives inbound messages.
   - Meta may refuse to remove the old partner outright. You don't need to remove it; changing the primary is enough. Whether to drop the other vendor is the merchant's call.
2. New conversations route to you at once. Existing conversations can keep going to the old partner until they go idle. Tell the merchant to expect a short overlap.
3. If calls are also routed, they move too. Tell the merchant.

Once taps arrive, check what they trigger. In the same incident a second bug hid behind the first: the confirm button's automation added a CRM tag by **name**, but the tag action only looked tags up by id and never created a missing one, so every confirmed order failed with "tag not found". Button payloads and template automations deserve the same end-to-end test as the send itself: tap the real button on a real phone and follow it into the CRM.

When offboarding a connection, check whether another active connection uses the same WABA before calling `DELETE /{waba-id}/subscribed_apps`. Otherwise removing one connection silently breaks the other.

## Display names and error 131037

Every number needs an approved display name before it can send. Until then every send fails with **131037** ("display name approval needed" or similar).

- `GET /{phone-number-id}?fields=verified_name,name_status`. `verified_name` is just the requested name. `name_status` says whether it is approved.
- In WhatsApp Manager, the name shown is not necessarily approved. Look at the status under it (in review, approved, rejected).
- If the business portfolio's onboarding is unfinished, WhatsApp Manager won't save the name and shows **no error**. Finishing the setup flow (for example Message campaigns → Get started) unlocks it.
- Meta-provided numbers (the free test numbers) are stricter and the error says so. A real brand should move to its own number in its own country.
- Business verification makes approval much more likely. Do it first when a name is rejected.
- If it still won't save, open a Meta support case with the phone number id, and screenshots of WhatsApp Manager.

Write this up for the merchant with [client-guides.md](client-guides.md). The fix is in their account.

## Templates

- Free-form messages only work inside the 24-hour customer service window (opened by the customer's last message). Outside it, send an approved template; otherwise 131047.
- Payload components must match the approved template exactly: same name, same language code, same number and type of parameters per component (header, body, buttons). Mismatches give 132000, 132012 or 132001 if the name or language doesn't exist.
- Meta can recategorize a utility template as marketing. Watch template status and category webhooks (`message_template_status_update`, `template_category_update`) and react quickly; review windows are short.
- Marketing templates are subject to per-user limits (131049). Don't retry these.

## Campaigns and rate limits

- Rate-limit per phone number id, not per tenant. Throughput (130429), same-recipient pair limits (131056) and WABA-level limits (80007) are separate.
- Check the number's messaging limit tier before a broadcast; a campaign bigger than the tier fails partway.
- Quality rating drops when users block or report. Watch `phone_number_quality_update` webhooks and pause campaigns when quality falls.
- Record each send's `wamid` against the campaign dispatch so statuses, replies and later conversions (CAPI) can be attributed.

## Tokens

One platform token shared by every tenant is one revocation away from a full outage. Prefer per-business tokens from the code exchange, stored encrypted, with the system user as a fallback you can reason about.

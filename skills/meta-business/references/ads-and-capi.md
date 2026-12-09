# Ads and the Conversions API (CAPI)

## Ads

- **Use the merchant's token.** Connect the merchant's ad account through a separate Facebook login asking for `ads_management` and `ads_read`. Every ads call uses that token. Never use the platform's system user token to create campaigns or spend budget.
- **Keep the two logins apart.** The messaging connect (your app, your system user) and the ads connect (the merchant's grant) are different flows with different tokens. Mixing them is how permission errors and wrong-account spend happen.
- **Click-to-WhatsApp (CTWA) campaigns.** Objective and destination must point at the merchant's WhatsApp number. The resulting chats carry a `ctwa_clid` in the first inbound message's `referral` object. Save it on the conversation; CAPI needs it.
- **Insights.** `GET /{campaign-id}/insights` with spend, impressions, reach and actions. For CTWA, "results" are messaging conversations started; derive cost per result yourself and label it.

## CAPI basics

CAPI tells Meta what happened after an ad or message so Meta credits the right ad and optimizes delivery.

- `POST /{dataset-id}/events` with `data: [...]`, and `test_event_code` only while testing.
- Every event: `event_name`, `event_time` (seconds), `action_source`, `event_id`, `user_data`.
- **Hash match keys** (`em`, `ph`, `fn`, `ln`, ...) with SHA-256 after normalizing: lowercase and trim emails; phone numbers as digits only with country code. Don't hash ids like `ctwa_clid`, `lead_id` or `fbc`.
- **`event_id` is mandatory in practice.** Meta deduplicates on `event_name` + `event_id`. If the browser pixel and the server send the same conversion, they must share the `event_id`.
- Use Events Manager → Test Events and diagnostics before trusting it.

## The three kinds of CAPI you'll end up with

| Kind | Reports | Trigger | Key fields |
|---|---|---|---|
| Campaign / purchase | Purchases attributed to a WhatsApp campaign or ad | An order (for example a Shopify webhook) matched to a campaign send | `action_source` per where it happened; hashed customer keys; order value and currency |
| CTWA conversation | A lead or purchase from a chat that started from a Click-to-WhatsApp ad | First inbound message with `ctwa_clid`, or later conversions in that chat | `action_source: business_messaging`, `messaging_channel: whatsapp`, `user_data.ctwa_clid`, the WABA or Page id |
| Lead quality (Lead Ads) | How far each Lead Ads lead got: qualified, converted, and pipeline stage changes | Lead status change in the CRM | `action_source: system_generated`, `user_data.lead_id` (the exact integer leadgen id, never a float or rounded string), `custom_data.lead_event_source` (your CRM name), `event_source: crm` |

Plan from the start to have one module own all of them. Three separate implementations drift: different hashing, different retry rules, and double reporting.

## Sending reliably

- **Outbox.** Write the CAPI event to an outbox table in the same transaction as the business change (status update, order). A sweep sends it. This survives crashes and deploys.
- **Lock before sending.** Overlapping sweeps will send the same rows. A stress test of one implementation found events sent up to 6 times. Claim rows with `SELECT ... FOR UPDATE SKIP LOCKED` or a claim column, not by reading then updating.
- **Cursor on (time, id).** A cursor on timestamp alone skips rows that share a timestamp at batch edges; those conversions are lost.
- **Timeouts and limits.** Every fetch to Meta has a timeout. Background work is bounded. Retries stop after a fixed count and mark the row dead.
- **Token failures pause sending.** On error 190 or a permission error, mark the connection disconnected and stop; don't burn retries. Tell the merchant to reconnect.
- **Backfill carefully.** Meta rejects events too far in the past (the window is days, not months). Cap backfills and don't replay history on every deploy.
- **Store when the status changed.** A backfill can only send the right `event_time` if you kept a `status_changed_at`. Without it you send "now", and Meta credits the wrong day.
- **Changing the stage mapping must not replay history.** When a merchant remaps which CRM stage counts as "qualified", send only changes from then on.
- **Stress-test the sender before launch.** Run several sweeps at once against a fake Meta endpoint, move a few hundred leads in one bulk action, and count events per `event_id`. Both the duplicate-send and the batch-edge bugs above only showed up this way.
- **Test event codes apply only to test sends.** Never leave one set in production config; those events don't count.

## Website pixel

If a form submits and navigates to a thank-you page, do a full page load rather than a client-side route change, so URL-based custom conversions keep firing. Send the same `event_id` from the pixel and the server event to deduplicate.

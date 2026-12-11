# Ads and the Conversions API (CAPI)

## Ads

- **Use the merchant's token.** Connect the merchant's ad account through a separate Facebook login asking for `ads_management` and `ads_read`. Every ads call uses that token. Never use the platform's system user token to create campaigns or spend budget.
- **Keep the two logins apart.** The messaging connect (your app, your system user) and the ads connect (the merchant's grant) are different flows with different tokens. Mixing them is how permission errors and wrong-account spend happen.
- **Click-to-WhatsApp (CTWA) campaigns.** Objective and destination must point at the merchant's WhatsApp number. The first inbound message of a chat from the ad carries a `referral` object: `source_url`, `source_id` (the ad id), `source_type` (`ad`), `headline`, `body`, `media_type`, image or video URL, `ctwa_clid`, and the ad's welcome message. Save `ctwa_clid` and `source_id` on the conversation; CAPI and attribution need them. `ctwa_clid` is **missing for ads shown in WhatsApp Status**, so don't treat its absence as "not from an ad".
- **Insights.** `GET /{object-id}/insights` on an ad account, campaign, ad set or ad, with `ads_read`. Ask for `spend`, `impressions`, `reach`, `actions`. For CTWA, "results" are the action type `onsite_conversion.messaging_conversation_started_7d` (also useful: `onsite_conversion.messaging_first_reply`). Read it from `actions`; Meta removed it from the `unique_actions` breakdowns in 2024. Derive cost per result yourself and label it.
- **Access tiers and rate limits.** Marketing API access is **Limited** or **Full** (formerly Standard and Advanced). Full needs 500+ Marketing API calls in 15 days with an error rate under 15%. Limits are per ad account and scale with active ads; reads cost 1 point and writes 3. Watch `X-Business-Use-Case-Usage`, `X-Ad-Account-Usage` and `X-FB-Ads-Insights-Throttle`, and back off on codes 17, 613, 80000–80014. Don't edit the same object more than about once every 30 seconds.

## CAPI basics

CAPI tells Meta what happened after an ad or message so Meta credits the right ad and optimizes delivery.

- `POST https://graph.facebook.com/{version}/{pixel-or-dataset-id}/events` with `data: [...]` (**at most 1,000 events per request**) and `access_token`. Add `test_event_code` only while testing.
- Required on every event: `event_name`, `event_time` (unix seconds), `action_source`, `user_data`. Add `event_id` always.
- **`event_time` can be at most 7 days old.** One stale event makes **the whole batch** fail, so filter before sending. (Physical-store events have a longer window.)
- **Hashing.** SHA-256 after normalizing: `em` trimmed and lowercased; `ph` digits only, no leading zeros, always with country code (`(650)555-1212` → `16505551212`); `fn`, `ln`, `ct`, `st` (2-letter, lowercase), `zp` (US: first 5 digits), `country` (ISO alpha-2, lowercase), `db`, `ge`. `external_id` hashing is recommended. **Never hash** `client_ip_address`, `client_user_agent`, `fbc`, `fbp`, `lead_id`, `ctwa_clid`, `page_id`, `page_scoped_user_id`, `ig_account_id`, `ig_sid`.
- **Deduplication.** Meta deduplicates a pixel event and a server event when the pixel's `eventID` equals the server's `event_id` and the event names match, within **48 hours** of the first one. Server-only retries rely on `event_id` too.
- Check setup in Events Manager → your dataset → Test Events (it gives the `test_event_code`). Event Match Quality (0–10) is shown for web events and readable via the Dataset Quality API.
- The Test Events tab only lists events that arrive while it's open, and the Overview date range may stop before today. "Nothing in Events Manager" right after a send is often just the view.
- A single error code 2 (temporary) on a first send is retryable; don't treat it as a setup failure.

## Test datasets

Test events can't be deleted, so never test against a live pixel or dataset.

- Create a separate dataset: Events Manager → **Connect data** → **Web** → create a new dataset. Skip CRM partner wizards and close the pixel / tag setup if your server sends events itself.
- **Untick "Connect all new and existing datasets…"** when linking it. Left ticked, it changes the business's live datasets too.
- Link it to one ad account. Dataset pickers that list datasets through ad accounts won't show a dataset with no ad account.
- A test that only uses "send test event" doesn't prove the real path. Also check that an actual CRM stage change produces an event on its own.

## The three kinds of CAPI you'll end up with

| Kind | Reports | Trigger | Key fields |
|---|---|---|---|
| Campaign / purchase | Purchases attributed to a WhatsApp campaign or ad | An order (for example a Shopify webhook) matched to a campaign send | `action_source` per where it happened; hashed customer keys; order value and currency |
| Business messaging (CTWA, Click-to-Messenger, Click-to-Instagram) | A lead, order or purchase from a chat that started from an ad | First inbound message with `ctwa_clid`, or later conversions in that chat | `action_source: business_messaging`, `messaging_channel` (`whatsapp`, `messenger`, `instagram`), `user_data.ctwa_clid` whenever you have it, `user_data.whatsapp_business_account_id` or `page_id`. Supported events include `LeadSubmitted`, `QualifiedLead`, `Purchase`, `OrderCreated`, `OrderShipped`, `OrderDelivered`, `CartAbandoned`. Get or create the WABA's dataset with `/{waba-id}/dataset`; a Page can link only one dataset |
| Lead quality (Conversion Leads / CAPI for CRM) | Every stage each Lead Ads lead reaches, including the raw lead | Lead status change in the CRM | `action_source: system_generated`, `user_data.lead_id` (the 15–17 digit leadgen id **as a number**; an invalid one gets the event rejected), `custom_data.lead_event_source` (your CRM's name), `custom_data.event_source: crm`, `event_name` = your stage name. Upload at least daily (real time is best). Meta recommends at least 200 leads a month for the optimization to work |

Plan from the start to have one module own all of them. Three separate implementations drift: different hashing, different retry rules, and double reporting.

## Sending reliably

- **Outbox.** Write the CAPI event to an outbox table in the same transaction as the business change (status update, order). A sweep sends it. This survives crashes and deploys.
- **Lock before sending.** Overlapping sweeps will send the same rows, several times each if nothing stops them. Claim rows with `SELECT ... FOR UPDATE SKIP LOCKED` or a claim column, not by reading then updating.
- **Cursor on (time, id).** A cursor on timestamp alone skips rows that share a timestamp at batch edges; those conversions are lost.
- **Timeouts and limits.** Every fetch to Meta has a timeout. Background work is bounded. Retries stop after a fixed count and mark the row dead.
- **Token failures pause sending.** On error 190 or a permission error, mark the connection disconnected and stop; don't burn retries. Tell the merchant to reconnect.
- **Backfill carefully.** Events older than 7 days are rejected, and one stale event fails its whole batch. Cap backfills at a safe margin under 7 days and don't replay history on every deploy.
- **Store when the status changed.** A backfill can only send the right `event_time` if you kept a `status_changed_at`. Without it you send "now", and Meta credits the wrong day.
- **Changing the stage mapping must not replay history.** When a merchant remaps which CRM stage counts as "qualified", send only changes from then on.
- **Stress-test the sender before launch.** Run several sweeps at once against a fake Meta endpoint, move a few hundred leads in one bulk action, and count events per `event_id`. Both the duplicate-send and the batch-edge bugs above only showed up this way.
- **Test event codes apply only to test sends.** Never leave one set in production config; those events don't count.

## Website pixel

If a form submits and navigates to a thank-you page, do a full page load rather than a client-side route change, so URL-based custom conversions keep firing. Send the same `event_id` from the pixel and the server event to deduplicate.

## Official references

- [Conversions API: using the API](https://developers.facebook.com/documentation/ads-commerce/conversions-api/using-the-api): endpoint, batch size, `test_event_code`, `event_time`.
- [Server event parameters](https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/server-event): required fields, `action_source` values, `event_id`.
- [Customer information parameters](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/customer-information-parameters): hashing and normalization per field.
- [Deduplicate pixel and server events](https://developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events): dedup keys and the 48-hour window.
- [Conversion Leads: implementing the CRM integration](https://developers.facebook.com/documentation/ads-commerce/conversions-api/conversion-leads-integration/crm-integration/3-implementing-the-crm-integration) and the [overview](https://developers.facebook.com/docs/marketing-api/conversions-api/conversion-leads-integration).
- [Conversions API for Business Messaging](https://developers.facebook.com/documentation/ads-commerce/conversions-api/business-messaging): `business_messaging`, datasets on a WABA, `ctwa_clid`.
- [WhatsApp message webhook reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/text/): the `referral` object.
- [Dataset Quality API](https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api): Event Match Quality.
- [Marketing API Insights](https://developers.facebook.com/docs/marketing-api/insights) and [action types](https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- [Marketing API rate limiting](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/rate-limiting): Limited and Full access, quotas, headers.

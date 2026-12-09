# WhatsApp: sending and receiving

Checked against Meta's docs in December 2026. Every docs page under `developers.facebook.com/documentation/business-messaging/whatsapp/` has a `.md` copy; links are at the end.

## Sending

- `POST /{phone-number-id}/messages` with `messaging_product: "whatsapp"`, `recipient_type` (`individual` or `group`), `to`, `type` and the type's object.
- The response gives `contacts[].wa_id` and `messages[].id` (the `wamid`). **It does not mean delivered.** Delivery comes later as a status webhook.
- Statuses: `sent`, `delivered`, `read`, `failed`, and `played` for voice messages. If a message is delivered and read at the same moment, there's no separate `delivered` webhook.
- A `failed` status carries `errors[]` with `code`, `title`, `message`, `error_data.details`, `href`. That code is the real one; store and surface it. Status webhooks also carry a `pricing` object (`billable`, `category`, `type`, `subtype`) you can reconcile billing against.

## Inbound webhooks

Meta sends inbound messages, button taps, interactive replies and statuses to your webhook.

- **Verification.** Answer `GET` with `hub.mode=subscribe` by checking `hub.verify_token` and returning `hub.challenge` with 200.
- **Signature.** `X-Hub-Signature-256: sha256=<hex>` is HMAC-SHA256 of the payload with your app secret. Compute it over the exact raw bytes (capture them before JSON middleware) and compare in constant time.
- **Acknowledge last.** Persist or enqueue the event, then return 200. Any other status counts as a failure. A common bug: the handler returns 200 and the queue publish fails afterwards; the message is lost and Meta never retries.
- **Retries.** Meta retries failed deliveries immediately, then with decreasing frequency for up to **7 days**, then drops them. Retries cause duplicates: dedupe on the message id (`wamid`) or status id + status.
- **Batching isn't guaranteed.** One POST may carry several entries or one; handle each.
- **Capacity.** Meta's guidance is to handle 3× your outgoing plus 1× incoming message traffic, with median latency under 250 ms. Payloads can be up to 3 MB.
- **Per-number callback URLs.** `POST /{phone-number-id}` with `webhook_configuration: { override_callback_uri, verify_token }` (or on the WABA via `subscribed_apps`). Precedence: phone number, then WABA, then app default. Template and account-level webhooks don't support overrides. `GET /{phone-number-id}?fields=webhook_configuration` shows what applies.

## Who receives inbound messages: routing and shared numbers

A number can be used by more than one partner app. Meta has two documented models, and they behave differently:

- **Conversation Routing.** One responder is **primary** for each entry point and receives inbound messages. The thread **owner** is the only one that should send; **standby** partners get a copy through the `standby` webhook and must not reply. Thread control moves with `pass`, `take` and `release`, reported via `messaging_handovers`. Click-to-WhatsApp ad clicks and template replies can re-route by entry point. It isn't switched on by API; it applies when the account has more than one responder and a routing configuration.
- **Multi-Solution Conversations (MSC).** Several partners (up to 5) on the same number, and **all of them receive inbound webhooks**. Closed beta, being replaced by Meta's new account model.

The tell for a routing problem: **your sends work, but replies and button taps never reach your webhook.** Sending doesn't depend on routing, receiving does. If status webhooks for your own sends arrive while replies to the same chats don't, it's almost certainly routing (in field experience statuses keep flowing to the sender; Meta doesn't document this either way).

Before blaming routing, rule out your side in one pass: signatures checked on raw bytes; the inbound filter keeps `button` and `interactive` types, not only `text`; non-2xx responses logged with the body; `GET /{waba-id}/subscribed_apps` lists your app; `webhook_configuration` points where you expect. If all of that is clean, it's routing.

A typical case: a business sends an order-confirmation template with "Confirm" and "Cancel" buttons, and the taps never arrive, because another provider on the same number is primary for every entry point. The fix is in the business's own settings, not in code:

1. A business admin opens the number's conversation routing and makes your app primary. Meta may require two-factor authentication on the admin's account first, even with full access.
   - The same number can show up under two messaging accounts, one per partner. That's expected.
   - You don't need to remove the other partner; changing the primary is enough. Whether to drop it is the business's call.
2. New conversations route to you at once. Existing threads can stay with the old owner until they go idle. Tell the business to expect a short overlap.
3. If calls are routed too, they move as well. Tell the business.

Once taps arrive, check what they trigger. A second bug often hides behind the first: a button's automation refers to a CRM tag or stage by **name** while the action only looks records up by id and never creates a missing one, so every tap fails with "not found". Tap the real button on a real phone and follow it into the CRM.

When offboarding a connection, check whether another active connection uses the same WABA before calling `DELETE /{waba-id}/subscribed_apps`. Otherwise removing one connection silently breaks the other.

## Display names

- Every number has a display name that Meta reviews. `GET /{phone-number-id}?fields=verified_name,name_status,new_name_status`. Per Meta, `verified_name` **doesn't** indicate approval; `name_status` does: `APPROVED`, `AVAILABLE_WITHOUT_REVIEW`, `PENDING_REVIEW`, `DECLINED`, `EXPIRED`, `NONE`. `EXPIRED` and `NONE` can't be used to register. `new_name_status` only has data while a name change is pending.
- **Error 131037** is documented for Meta's **555 test business numbers** without an approved display name. If you see it, the business is on a Meta-provided test number: get the name approved, or better, move to its own number.
- Names are also re-verified automatically when a number reaches a higher messaging limit.
- After a name change is approved, **re-register the number within 14 days** (`POST /{phone-number-id}/register`); re-registering before approval does nothing. A name can be changed at most 10 times in 30 days.
- Decisions arrive on the `phone_number_name_update` webhook (`APPROVED` / `REJECTED`).
- In WhatsApp Manager the name shown is not necessarily approved; look at the status under it. If the business portfolio's setup is unfinished, Manager may refuse to save the name with **no error**; finishing the setup flow (for example Message campaigns → Get started) has unlocked it in practice.
- Business verification is one of the ways to reach the 2,000 tier; practitioners also find names get approved more readily after it. Meta doesn't document a direct link.

Write this up for the business with [client-guides.md](client-guides.md). The fix is in their account.

## Templates

- **The 24-hour customer service window.** It opens when the user messages or calls you and resets on each new message or call. Outside it, only approved templates go out; otherwise 131047.
- Payload components must match the approved template exactly: name, language code, number and type of parameters per component. Mismatches give 132000 (count), 132012 (format) or 132001 (name or language doesn't exist / not approved).
- **Categories.** Marketing, utility, authentication. Meta re-checks approved templates on a recurring basis:
  - Utility → marketing: 1 day's notice by `template_category_update` (with `correct_category`), status stays approved. After a misuse warning there is no notice; the change is instant.
  - You can request a review up to **60 days** after creation, or after the category was updated.
  - Repeated misuse escalates: warning, utility rate limiting (error **131064**), forced marketing category for 7 or 30 days, then portfolio-wide restrictions for 30 days.
- **Quality and pausing.** Template quality is `GREEN`, `YELLOW`, `RED` or `UNKNOWN` (new). A `RED` template is paused **3 hours** the first time, **6 hours** the second, and **disabled** the third (132015 while paused, 132016 when disabled). Paused sends are rejected but not charged. `POST /{template-id}/unpause` unpauses early.
- **Webhooks to subscribe:** `message_template_status_update` (APPROVED, REJECTED, PAUSED, DISABLED, FLAGGED, IN_APPEAL, ...), `template_category_update`, `message_template_quality_update`. Archived templates are deleted after 28 days unless unarchived.
- **Per-user marketing limits.** Meta limits marketing templates per user based on their engagement; failures return **131049** (from March 2027, **131066** for quality or max-price cases). Wait at least 24 hours before retrying; retrying sooner can block that user for up to 24 hours. Marketing messages inside an open service window don't count. Meta currently doesn't deliver marketing templates to **US** phone numbers.

## Limits

- **Messaging limits are per business portfolio** (since 7 October 2025): all numbers in the portfolio share one limit on how many unique users can be messaged outside a service window in a moving 24 hours. Tiers: 250 → 2,000 → 10,000 → 100,000 → unlimited.
  - Reach 2,000 by verifying the business or by sending 2,000 delivered high-quality messages in 30 days.
  - It scales up one tier within about 6 hours once you use half your limit in 7 days with good quality. Quality drops no longer lower the limit.
  - Read it with `whatsapp_business_manager_messaging_limit`; changes arrive on `business_capability_update` (`max_daily_conversations_per_business`). `messaging_limit_tier` and the per-phone fields are deprecated.
- **Throughput:** 80 messages per second per number by default, auto-upgraded to 1,000 when the portfolio is unlimited, the number reaches 100K unique users a day and quality is yellow or better (during the upgrade sends return 131057). Coexistence numbers are fixed at 20. Over the limit: **130429**.
- **Pair rate limit:** 1 message every 6 seconds to the same user (about 10 a minute), with short bursts of up to 45 borrowed from future quota. Over it: **131056**. Back off exponentially (Meta suggests 4^n seconds).
- **Management API calls:** 200 requests an hour per app per WABA, 5,000 once the WABA has a registered number (throttled: 80008). WABA-level send limit: 80007.
- Record each send's `wamid` against the campaign so statuses, replies and later conversions (CAPI) can be attributed.

## Pricing (changes often; check the pricing page)

- **Per-message pricing** since 1 July 2025: charged per **delivered** message from the business, by category and the recipient's country code. Conversation-based pricing is deprecated.
- **From 1 October 2026** service messages and utility messages inside the service window are charged again, with **1,000 free service messages per number per month** (no rollover). Status webhooks mark these with `pricing.type` `regular` or `subtype: free_tier`. Without a payment method, service messages stop once the free tier is used.
- **Free entry point (Click-to-WhatsApp ads, Facebook Page CTA):** for users on Android and iOS, your first reply opens a free window that can stay open up to **7 days**, during which all categories are free. (The "72 hours" you'll see in older material is from the deprecated conversation pricing.)
- A fifth category, **Meta Business Agent**, is charged per token since August 2026, even inside a free entry point window.

## Tokens

One platform token shared by every customer is one revocation away from a full outage. Prefer per-business tokens from the code exchange, stored encrypted, with the system user as a fallback you can reason about.

## Official references

All under `https://developers.facebook.com/documentation/business-messaging/whatsapp/`:

- [messages/send-messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages): send endpoint, response, customer service window.
- [webhooks/overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview) and [create-webhook-endpoint](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint): verification, signatures, 7-day retries, duplicates.
- [webhooks/override](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/override): per-WABA and per-number callback URLs.
- [webhooks/reference/messages/status](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status.md): status values, errors and pricing objects.
- [conversation-routing/overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/overview.md): primary, owner, standby, thread control.
- [solution-providers/multi-solution-conversations](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/multi-solution-conversations.md) and [multi-partner-solutions](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/multi-partner-solutions.md).
- [display-names](https://developers.facebook.com/documentation/business-messaging/whatsapp/display-names): review, 14-day re-register, change limits.
- [templates/template-categorization](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization.md), [template-pausing](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-pausing.md), [template-quality](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-quality.md).
- [templates/marketing-templates/per-user-limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/per-user-limits.md).
- [messaging-limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits.md), [throughput](https://developers.facebook.com/documentation/business-messaging/whatsapp/throughput.md), [about-the-platform#rate-limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/about-the-platform.md).
- [pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing.md) and [pricing/non-template-messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages.md).

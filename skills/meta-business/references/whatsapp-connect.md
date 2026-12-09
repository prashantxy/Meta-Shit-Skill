# WhatsApp: connecting a number

Facts here were checked against Meta's docs in December 2026. Meta moved the WhatsApp docs to `developers.facebook.com/documentation/business-messaging/whatsapp/`; every page there also has a `.md` version, and the whole tree is indexed at [llms.txt](https://developers.facebook.com/documentation/business-messaging/whatsapp/llms.txt). When in doubt, fetch the `.md` page.

## The flow (Embedded Signup)

1. **Popup.** The business clicks Connect. The frontend calls `FB.login(callback, { config_id, response_type: 'code', override_default_response_type: true, extras: { setup: {}, version: 'v5' } })`, where `config_id` is a Facebook Login for Business configuration of **the same app** the backend uses.
   - **Versions.** v5 is current (since October 2026). v2 and v3 were deprecated on 15 October 2026 and sessions asking for them run as v4. On v5, `sessionInfoVersion` is not an input; on v4 the version comes from the products chosen in the Login for Business configuration. Code that still sends `sessionInfoVersion: '3'` is from an older pattern.
2. **Session events.** While the popup is open, Meta posts `message` events from a `facebook.com` origin (check `event.origin` ends with `facebook.com`). `type` is `WA_EMBEDDED_SIGNUP`; `event` is one of:
   - `FINISH`: `data` has `phone_number_id`, `waba_id`, `business_id`, and conditionally `dataset_ids`, `page_ids`, `ad_account_ids`, `catalog_ids`, `instagram_account_ids`.
   - `FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING`: the same, for a coexistence number.
   - `CANCEL`: `data.current_step` says where the business gave up (for example `PHONE_NUMBER_SETUP`). Log it; it's your funnel.
   - `ERROR`: `error_message`, `error_code`, `session_id`, `timestamp`. Log all of it.
3. **Code.** The `FB.login` callback returns a `code` that lives **5 minutes**. Send it to your backend at once.
4. **Exchange, server to server.** `GET https://graph.facebook.com/{version}/oauth/access_token?client_id=<APP_ID>&client_secret=<APP_SECRET>&code=<CODE>`. It returns a business token (with `expires_in` if it expires). Exchanging against a different app than the one that opened the popup fails.
5. **Subscribe.** `POST /{waba-id}/subscribed_apps` with the business token, expecting `{"success": true}`. Without this you receive no webhooks. If it fails, fail the connect; a connect that "succeeds" without the subscription is worse than one that fails.
6. **Assign your system user** if you use one: `POST /{waba-id}/assigned_users` with `user=<SYSTEM_USER_ID>` and `tasks=['MANAGE']` (or narrower: `DEVELOP`, `MANAGE_TEMPLATES`, `MANAGE_PHONE`, `VIEW_INSIGHTS`, ...), using an admin system user token. Skipping this because the system user id isn't configured in some environment is a silent failure.
7. **Register** a new (non-coexistence) number: `POST /{phone-number-id}/register` with `{"messaging_product": "whatsapp", "pin": "<6 digits>"}`. The PIN becomes the number's two-step verification PIN; store it securely. Solution Partners also share their credit line at this point.
8. **Save** the WABA id, phone number id, display phone number and the token (encrypted).

## Coexistence (numbers that stay on the WhatsApp Business app)

- On v5 coexistence onboarding is **on by default**; opt out with `features: [{ name: 'whatsapp_business_app_onboarding', enabled: false }]`. Older code passes `featureType: 'whatsapp_business_app_onboarding'`.
- The finish event is `FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING`. The number is already registered, so skip `/register`.
- Subscribe the extra webhook fields: `smb_message_echoes` (messages the business sends from the app or a linked device), `smb_app_state_sync` (contacts), `history`, `account_update`.
- Sync with `POST /{phone-number-id}/smb_app_data`, `sync_type: 'smb_app_state_sync'` for contacts and `sync_type: 'history'` for messages. Each runs **once**, and both must happen **within 24 hours** of onboarding. History covers up to 180 days; media ids only for the last 14 days. If the business declined history sharing you get error 2593109.
- Throughput is fixed at **20 messages per second** for coexistence numbers.
- Confirm with `GET /{phone-number-id}?fields=is_on_biz_app,platform_type` (`true`, `CLOUD_API`).

## Checks at connect time

- The WABA's owning business matches the business that signed in. Otherwise a business can connect someone else's WABA, or two of your customers can end up sharing one.
- `GET /{waba-id}/subscribed_apps` lists your app after step 5.
- `GET /{phone-number-id}?fields=verified_name,name_status,code_verification_status,quality_rating,display_phone_number,platform_type,status` returns sane values. `verified_name` is only the requested name; `name_status` tells approval (see [whatsapp-messaging.md](whatsapp-messaging.md)).
- Read the messaging limit with the `whatsapp_business_manager_messaging_limit` field; `messaging_limit_tier` is deprecated.
- Log every stage with one connect attempt id: popup opened, session event, code received, exchanged, subscribed, assigned, registered, saved. You will need this the first time someone says "it just spins".

## The popup

The popup is the most fragile part, and its failures look like Meta bugs.

- **Wrong app or config id.** The login config id must belong to the app id the SDK was initialised with, and that app must be the one the backend exchanges against. Audit `.env` examples too: a staging example pointing at production ids gets copied into real config.
- **`forced_account_switch` or landing on the Facebook home page.** Seen when the browser is logged into a different Facebook profile than the one with access to the business, and when the popup loses its connection to the opener. Check, in order: a clean browser profile logged into the right account; that `FB.login` runs directly inside the click handler (not after an `await`); the page's `Cross-Origin-Opener-Policy` (use `same-origin-allow-popups`, not `same-origin`); third-party cookie blocking. These are field observations, not documented causes. Upgrading the Graph API version rarely changes this behaviour; rule it out quickly.
- **Timeouts.** People take minutes in the popup: picking a business, creating a WABA, verifying a number by SMS. A 2-minute frontend timeout kills real connects. Use a long timeout, or none, and rely on the session events and the popup closing.
- **Looks like an iframe.** Support reports often say "the embedded window"; it is the popup. Ask for a screen recording.

## Measure it

Track connect started, succeeded, failed with reason (`CANCEL` step, `ERROR` code), and timed out, per environment. Without this, a connect flow can fail for most businesses for weeks before anyone notices, because nothing counts successes. Alert on success rate.

## Official references

- [Embedded Signup implementation](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/implementation/): `FB.login`, session events, the 5-minute code.
- [Embedded Signup versions](https://developers.facebook.com/docs/whatsapp/embedded-signup/versions) and [v4 setup](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-4).
- [Onboarding customers as a Solution Partner](https://developers.facebook.com/docs/whatsapp/embedded-signup/onboarding-customers-as-a-solution-partner): exchange, subscribe, credit line, register.
- [Onboarding WhatsApp Business app users (coexistence)](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users).
- [`smb_message_echoes` webhook](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/smb_message_echoes.md).
- [Phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers) and [managing phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/manage-phone-numbers.md): fields and `name_status`.
- [Managing system users](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/manage-system-users.md): `assigned_users` tasks.
- [WhatsApp Tech Provider onboarding](https://developers.facebook.com/docs/whatsapp/solution-providers/get-started-for-tech-providers): app, Business Verification, App Review, then Embedded Signup.
- [WhatsApp docs index for LLMs](https://developers.facebook.com/documentation/business-messaging/whatsapp/llms.txt).

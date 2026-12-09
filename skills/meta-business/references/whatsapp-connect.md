# WhatsApp: connecting a number

## The flow

1. The merchant clicks Connect. The frontend opens Embedded Signup with the Facebook JS SDK: `FB.login` with your Facebook Login for Business `config_id`, `response_type: 'code'`, `override_default_response_type: true`, and `extras` carrying the setup options (`sessionInfoVersion` and, for coexistence, `featureType`).
2. While the popup is open, Meta posts `message` events to your page from a `facebook.com` origin. The `WA_EMBEDDED_SIGNUP` event carries the `waba_id` and `phone_number_id` on finish, or the step where the merchant cancelled.
3. The popup returns a short-lived `code`. Send it to your backend at once.
4. The backend exchanges the code for a business token against **the same app** that opened the popup (`GET /oauth/access_token` with `client_id`, `client_secret`, `code`).
5. The backend subscribes your app to the WABA: `POST /{waba-id}/subscribed_apps`. Without this you receive nothing. If it fails, fail the connect; a connect that "succeeds" without the subscription is worse than one that fails.
6. If you use a system user, assign it to the WABA so your platform token can act on it. Skipping this because the system user id isn't configured is a silent failure; check the setting exists in every environment.
7. For a new number (not coexistence), register it: `POST /{phone-number-id}/register` with a two-step verification PIN.
8. Save the connection: WABA id, phone number id, display phone number, and the token (encrypted).

## Coexistence

`featureType: 'whatsapp_business_app_onboarding'` connects a number that keeps working in the WhatsApp Business app on the merchant's phone. Messages from the app are echoed to you; history can be shared. Know which mode your flow uses, because the steps after the popup differ (coexistence numbers are already registered).

## Checks at connect time

- The WABA's owning business matches the business that signed in. Otherwise a merchant can connect someone else's WABA, or two tenants can end up sharing one.
- `GET /{waba-id}/subscribed_apps` lists your app after step 5.
- `GET /{phone-number-id}?fields=verified_name,name_status,code_verification_status,quality_rating,display_phone_number` returns sane values. Warn the merchant now if `name_status` isn't approved; every send will fail until it is.
- Log every stage with one connect attempt id: popup opened, signup event received, code received, exchanged, subscribed, saved. You will need this the first time a merchant says "it just spins".

## The popup

The popup is the most fragile part, and its failures look like Meta bugs.

- **Wrong app or config id.** The login config id must belong to the app id the SDK was initialised with, and that app must be the one the backend exchanges against. Audit `.env` examples too: a staging example pointing at production ids gets copied into real config.
- **`forced_account_switch` or landing on the Facebook home page.** Seen when the browser is logged into a different Facebook profile than the one with access to the business, and when the popup loses its connection to the opener. Check, in order: a clean browser profile logged into the right account; that `FB.login` runs directly inside the click handler (not after an `await`); the page's `Cross-Origin-Opener-Policy` (use `same-origin-allow-popups`, not `same-origin`); third-party cookie blocking. Upgrading the Graph API version did not change this behaviour; rule it out quickly.
- **Timeouts.** Merchants take minutes in the popup: picking a business, creating a WABA, verifying a number by SMS. A 2-minute frontend timeout kills real connects. Use a long timeout, or none, and rely on the popup's close and message events.
- **Looks like an iframe.** Support reports often say "the embedded window"; it is the popup. Ask for a screen recording.

## Measure it

Track connect started, succeeded, failed with reason and timed out, per environment. In one production audit only 4 of 50 WhatsApp connects over two weeks succeeded, and nobody knew, because nothing counted them. Alert on success rate.

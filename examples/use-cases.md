# Use cases

Real-world Meta problems with no code to review: what someone asks, and what a good answer from the skill looks like. The code examples are in the folders next to this file. Every use case here also exists as an automated eval in [`evals/`](../evals).

## 1. Every WhatsApp send fails with 131037

> **Ask:** "We just connected a client's WhatsApp number. Every message fails with error 131037. What do we do?"

A good answer:
- Says 131037 means the number has no approved display name, and that Meta documents it for its **555 test numbers**.
- Reads `GET /{phone-number-id}?fields=verified_name,name_status,new_name_status` and explains `verified_name` is not approval; `name_status` is.
- Covers the fixes on the client's side: get the name approved (finish portfolio setup if WhatsApp Manager won't save it), or better, move to the client's own number; re-register within 14 days of approval.
- Offers to write the client the steps in plain words.

## 2. Sends work, replies never arrive

> **Ask:** "Our order-confirmation template goes out fine, but when customers tap Confirm or reply, our webhook gets nothing. Read receipts do come in."

A good answer:
- Recognizes the routing pattern: another partner app on the same number is primary in Conversation Routing (or you're on standby).
- Still rules out the code side in one pass: the handler keeps `button` / `interactive` types, `subscribed_apps` lists the app, `webhook_configuration` points to you, no non-2xx responses.
- Tells the business how to make your app primary (admin, two-factor authentication), and that open threads may stay with the old partner until idle.

## 3. Works for our team, fails for every client

> **Ask:** "Our Instagram DM integration works on our own test accounts. For clients, calls fail with error 10 or 200, and webhooks never arrive."

A good answer:
- Calls it an access problem, not a bug: permission only at Standard Access, app not Live, Business Verification missing.
- Gives the test: repeat the call as an account with no role on the app.
- Checks which of the three Instagram setups the tokens come from (Unified, Instagram Login, Page-linked).
- Points to App Review for Advanced Access, with what Meta requires (one recording per permission, an API call in the last 30 days).

## 4. App Review rejected: "Screencast not aligned with use case details"

> **Ask:** "Meta rejected `instagram_business_manage_messages` twice with 'screencast not aligned with use case details'. What are we doing wrong?"

A good answer:
- Explains the use case is allowed; the video doesn't prove it end to end.
- Lists the recording fixes: start logged out, show the login and consent screen, show the feature and the visible result, one recording per permission, 1080p, English UI, captions.
- Checks the reviewer can log in (no 2FA, IP or geo blocks), test assets are connected, and the written use case matches the video step for step.
- Advises fixing everything in one resubmission, since each cycle costs weeks.

## 5. Lead Ads leads stopped arriving

> **Ask:** "Our Lead Ads integration worked for months. Yesterday the client cleaned up their Business settings and now no new leads come in. No errors on our side."

A good answer:
- Goes first to Leads access: once a business customizes it, no CRM gets leads until assigned.
- Then the Page subscription (`GET /{page-id}/subscribed_apps` includes `leadgen`), the token holder's advertise role and leads access, and token validity (`debug_token`).
- Recommends a reconcile with `GET /{form-id}/leads` to recover the missed leads (within 90 days).

## 6. Our WhatsApp bill went up in October

> **Ask:** "Our WhatsApp costs jumped in October 2026 even though volume didn't change. Why?"

A good answer:
- Explains that from 1 October 2026 service messages and utility messages inside the 24-hour window are charged again, after 1,000 free service messages per number per month.
- Shows how to confirm it from the `pricing` object on status webhooks (`regular` vs `free_tier`).
- Mentions free entry point windows from Click-to-WhatsApp ads (up to 7 days) as a lever, and says to check the current pricing page.

## 7. Conversions counted twice

> **Ask:** "Events Manager shows twice as many Purchase events as we have orders. We send from the browser pixel and from our server."

A good answer:
- Explains deduplication: the pixel's `eventID` must equal the server's `event_id` with the same event name, within 48 hours.
- Checks the server side for retries and overlapping senders without a stable `event_id`.
- Mentions verifying with Test Events.

## 8. Messenger send fails with error 100 after months of working

> **Ask:** "Our order-update messages on Messenger started failing with error 100. We send them with the POST_PURCHASE_UPDATE tag."

A good answer:
- Says Meta retired `POST_PURCHASE_UPDATE`, `ACCOUNT_UPDATE` and `CONFIRMED_EVENT_UPDATE` on 27 April 2026; only Human Agent remains as a tag.
- Points to Utility Messages or One-Time Notifications for this use, or replying inside the 24-hour window.

## 9. Lead Ads connect shows 0 forms on every Page

> **Ask:** "We're adding direct Lead Ads to our CRM. `leads_retrieval` wasn't in the Facebook Login for Business config wizard, so we left it out. Now Connect works but every Page shows 0 forms."

A good answer:
- Says a login config can only request permissions one of the app's use cases holds: add the "Capture & manage ad leads with Marketing API" use case, customize its permissions, then make a new config.
- Says reading `leadgen_forms` needs `pages_manage_ads` (Graph error #200 otherwise), so 0 forms is a missing permission, not Leads Access.
- Notes Standard Access ("Ready for testing") is enough for people with a role on the app; App Review for Advanced Access only matters for clients.
- Warns against editing existing configs or using "Get Token" on the use case's Tools page on a shared app.

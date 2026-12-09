---
name: meta-business
description: Diagnoses and fixes Meta Business Platform integration issues the way an engineer who has shipped them in production would. Covers WhatsApp Cloud API (Embedded Signup, coexistence, webhooks, conversation routing, display names, templates, campaigns), Instagram and Messenger messaging (windows, HUMAN_AGENT), Meta App Review, Business Verification, Advanced Access and Tech Provider status, Meta Lead Ads (leadgen webhooks and sheet imports), Click-to-WhatsApp ads and insights, and the Conversions API (campaign, CTWA and lead-quality CAPI). Use when a user reports that a WhatsApp number won't connect, messages or button taps don't arrive, sends fail with a Graph error code like 131037, 131047, 132000 or 190, the Facebook login popup misbehaves, leads are missing or duplicated, CAPI events are not credited or are double counted, an app works for the team but not for clients, App Review or Business Verification was rejected, or when building or reviewing any code that talks to graph.facebook.com.
license: CC-BY-4.0
metadata:
  author: Prashant Dubey
  github: https://github.com/prashantxy/Meta-Shit-Skill
---

# Meta Business

Meta is usually the biggest outside dependency of any product that sells through WhatsApp, Instagram or Messenger, and the hardest to debug, because half of the state lives in Meta's dashboards where code can't see it. This skill collects the failure patterns that keep recurring in production Meta integrations, their real causes, and the checks that find them fast.

The rule that saves the most time: **most "bugs" are settings in Meta, not code.** A send that fails, a reply that never arrives or a popup that goes nowhere is more often a routing choice, an unapproved display name, an unfinished business portfolio or a wrong app id than a line of code. Check Meta's side before rewriting yours.

## Run it

1. **Intake.** Get the facts before guessing. Ask for, or find in code and logs:
   - Which surface: WhatsApp, Instagram, Messenger, Lead Ads, Ads, CAPI.
   - Which environment, and which Meta app id that environment really uses (backend and frontend separately).
   - The exact Graph error: `code`, `error_subcode`, `message`, `fbtrace_id`. "It fails" is not a symptom.
   - The ids involved: WABA id, phone number id, Page id, ad account id, dataset (pixel) id, form id.
   - When it last worked, and what changed since (a deploy, a Graph version bump, a new partner, a new number).
2. **Triage.** Match the symptom in [references/triage.md](references/triage.md). It maps each common symptom to its likely causes in the order to check them. Error codes are in [references/error-codes.md](references/error-codes.md).
   - Meta changes limits, prices, versions and codes several times a year. When a fact decides the fix (a limit, a deadline, a field name), fetch the official page from [references/meta-docs.md](references/meta-docs.md) and check it. Append `.md` to any `developers.facebook.com/documentation/...` URL to get readable markdown.
3. **Verify on Meta's side.** Read the live state with Graph API calls before touching code. The calls for each surface are in the reference for that surface. Never print or paste a token, app secret or system user token in output; show the first 6 characters at most, and compare secrets by hash.
4. **Find the cause.** Say what is wrong in one sentence, with the evidence (the API response, the log line, the setting). If it is a Meta-side setting the merchant must change, say so plainly and write them the steps; don't patch around it in code.
5. **Fix.** Make the smallest change that removes the cause. Add the check that would have caught it (a log line, a metric, a validation at connect time).
6. **Prove it.** Show the request and response that now succeed, or the webhook that now arrives. For routing and display-name changes, note that Meta applies some changes only to new conversations.

## References

Read the one for the surface you are working on before you change anything.

- [references/triage.md](references/triage.md): symptom to cause, checked in order. Start here.
- [references/whatsapp-connect.md](references/whatsapp-connect.md): Embedded Signup, coexistence, the login popup, token exchange, WABA subscription, system users.
- [references/whatsapp-messaging.md](references/whatsapp-messaging.md): inbound webhooks, conversation routing between partners, display names, templates, campaigns, rate limits.
- [references/instagram-messenger.md](references/instagram-messenger.md): Page and Instagram tokens, messaging windows, HUMAN_AGENT, development mode, comments.
- [references/lead-ads.md](references/lead-ads.md): leadgen webhooks, Page tokens, Leads Access, retries, Google Sheet imports, deduplication.
- [references/ads-and-capi.md](references/ads-and-capi.md): Click-to-WhatsApp ads, insights, and the three kinds of Conversions API events.
- [references/app-review-and-verification.md](references/app-review-and-verification.md): the approval gates (Business Verification, App Review, Advanced Access, Tech Provider), screencasts, reading rejections.
- [references/config-and-security.md](references/config-and-security.md): apps per environment, config drift, secrets, Graph versions, App Review, monitoring.
- [references/error-codes.md](references/error-codes.md): Graph and WhatsApp error codes, what they mean in practice, and what to do.
- [references/client-guides.md](references/client-guides.md): how to write the steps a merchant must do in their own Business Manager.
- [references/meta-docs.md](references/meta-docs.md): index of Meta's official docs by topic, and how to read them as an agent.

## Principles

- **One Meta app per environment, and every layer agrees on it.** A staging frontend that opens the production app's login, with a staging backend exchanging the code against the staging app, fails in ways that look like a Meta outage. Check app id and login config id in every layer first.
- **Acknowledge webhooks only after the event is safe.** Persist the raw event (or publish it to your queue) *before* returning 200. If you return 200 and then lose it, Meta will never retry and the message is gone without a trace.
- **Verify the signature on the raw body.** `X-Hub-Signature-256` is an HMAC-SHA256 of the exact bytes Meta sent, keyed by the app secret. Parsing JSON first and re-serializing breaks it.
- **Our token for our assets, the merchant's token for their money.** Channel messaging can run on your system user. Ads must run on the merchant's own `ads_management` grant; never spend an ad budget with your platform's token.
- **Treat subscriptions as lists.** Meta doesn't document whether `POST /{page-id}/subscribed_apps` replaces or merges `subscribed_fields`. Read the current fields, send the full union, then read again to confirm.
- **Every CAPI event has an `event_id`.** Deduplication is the only thing between a retry and a doubled conversion count. Hash match keys (email, phone) with SHA-256 after normalizing them.
- **Pin one Graph API version in one setting.** Two services on two versions drift apart quietly, and when a pinned version expires Meta silently serves the next oldest one. Upgrading the version is rarely the fix for a login or popup problem; rule it out fast and move on.
- **Works for us, fails for clients means a gate, not a bug.** Repeat the call as a client account with no role on the app. If it fails only there, look at Advanced Access, Business Verification and app mode before code.
- **Measure connects.** A connect flow can fail for 90% of merchants for weeks if nobody counts successes. Track started, succeeded, failed with reason, and timed out.

## Do not

- Do not tell the user a send works because the API returned 200. For WhatsApp, a 200 means accepted; delivery comes later as a status webhook, and failures arrive there too.
- Do not assume a display name shown in WhatsApp Manager is approved. Read `name_status`.
- Do not assume your webhook receives replies because your sends work. Routing decides who receives inbound messages.
- Do not retry a send that failed with a policy or quality error (131049, 131048, 131064, 368). Retrying makes it worse.
- Do not trust numbers from memory or old blog posts for limits, pricing windows or versions. Check the date on the official page.
- Do not log full tokens, app secrets, or unhashed customer phone numbers and emails.
- Do not "fix" a Meta-side setting by working around it in code. Write the merchant the steps.

## Checklist

When building or reviewing a Meta integration, every box should be true:

- [ ] Frontend app id, login config id and backend app id match per environment
- [ ] Webhook verifies `X-Hub-Signature-256` on the raw body and answers the `hub.challenge` GET
- [ ] Webhook persists or enqueues before returning 200, and returns 5xx when it couldn't
- [ ] Connect flow checks that the WABA or Page belongs to the business connecting it
- [ ] Connect flow subscribes the app to the WABA (`subscribed_apps`) and fails loudly if that fails
- [ ] System user is assigned to the WABA, with the id set in every environment
- [ ] Tokens are stored encrypted; secrets live in a secret manager, not in a values file
- [ ] Require App Secret is on and every server call sends `appsecret_proof`
- [ ] One Graph API version setting shared by every service
- [ ] Ads calls use the merchant's token; messaging uses the platform's
- [ ] Every CAPI event has an `event_id`, hashed match keys, and an outbox or retry with a limit
- [ ] Sweeps and retries have a schedule that actually runs in each environment
- [ ] Alerts on connect success rate, webhook errors, queue publish failures and send error rate

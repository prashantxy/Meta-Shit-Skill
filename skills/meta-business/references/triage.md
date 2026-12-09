# Triage: symptom to cause

Check causes in the order listed. The first ones are the most common and the cheapest to check. Each row points at the reference with the details.

## WhatsApp: connecting a number

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Connect succeeds for almost nobody, and nobody noticed | No success metric on the connect flow; a frontend timeout firing before the popup finishes; code exchanged against the wrong app | Count started vs. succeeded vs. timed out in analytics; compare frontend app id and login config id with the backend's app ([whatsapp-connect.md](whatsapp-connect.md)) |
| Popup lands on `facebook.com/forced_account_switch` or the Facebook home page | Browser logged into a different Facebook profile than the one that owns the business; popup opened outside a user click; `Cross-Origin-Opener-Policy: same-origin` cutting the popup off from the opener; a login config id that doesn't belong to this app | Try in a clean profile logged into the right account; check the page's COOP header; confirm the config id under the app's Facebook Login for Business configurations. The Graph version is not the cause. |
| Popup closes but the backend never gets the code | Code expired (it is short-lived; exchange it at once); `message` event listener filtering the wrong origin; frontend timeout too short | Log the `WA_EMBEDDED_SIGNUP` message event and the time from popup open to exchange |
| Connect "succeeds" but no messages ever arrive | App never subscribed to the WABA; subscription failure swallowed; routing set to another partner | `GET /{waba-id}/subscribed_apps`; check conversation routing ([whatsapp-messaging.md](whatsapp-messaging.md)) |
| A merchant connected a WABA that isn't theirs, or two tenants share one | No ownership check at connect | Compare the WABA's owning business with the business that signed in |

## WhatsApp: sending and receiving

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Every send fails with 131037 | Display name not approved; business portfolio onboarding unfinished so the name never saved; Meta-provided test number with stricter rules | `GET /{phone-number-id}?fields=verified_name,name_status` ([whatsapp-messaging.md](whatsapp-messaging.md)) |
| Sends work, but customer replies and button taps never arrive | Another partner (BSP) is primary in conversation routing; app not subscribed to the WABA; webhook returning errors so Meta gave up | If read/delivered statuses for your sends still arrive but replies don't, it's routing. Business settings → WhatsApp accounts → conversation routing; `GET /{waba-id}/subscribed_apps`; webhook logs |
| Taps arrive but the automation behind them fails | The action looks up records (tags, stages) by id while the template sends names | Tap the real button on a phone and follow it into the CRM |
| Some replies arrive, some don't | Routing changed recently and old conversations still go to the previous partner until idle; queue publish failing after a 200 | Compare by conversation start time; count queue publish errors |
| Free-form message fails with 131047 | Outside the 24-hour customer service window | Send an approved template instead |
| Template send fails with 132000 / 132001 / 132012 | Parameter count or format mismatch; template name or language wrong or not approved; parameter type mismatch | `GET /{waba-id}/message_templates?name=...`, compare components with the payload |
| Marketing sends silently drop for some users (131049) | Meta's per-user marketing limit | Don't retry; space marketing sends, prefer utility where honest |
| A utility template became marketing | Meta reclassified it | Check template category and status updates; request a review quickly if it is wrong |
| Sends throttled (130429, 131056, 80007) | Throughput limit, same-recipient pair limit, or WABA rate limit | Rate-limit per phone number id; back off with jitter |

## Lead Ads

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| No leadgen webhooks at all | Page not subscribed to `leadgen`; app not subscribed to the `page` object's `leadgen` field; app in development mode for real Pages; Leads Access blocking your app | `GET /{page-id}/subscribed_apps`; app webhook settings; Leads Access Manager in Business settings ([lead-ads.md](lead-ads.md)) |
| Webhook arrives, lead fetch fails | Page token missing `leads_retrieval`; token expired; user who connected lost Page access | `GET /debug_token`; retry the fetch with the Page token |
| Other Page features broke after connecting leads | `subscribed_fields` overwritten | Read the list, merge `leadgen`, write it back |
| Duplicate leads | Webhook retries plus a sheet import both creating leads; no unique key on the leadgen id | Unique on leadgen id; upsert |
| Leads come late | Sheet polling interval; sweep not scheduled | Check the scheduler really runs the sweep in that environment |

## Ads and CAPI

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Conversions counted twice or more | No `event_id`; overlapping sweeps sending the same outbox rows; browser pixel and server both firing without shared `event_id` | Group events by `event_id` in Events Manager; lock outbox rows before sending ([ads-and-capi.md](ads-and-capi.md)) |
| Events received but not attributed | Missing or unhashed match keys; wrong `action_source`; CTWA events without `ctwa_clid`; lead events with a string or rounded `lead_id` | Events Manager diagnostics; Test Events with a test code |
| Some stage changes never sent | Batch cursor skipping rows with equal timestamps at batch edges | Cursor on (timestamp, id), not timestamp alone |
| Ads calls fail with permission errors | Using the platform token instead of the merchant's `ads_management` grant; ad account not shared | `GET /debug_token` on the token in use |

## Instagram and Messenger

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Real DMs never arrive, test ones do | App in development mode; Page not subscribed to `messages`; permission only has Standard Access | App mode in the dashboard; `GET /{page-id}/subscribed_apps` ([instagram-messenger.md](instagram-messenger.md)) |
| `(#10) This message is sent outside of allowed window` | Reply more than 24 hours after the user's last message | Reply sooner, or use `HUMAN_AGENT` for human replies within 7 days (needs review) |
| Code 10 / 200-series on Instagram only | Mixing Instagram Login and Facebook Login flows; account not linked to the Page | Check which API flavour the token came from |

## App Review and access

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Works for your team, fails for every client | Permission has only Standard Access; Business Verification incomplete; app not live; not upgraded to Tech Provider | Repeat the call as a client with no role on the app ([app-review-and-verification.md](app-review-and-verification.md)) |
| Works for most clients, fails for one | That client's asset isn't shared with the token's user or system user; their portfolio is restricted | `GET /debug_token`; the client's Business settings |
| App Review rejected | Screencast doesn't show login → consent → visible result; reviewer couldn't log in; permission not visibly used; vague use case; privacy policy | Line up permission, use case, screencast and reviewer note; fix all gaps in one resubmit |
| Business Verification rejected | Legal name, documents, website and phone tell different stories; submitter not authorized | Compare every field against the documents |

## Anything, after a deploy or config change

| Symptom | Likely causes | How to check |
|---|---|---|
| Everything Meta-related broke in one environment | That environment is now pointing at another environment's app or secrets | Compare app ids and secret hashes per environment ([config-and-security.md](config-and-security.md)) |
| Error 190 everywhere | Token expired, revoked, or the system user lost its asset | `GET /debug_token?input_token=...` |

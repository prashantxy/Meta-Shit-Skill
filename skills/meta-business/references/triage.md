# Triage: symptom to cause

Check causes in the order listed. Facts behind each row, with links to Meta's docs, are in the reference it points to. The first ones are the most common and the cheapest to check. Each row points at the reference with the details.

## WhatsApp: connecting a number

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Connect succeeds for almost nobody, and nobody noticed | No success metric on the connect flow; a frontend timeout firing before the popup finishes; code exchanged against the wrong app | Count started vs. succeeded vs. timed out in analytics; compare frontend app id and login config id with the backend's app ([whatsapp-connect.md](whatsapp-connect.md)) |
| Popup lands on `facebook.com/forced_account_switch` or the Facebook home page | Browser logged into a different Facebook profile than the one that owns the business; popup opened outside a user click; `Cross-Origin-Opener-Policy: same-origin` cutting the popup off from the opener; a login config id that doesn't belong to this app | Try in a clean profile logged into the right account; check the page's COOP header; confirm the config id under the app's Facebook Login for Business configurations. The Graph version is not the cause. |
| Popup closes but the backend never gets the code | Code expired (5 minutes); `message` listener filtering the wrong origin; frontend timeout too short; still on deprecated Embedded Signup v2/v3 options | Log the `WA_EMBEDDED_SIGNUP` events (`FINISH` / `CANCEL` with `current_step` / `ERROR`) and the time from popup open to exchange |
| Connect "succeeds" but no messages ever arrive | App never subscribed to the WABA; subscription failure swallowed; routing set to another partner | `GET /{waba-id}/subscribed_apps`; check conversation routing ([whatsapp-messaging.md](whatsapp-messaging.md)) |
| A merchant connected a WABA that isn't theirs, or two tenants share one | No ownership check at connect | Compare the WABA's owning business with the business that signed in |

## WhatsApp: sending and receiving

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Every send fails with 131037 | The number is a Meta-provided 555 test number without an approved display name; business portfolio setup unfinished so the name never saved | `GET /{phone-number-id}?fields=verified_name,name_status,new_name_status` ([whatsapp-messaging.md](whatsapp-messaging.md)) |
| Name was approved but sends still use the old one or fail | Number not re-registered within 14 days of the approval | `POST /{phone-number-id}/register` |
| Sends work, but customer replies and button taps never arrive | Another partner is primary in Conversation Routing (you're on standby or not routed); app not subscribed to the WABA; webhook returning errors so Meta gave up | If read/delivered statuses for your sends still arrive but replies don't, it's routing. Business settings → WhatsApp accounts → conversation routing; `GET /{waba-id}/subscribed_apps`; webhook logs |
| Taps arrive but the automation behind them fails | The action looks up records (tags, stages) by id while the template sends names | Tap the real button on a phone and follow it into the CRM |
| Some replies arrive, some don't | Routing changed recently and old conversations still go to the previous partner until idle; queue publish failing after a 200 | Compare by conversation start time; count queue publish errors |
| Free-form message fails with 131047 | Outside the 24-hour customer service window | Send an approved template instead |
| Template send fails with 132000 / 132001 / 132012 | Parameter count or format mismatch; template name or language wrong or not approved; parameter type mismatch | `GET /{waba-id}/message_templates?name=...`, compare components with the payload |
| Marketing sends drop for some users (131049, later 131066) | Meta's per-user marketing limit; recipient has a US number (marketing templates aren't delivered there) | Wait 24 h before any retry; check recipient country |
| A utility template became marketing | Meta's recurring recategorization (1 day's notice, none after a misuse warning) | `template_category_update` webhook; request review within 60 days |
| Template sends fail with 132015 / 132016 | Template quality hit RED: paused 3 h, then 6 h, then disabled | `message_template_quality_update` webhook; fix content or make a new template |
| Utility sends fail with 131064 | Template categorization misuse escalated to rate limiting | Fix categories; wait out the restriction |
| Bills went up in October 2026 | Service and in-window utility messages are charged again past 1,000 free per number per month | `pricing` object on status webhooks |
| Sends throttled (130429, 131056, 80007) | Throughput (80 mps default, 20 for coexistence), pair limit (1 per 6 s to one user), or WABA rate limit | Rate-limit per phone number id; back off exponentially |
| Campaign stops partway for all numbers | Portfolio messaging limit reached (shared by all numbers in the portfolio) | `whatsapp_business_manager_messaging_limit` |
| Coexistence number has no old chats or contacts | History or contact sync not run within 24 hours of onboarding (it runs once), or the business declined history (2593109) | `POST /{phone-number-id}/smb_app_data` |

## Lead Ads

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| No leadgen webhooks at all | Leads access customized and your app not assigned (no CRM gets leads until assigned); Page not subscribed to `leadgen`; app not subscribed to the `page` object's `leadgen` field; app in development mode (only dashboard test webhooks) | `GET /{page-id}/subscribed_apps`; app webhook settings; Leads Access Manager in Business settings ([lead-ads.md](lead-ads.md)) |
| Webhook arrives, lead fetch fails | Token holder can't advertise on the Page or ad account, or lacks leads access; token missing `leads_retrieval`; token invalidated | `GET /debug_token`; check the person's Page tasks and leads access |
| Every Page shows 0 forms at connect | `leadgen_forms` returned #200 because `pages_manage_ads` wasn't granted | Check the login config's permissions and the scopes your code requests ([lead-ads.md](lead-ads.md)) |
| `leads_retrieval` missing from the login configuration wizard | The app has no Lead Ads use case; a config can only request permissions a use case holds | App Dashboard → Use cases → add "Capture & manage ad leads with Marketing API", then customize its permissions |
| Test lead arrives minutes late | The test app's webhook doesn't subscribe `leadgen`, so only the reconcile sweep picks it up | App webhook settings for the `page` object |
| Other connections (WhatsApp, Instagram, Messenger) lost permissions after Lead Ads setup | Someone used "Get Token" on a use case's Tools page, which re-grants only the ticked permissions | `GET /debug_token` on the affected tokens; reconnect |
| Old leads can't be fetched | Leads are only retrievable for 90 days | Reconcile more often than that |
| Other Page features broke after connecting leads | `subscribed_fields` overwritten | Read the list, merge `leadgen`, write it back |
| Duplicate leads | Webhook retries plus a sheet import both creating leads; no unique key on the leadgen id | Unique on leadgen id; upsert |
| Leads come late | Sheet polling interval; sweep not scheduled | Check the scheduler really runs the sweep in that environment |

## Ads and CAPI

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Conversions counted twice or more | No `event_id`; overlapping sweeps sending the same outbox rows; browser pixel and server both firing without shared `event_id` | Group events by `event_id` in Events Manager; lock outbox rows before sending ([ads-and-capi.md](ads-and-capi.md)) |
| Events received but not attributed | Missing or unhashed match keys; hashed ids that must not be hashed (`lead_id`, `ctwa_clid`, `fbc`, IP); wrong `action_source`; messaging events without `ctwa_clid`; lead events with a string or rounded `lead_id` | Events Manager diagnostics; Test Events with a test code |
| A whole CAPI batch is rejected | One event older than 7 days, or more than 1,000 events | Filter stale events; split batches |
| Some stage changes never sent | Batch cursor skipping rows with equal timestamps at batch edges | Cursor on (timestamp, id), not timestamp alone |
| Ads calls fail with permission errors | Using the platform token instead of the merchant's `ads_management` grant; ad account not shared | `GET /debug_token` on the token in use |

## Instagram and Messenger

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Real DMs never arrive, test ones do | App not Live / permission only Standard Access; Page not subscribed to `messages`; another app owns the thread (you're on standby) | App mode in the dashboard; `GET /{page-id}/subscribed_apps` ([instagram-messenger.md](instagram-messenger.md)) |
| `(#10) This message is sent outside of allowed window` | Reply more than 24 hours after the user's last action (7 days after a Click-to-Messenger/Direct ad) | Reply sooner, or Human Agent for human replies within 7 days (needs review) |
| Error 100 on a send that used to work | Using a retired message tag (`CONFIRMED_EVENT_UPDATE`, `ACCOUNT_UPDATE`, `POST_PURCHASE_UPDATE`, retired April 2026) | Switch to Utility Messages or another allowed path |
| Code 10 / 200-series on Instagram only | Mixing the three Instagram setups (Unified, Instagram Login, Page-linked); account not linked to the Page | Check which setup the token came from; `graph.instagram.com` vs `graph.facebook.com` |

## App Review and access

| Symptom | Likely causes, in order | How to check |
|---|---|---|
| Works for your team, fails for every client | Permission has only Standard Access; Business Verification incomplete; app not live; app still a Direct Integrator (the default since October 2026) | Repeat the call as a client with no role on the app ([app-review-and-verification.md](app-review-and-verification.md)) |
| Works for most clients, fails for one | That client's asset isn't shared with the token's user or system user; their portfolio is restricted | `GET /debug_token`; the client's Business settings |
| App Review rejected | Missing recording for a permission (each needs one: 1080p, English UI, captions); no successful API call for the permission in the last 30 days; screencast doesn't show login → consent → visible result; reviewer couldn't log in; permission not visibly used; vague use case; privacy policy | Line up permission, use case, screencast and reviewer note; fix all gaps in one resubmit |
| Business Verification rejected | Legal name, documents, website and phone tell different stories; submitter not authorized | Compare every field against the documents |

## Anything, after a deploy or config change

| Symptom | Likely causes | How to check |
|---|---|---|
| Everything Meta-related broke in one environment | That environment is now pointing at another environment's app or secrets | Compare app ids and secret hashes per environment ([config-and-security.md](config-and-security.md)) |
| Error 190 everywhere | Token expired, revoked (subcodes 458/460/463/467), or the system user lost its asset | `GET /debug_token?input_token=...` |
| Behaviour changed with no deploy | Your pinned Graph version expired and calls fell back to an older one; or the app default version changed | Changelog dates vs your pinned version |

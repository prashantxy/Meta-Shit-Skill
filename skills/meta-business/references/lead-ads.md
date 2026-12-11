# Meta Lead Ads

The goal is usually: a lead submitted on a Facebook or Instagram lead form reaches the CRM within seconds, and lead quality goes back to Meta (see [ads-and-capi.md](ads-and-capi.md)).

## Two ways in

| Path | How | Speed | When |
|---|---|---|---|
| Google Sheet | Meta's native integration (or Zapier etc.) writes leads to a sheet; you poll it or use Drive push notifications | About a minute | Ships without Meta App Review; good first phase |
| Direct webhook | Meta sends a `leadgen` webhook; you fetch the lead from the Graph API | About a second | Needs App Review for the permissions below |

A good order is the sheet path first, then the direct path: businesses get leads in the CRM while App Review runs.

## Direct webhook

### Permissions and who can connect

- Webhooks: `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`, `pages_read_engagement`, `ads_management`.
- Full lead and ad-level data: `ads_management`, `leads_retrieval`, `pages_show_list`, `pages_read_engagement`, `pages_manage_ads`.
- The token must belong to someone who can **advertise** on the Page (the ADVERTISE task) and on the ad account. A Page admin with no advertiser task on the ad account is a common cause of fetch errors.
- Webhooks need a long-lived Page token and your app installed on the Page.
- Listing a Page's forms (`GET /{page-id}/leadgen_forms`) needs `pages_manage_ads`. Without it Graph returns error #200 and every Page shows 0 forms, which looks like a Leads Access problem but isn't. Request it in the login config, in your code's scope list and in App Review, and make the error name the permission that was not granted.

### App dashboard setup

Apps on the use-case dashboard can only request permissions that one of their use cases holds. If the app was built for messaging or ads, `leads_retrieval` won't even appear in the Facebook Login for Business configuration wizard.

1. App Dashboard → **Use cases** → **Add use cases** → "Capture & manage ad leads with Marketing API". Adding it leaves the other use cases alone.
2. On its card: **Customize** → **Permissions** → add `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`, `pages_read_engagement`, `pages_manage_ads`. Leave the ones other use cases already added.
3. Each shows **Ready for testing** (Standard Access). That's enough for anyone with a role on the app, which covers local testing and the App Review screencast. Advanced Access through App Review is only needed for businesses with no role on the app.
4. Create a new login configuration for Lead Ads (**Create configuration**, not from a template; never edit an existing one that other flows use). Choose the General login variation and a **user access token**. Keep a separate configuration for connecting a CAPI dataset (`ads_management`, `business_management`). One app per environment means one set of configs per environment.
5. In the Products step, leave Meta's own "Conversions API" product unticked if your code sends CAPI itself. It can't be changed after the config is created.

On a shared app, only add: never remove or edit an existing use case, permission, config or webhook field. **Don't click "Get Token" on a use case's Tools page.** It re-grants the app only the ticked permissions for that account, which can cut off the WhatsApp, Instagram and Messenger connections that account already made.

### Connecting a Page

1. The merchant logs in with Facebook. Exchange the user token for a long-lived one, then read Page tokens with `GET /me/accounts`. Store Page tokens encrypted.
2. Subscribe the Page: `POST /{page-id}/subscribed_apps?subscribed_fields=leadgen` with the Page token. Meta's docs don't say whether this replaces or merges the fields already subscribed for your app, so treat it as replacing: `GET /{page-id}/subscribed_apps` first, send the union (`leadgen,messages,feed,...`), then GET again to confirm. Otherwise you can drop the Page's other subscriptions and break features another part of your product depends on.
3. Check Leads Access (Business settings → Integrations → Leads access). By default every Page admin has leads access. Once a business customizes it, **no CRM gets new-lead notifications until it is assigned**, and fetches fail for token holders who lack leads access. Only people with full control of the business portfolio can change it. This is the first thing to check when leads stop after a client "tidied up" their Business settings.
4. Your app's webhook settings must include the `page` object with the `leadgen` field.

### Receiving

1. Verify the signature and **save the event** (an inbound event table) before returning 200. The payload carries `leadgen_id`, `page_id`, `form_id`, `ad_id`, `adgroup_id`, `created_time` (unix seconds); not the answers.
2. Fetch the lead: `GET /{leadgen-id}?fields=field_data,created_time,ad_id,form_id,campaign_id` with the Page token. Add `custom_disclaimer_responses` if the form has consent checkboxes.
   - For a gap (downtime, a new connection), pull in bulk: `GET /{form-id}/leads` with `filtering=[{"field":"time_created","operator":"GREATER_THAN","value":<unix ts>}]`.
   - Leads are only downloadable for **90 days** after submission. A reconcile job that runs less often than that loses leads for good.
3. Retry failed fetches with backoff (for example 1, 5, 15, 60, 180 minutes), then mark the event dead and alert. Run a reconcile sweep every few minutes that picks up anything stuck.
4. Make sure the sweep is actually scheduled in every environment. A sweep that exists in code but has no schedule row means retries silently never run.
5. Unique key on `leadgen_id`. Upsert, don't insert.
6. Classify Graph errors once, in the client: 190, 10 and the 200-series mean the connection needs reconnecting, so mark the source disconnected and stop retrying; everything else is retryable. A sweep that keeps retrying a dead token burns rate limit and hides the real problem.
7. Don't let a "dev mode" shortcut skip signature verification in any shared environment. A guard that accepts unsigned webhooks locally ends up deployed somewhere.

### Testing

Use Meta's [Lead Ads Testing Tool](https://developers.facebook.com/tools/lead-ads-testing) to create test leads on a Page you admin. It doesn't work while the app is in development mode. It allows one test lead per form (delete it to create another); test leads are organic, not tied to an ad, and the tool's Track Status shows whether delivery to your webhook succeeded, with an error code. Run your webhook behind a tunnel (ngrok or similar) to test locally.

- **Test on your own Page.** Use a Page your team owns with a published form and no ad attached (don't click Boost). Never test on a client's Page.
- **The popup lists every Page the person manages**, including other companies' Pages. Connect only the one you mean to test.
- **Local login needs a public domain.** Facebook Login won't open on `localhost`. Add the tunnel domain to the test app's App domains and JS SDK allowed domains, and to your framework's allowed dev origins. A Google OAuth client usually rejects the tunnel's redirect URI too; sign in another way locally rather than editing a shared OAuth client.
- **A test lead that arrives late isn't always a bug.** If the test app's webhook doesn't subscribe `leadgen`, the lead only comes in through the reconcile sweep. Know which path you're testing.
- **Keep local overrides out of commits.** Tunnel URLs, forced feature flags and dev-server config belong in local env files.

### Rolling out

- Ship the code behind a feature flag, and check the flag is evaluated the same way on the frontend and the backend. Target on properties both actually send (for example a workspace id). An email condition reads as off on a backend that doesn't send email. In most flag tools a flag that doesn't exist reads as off.
- Gate everything client-facing, including live lead streams: a stream left ungated opens for every user of the page.
- Frontend public env values (login config ids, app id) are usually baked in at build time. Set them per environment before the deploy, or redeploy after. Never put staging ids in production.
- Turn the flag on for staging first and run the whole loop: connect Page → test lead → connect dataset → change a stage → event received by Meta.
- Before App Review, do one real connect on production so `leads_retrieval` and `pages_manage_ads` show API calls. The screencast only needs Connect → permission popup → pick the Page → forms load → test lead appears in the CRM. CAPI sends that only use already-approved permissions need no review.

## Sheet import

- Reuse the user's Google connection with the narrowest scope that works (`drive.file` plus the Picker, so only the chosen sheet is reachable).
- Map columns once, store the mapping with the source.
- A per-source lock (a "locked until" timestamp) and a row cursor prevent two workers importing the same rows.
- Pasting or re-exporting the same lead id should update the lead, not create a new one.
- The Google Picker may list files the connected account can't open if the user picked a different Google account; let them switch accounts explicitly.
- Drive push notifications need a public HTTPS webhook; fall back to polling when it isn't configured.
- Show "rows updated existing leads" separately from "new leads" in the sync status. A merchant who re-pastes rows sees the count not go up and reports the sync as broken.
- If the Picker lists sheets but none can be selected, the OAuth token and the Picker's `appId` / API key probably come from different Google Cloud projects, or the dialog silently reused an old Google connection from another account. Ask for `prompt: 'select_account consent'` and offer "use a different account".
- Meta's lead export puts the lead id in the `id` column and Meta's docs warn it may carry a leading label you need to strip. In practice values often look like `l:1234...` or `p:+1555...`. Strip any `x:` prefix in the mapper. The lead id itself is a 15–17 digit number. When a row has no lead id, derive a stable key (a hash of the row's identifying fields) so re-imports still deduplicate.

## Data model notes

- If "lead" already means something in your codebase (often a customer), give Meta leads and their sources distinct names (for example "inbound lead") to avoid confusion.
- Each inbound lead should find or create the customer by normalized phone or email, respect erasure requests, and log an activity so sales sees it in the timeline.
- Keep the raw `field_data` as received. Form questions change; your mapping will be wrong one day and you'll want the original.

## Live updates

Push new leads to the open CRM page (for example pub/sub feeding server-sent events). Gate connect and settings behind a feature flag while App Review is pending, but keep the webhook and sweeps ungated so nothing is dropped.

## Official references

- [Webhooks for Lead Ads](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-leadgen): payload, `subscribed_apps`, permissions.
- [Retrieving leads](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/retrieving): single and bulk retrieval, filtering, permissions, leads access.
- [Testing and troubleshooting](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/testing-troubleshooting): the testing tool and delivery debugging.
- [Lead Ads Testing Tool](https://developers.facebook.com/tools/lead-ads-testing).
- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/facebook-login-for-business): configurations and `config_id`.
- [Access levels](https://developers.facebook.com/docs/graph-api/overview/access-levels): Standard vs Advanced.
- [Download leads (Help Center)](https://www.facebook.com/business/help/734933888443065): 90-day availability.
- [Leads access permissions (Help Center)](https://www.facebook.com/business/help/540596413257598): assigning CRMs.
- [How to find the lead id](https://developers.facebook.com/documentation/ads-commerce/conversions-api/conversion-leads-integration/how-to-find-the-lead-id): lead id format and the export's leading label.

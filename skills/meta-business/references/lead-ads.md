# Meta Lead Ads

The goal is usually: a lead submitted on a Facebook or Instagram lead form reaches the CRM within seconds, and lead quality goes back to Meta (see [ads-and-capi.md](ads-and-capi.md)).

## Two ways in

| Path | How | Speed | When |
|---|---|---|---|
| Google Sheet | Meta's native integration (or Zapier etc.) writes leads to a sheet; you poll it or use Drive push notifications | About a minute | Ships without Meta App Review; good first phase |
| Direct webhook | Meta sends a `leadgen` webhook; you fetch the lead from the Graph API | About a second | Needs App Review for `leads_retrieval` and Page permissions |

A good order is the sheet path first, then the direct path: businesses get leads in the CRM while App Review runs.

## Direct webhook

### Connecting a Page

1. The merchant logs in with Facebook. Exchange the user token for a long-lived one, then read Page tokens with `GET /me/accounts`. Store Page tokens encrypted.
2. Subscribe the Page: `POST /{page-id}/subscribed_apps` with `subscribed_fields`. **This call sets the list.** Read the current fields with `GET /{page-id}/subscribed_apps` first and send the union, or you will drop the Page's other subscriptions (messages, feed) and break features another part of your product depends on.
3. Check Leads Access. In Business settings → Integrations → Leads Access, a business can restrict which apps and CRMs see leads. If your app isn't allowed, webhooks arrive but fetches fail.
4. Your app's webhook settings must include the `page` object with the `leadgen` field.

### Receiving

1. Verify the signature and **save the event** (an inbound event table) before returning 200. The payload carries `leadgen_id`, `page_id`, `form_id`, `ad_id`, `created_time`; not the answers.
2. Fetch the lead: `GET /{leadgen-id}?fields=field_data,created_time,ad_id,form_id,campaign_id` with the Page token.
3. Retry failed fetches with backoff (for example 1, 5, 15, 60, 180 minutes), then mark the event dead and alert. Run a reconcile sweep every few minutes that picks up anything stuck.
4. Make sure the sweep is actually scheduled in every environment. A sweep that exists in code but has no schedule row means retries silently never run.
5. Unique key on `leadgen_id`. Upsert, don't insert.
6. Classify Graph errors once, in the client: 190, 10 and the 200-series mean the connection needs reconnecting, so mark the source disconnected and stop retrying; everything else is retryable. A sweep that keeps retrying a dead token burns rate limit and hides the real problem.
7. Don't let a "dev mode" shortcut skip signature verification in any shared environment. A guard that accepts unsigned webhooks locally ends up deployed somewhere.

### Testing

Use Meta's Lead Ads Testing Tool to create test leads on a Page you admin. Run your webhook behind a tunnel (ngrok or similar) on a test app. Real Pages need the app in live mode with the permissions approved.

## Sheet import

- Reuse the user's Google connection with the narrowest scope that works (`drive.file` plus the Picker, so only the chosen sheet is reachable).
- Map columns once, store the mapping with the source.
- A per-source lock (a "locked until" timestamp) and a row cursor prevent two workers importing the same rows.
- Pasting or re-exporting the same lead id should update the lead, not create a new one.
- The Google Picker may list files the connected account can't open if the user picked a different Google account; let them switch accounts explicitly.
- Drive push notifications need a public HTTPS webhook; fall back to polling when it isn't configured.
- Show "rows updated existing leads" separately from "new leads" in the sync status. A merchant who re-pastes rows sees the count not go up and reports the sync as broken.
- If the Picker lists sheets but none can be selected, the OAuth token and the Picker's `appId` / API key probably come from different Google Cloud projects, or the dialog silently reused an old Google connection from another account. Ask for `prompt: 'select_account consent'` and offer "use a different account".
- Meta's own sheet export prefixes some values (`p:` for phone, `l:` for lead id and similar). Strip them in the mapper. When a row has no lead id, derive a stable key (a hash of the row's identifying fields) so re-imports still deduplicate.

## Data model notes

- If "lead" already means something in your codebase (often a customer), give Meta leads and their sources distinct names (for example "inbound lead") to avoid confusion.
- Each inbound lead should find or create the customer by normalized phone or email, respect erasure requests, and log an activity so sales sees it in the timeline.
- Keep the raw `field_data` as received. Form questions change; your mapping will be wrong one day and you'll want the original.

## Live updates

Push new leads to the open CRM page (for example pub/sub feeding server-sent events). Gate connect and settings behind a feature flag while App Review is pending, but keep the webhook and sweeps ungated so nothing is dropped.

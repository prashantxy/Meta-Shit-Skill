# Example: Lead Ads webhook

## Symptom

> After a business connected their Page for leads, their Messenger inbox in our product stopped getting messages. Some leads show up twice, and when a token expired we got thousands of failed requests an hour.

## Try it

```
/meta-business review examples/lead-ads-webhook/leadgen.js — connecting leads broke Messenger for that Page, leads duplicate, retries pile up
```

## What the skill should find

1. **Subscribing to `leadgen` alone can drop the Page's other fields** (`messages`, `feed`, ...) used by other features. Meta doesn't document whether the call replaces or merges, so read `GET /{page-id}/subscribed_apps`, send the union, and read again to confirm. The subscription result isn't checked either.
2. **The webhook replies 200 before saving the event.** If the process dies, the lead is gone. Save the raw event (`leadgen_id`, `page_id`, `form_id`, `ad_id`, `created_time`) first, then fetch.
3. **No signature check** on the webhook.
4. **Plain `INSERT`, no unique key.** Meta retries webhooks, and a reconcile or sheet import can deliver the same lead again. Unique on the leadgen id; upsert.
5. **Retries forever, every minute, in memory.** A dead token (190) or missing permission (10, 200-series) will never succeed; mark the source disconnected and stop. Other failures need backoff, a limit and a dead state, and must survive restarts (store them, run a sweep).
6. **No reconcile.** Missed webhooks are never recovered. Periodically pull `GET /{form-id}/leads` with a `time_created` filter, well within the 90 days leads stay retrievable.
7. **Tokens stored in plain text.** Encrypt Page tokens at rest.
8. **No check of who connected.** The token holder must be able to advertise on the Page and have leads access; otherwise fetches fail after connect looks fine. Also check the business hasn't restricted leads access to other CRMs.
9. **Raw answers aren't kept with the mapping**, consent checkboxes (`custom_disclaimer_responses`) aren't requested, and the customer isn't matched or created by normalized phone or email.

References: [lead-ads.md](../../skills/meta-business/references/lead-ads.md).

# Configuration, security and monitoring

## Apps and environments

- One Meta app per environment (production, staging). Each has its own app id, app secret, login configurations, webhook URL and verify token.
- The backend holds every secret. The frontend gets only public ids (app id, login config id).
- Build a table per environment and fill it from the real deployed config, not from `.env.example`:

| Setting | Where it lives | Production | Staging |
|---|---|---|---|
| App id | frontend + backend | | |
| Login config id(s) | frontend | | |
| App secret | backend secret store | (hash) | (hash) |
| System user id + token | backend secret store | | |
| Webhook URL + verify token | Meta app dashboard + backend | | |
| Graph API version | every service that calls Graph | | |

### Drift you will find

- A staging `.env.example` that points at the production app. Someone copies it and staging opens production's login.
- Staging running on production credentials "for a demo" or an App Review screencast, and never switched back. Check deploy history for when secrets changed.
- Login config ids in the Meta dashboard that no repo uses, and ones in repos that no longer exist in the dashboard.
- A required setting (a system user id, a Flows private key) missing in one environment, so a step is silently skipped there.
- Two services on different Graph API versions.

**Never print secret values while auditing.** Compare them by hash (`sha256sum`, first 12 characters).

## Secrets

- App secrets, system user tokens and private keys belong in a secret manager (AWS SSM / Secrets Manager, Vault, GCP Secret Manager) pulled in at deploy, not in a Helm values file or ConfigMap in git.
- Rotate after any exposure, and after anyone with repo access leaves.
- Store merchant tokens encrypted at rest, with the key outside the database.
- Grep the repo and its history for hardcoded credentials in scripts, not just app code.
- Turn on **Require App Secret** (App Settings → Advanced → Security) and send `appsecret_proof` on every server call: the hex HMAC-SHA256 of the access token, keyed with the app secret. A leaked token alone is then useless.

## Tokens

- **Know what each token is.** `GET /debug_token?input_token=<token>&access_token=<app-id>|<app-secret>` returns `app_id`, `type`, `is_valid`, `expires_at`, `data_access_expires_at`, `scopes`, and `granular_scopes` with the `target_ids` (WABAs, Pages, ad accounts) each scope covers. Both tokens must belong to the same app. This one call settles most "permission" arguments.
- **Facebook Login for Business** uses a configuration (`config_id`) instead of `scope`. It issues either a user access token (short-lived, tied to the person) or a **business integration system user token** (tied to the client's business portfolio, no expiry by default).
- **System users.** Admin system users can create system users and assign assets; regular ones only reach what's assigned to them. Meta allows 1 admin and 10 regular system users with Advanced Access (1 and 1 with Standard). Tokens never expire unless created with `set_token_expires_in_60_days=true`; Meta recommends expiring tokens, refreshed with `grant_type=fb_exchange_token` before day 60. A system user must be assigned to each asset it acts on.
- **User tokens** are short-lived; long-lived ones last about 60 days. Page tokens derived from a long-lived user token don't expire on a date but are invalidated by password changes, deauthorization and security events, without notice.

## Graph API versions

- One setting, shared by every service. Bump on purpose, read the [changelog](https://developers.facebook.com/docs/graph-api/changelog) for the versions you skip, and test connect, send, webhook and CAPI after.
- As of December 2026 the latest is **v27.0** (4 Nov 2026), then v26.0 (Jul 2026), v25.0 (Feb 2026, available until Jul 2028), v24.0 (Oct 2025, until Feb 2028). Every version lasts at least two years; more exactly, it stops working two years after the *next* version is released.
- Calls to an expired version are **silently served by the next oldest usable version**, not rejected. Unversioned calls use the app's default (App Dashboard → Settings → Advanced). Either way your code runs against a version you didn't test, so watch the dates.
- A version bump rarely fixes login or popup issues. If you're bumping to fix a bug, you're probably guessing.

## Rate limits

- **Platform limits** (per app or user) apply to most calls; watch `X-App-Usage` (call count, CPU time, total time, as percentages).
- **Business Use Case (BUC) limits** apply to the Marketing API, WhatsApp Business Management, Pages called with a Page or system-user token, Instagram, Messenger, LeadGen and catalogs. They win when both apply. Watch `X-Business-Use-Case-Usage`, whose `estimated_time_to_regain_access` (minutes) tells you how long to wait, and `X-Ad-Account-Usage` for ads. Throttle codes are 80000–80014 (see [error-codes.md](error-codes.md)).
- WhatsApp Business Management: 200 requests an hour per app per WABA, 5,000 once a number is registered.

## App Review

See [app-review-and-verification.md](app-review-and-verification.md) for the full process. In short:

- Each permission (`whatsapp_business_messaging`, `whatsapp_business_management`, `business_management`, `ads_management`, `ads_read`, `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`, `pages_read_engagement`, `instagram_manage_messages` ...) needs a screencast of your real product using it.
- Record on a test app or with test assets, not by pointing staging at production credentials.
- Advanced Access is needed to use a permission on other businesses' assets. Standard Access only works for people with a role on your app.
- Keep features that need unapproved permissions behind a flag.

## Monitoring

The failures that hurt most were silent for weeks. Minimum:

- Connect funnel: started, succeeded, failed by reason, timed out; alert on success rate.
- Webhook: requests, signature failures, non-2xx responses, processing lag.
- Queue publish failures after webhook receipt.
- Send error rate by Graph error code, per phone number.
- Quality rating and messaging limit changes per number.
- CAPI: sent, failed, dead, deduplicated, per dataset.
- Sweeps and scheduled jobs: last successful run per environment.

## Official references

- [Graph API changelog](https://developers.facebook.com/docs/graph-api/changelog) and [versioning](https://developers.facebook.com/docs/graph-api/guides/versioning).
- [Securing requests (`appsecret_proof`)](https://developers.facebook.com/docs/graph-api/securing-requests).
- [Debugging access tokens](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/debugging).
- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/facebook-login-for-business).
- [System users](https://developers.facebook.com/docs/marketing-api/system-users/overview) and [system user tokens](https://developers.facebook.com/docs/marketing-api/system-users/install-apps-and-generate-tokens).
- [Long-lived tokens](https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived).
- [Graph API rate limiting](https://developers.facebook.com/docs/graph-api/overview/rate-limiting).

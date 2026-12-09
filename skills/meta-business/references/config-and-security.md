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

## Graph API versions

- One setting, shared by every service. Bump on purpose, read the changelog for the versions you skip, and test connect, send, webhook and CAPI after.
- Meta deprecates versions about two years after release; calls on a dead version get auto-upgraded or fail.
- A version bump rarely fixes login or popup issues. If you're bumping to fix a bug, you're probably guessing.

## App Review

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

# Error codes

Meta's codes and wording change. Treat this as a starting map and confirm against Meta's current docs (WhatsApp Cloud API error codes, Graph API error handling) when it matters. Always log `code`, `error_subcode`, `error_data.details` and `fbtrace_id`; `fbtrace_id` is what Meta support asks for.

## Graph API (all products)

| Code | Means | Do |
|---|---|---|
| 1, 2 | Unknown or temporary service error | Retry with backoff |
| 4, 17, 32, 613 | App, user or page-level rate limit | Back off; spread calls; check `X-App-Usage` / `X-Business-Use-Case-Usage` headers |
| 10, 200–299 | Permission missing or not granted for this asset | Check scopes with `GET /debug_token`; check the asset is shared with the system user; check App Review / Advanced Access |
| 100 | Invalid parameter (bad field, bad id, wrong object type) | Read `error_data.details` / message; often a wrong id type (phone number id vs WABA id) |
| 190 | Access token expired, revoked or invalid (subcodes 458, 460, 463, 467 say why) | Mark the connection disconnected; ask the user to reconnect; don't retry |
| 368 | Temporarily blocked for policy | Stop; don't retry; check Business Support Home |

## Messenger and Instagram

| Code / message | Means | Do |
|---|---|---|
| `(#10) This message is sent outside of allowed window` | Reply after the 24-hour window without an allowed tag | Reply within 24 hours; `HUMAN_AGENT` for human replies within 7 days (needs review) |
| 10 / 200-series on a client's Page or account | Permission lacks Advanced Access, or the asset isn't granted to your app | See [app-review-and-verification.md](app-review-and-verification.md) |
| 551 | The person isn't available right now (blocked or deactivated) | Don't retry |

## WhatsApp Cloud API

| Code | Means | Do |
|---|---|---|
| 131037 | Number needs an approved display name | Check `name_status`; finish portfolio onboarding; business verification; see [whatsapp-messaging.md](whatsapp-messaging.md) |
| 131047 | Re-engagement: more than 24 hours since the customer's last message | Send an approved template |
| 131026 | Message undeliverable (recipient not on WhatsApp, old app version, hasn't accepted terms, or blocked you) | Don't retry blindly; mark the contact |
| 131049 | Not delivered to keep a healthy ecosystem (per-user marketing limit) | Don't retry soon; space marketing sends |
| 131048 | Spam rate limit hit | Slow down; check quality rating |
| 131050 | User stopped marketing messages from this business | Respect the opt-out |
| 131051 | Unsupported message type | Fix the payload |
| 131052, 131053 | Media download / upload error | Check URL reachability, size and MIME type |
| 131056 | Too many messages to the same recipient too fast (pair rate limit) | Space sends to that user |
| 131042 | Payment issue on the WABA | Business adds or fixes a payment method |
| 131031 | Account locked or restricted | Check Business Support Home / account quality |
| 131000 | Something went wrong | Retry later; log `fbtrace_id` |
| 130429 | Throughput limit reached | Queue and back off per phone number |
| 80007 | WABA rate limit | Back off; spread across time |
| 132000 | Template parameter count doesn't match | Match components to the approved template |
| 132001 | Template doesn't exist in that language, or isn't approved | Check name, language code and status |
| 132005 | Translated text too long | Shorten parameters |
| 132007 | Template content violates policy | Edit and resubmit |
| 132012 | Parameter format mismatch | Match each parameter's type |
| 132015, 132016 | Template paused or disabled for low quality | Fix content; use another template |
| 133010 | Phone number not registered | `POST /{phone-number-id}/register` |
| 133004, 133005 | Server temporarily unavailable / two-step PIN mismatch | Retry later / use the right PIN or reset it |
| 135000 | Generic user error | Check payload against the docs |

## Reading a failure

A send can return 200 and fail later. Check the `statuses` webhook with `status: failed` and its `errors[]`; the code there is the real one.

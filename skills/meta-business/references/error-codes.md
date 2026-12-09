# Error codes

Meanings below are from Meta's official error pages as of December 2026 (links at the end); the "Do" column is practice. Codes change; when one matters, fetch the official page (append `.md` to any `/documentation/...` URL).

Always log `code`, `error_subcode`, `message`, `error_data.details`, `error_user_title`, `error_user_msg` and `fbtrace_id`. `fbtrace_id` is what Meta support asks for. For WhatsApp, Meta says to **build handling around `code`**, not subcodes or HTTP status; `error_subcode` is deprecated there since v16.0. WhatsApp errors arrive synchronously, on the `failed` status webhook, or both.

## Graph API (all products)

| Code | Means | Do |
|---|---|---|
| 1 | Unknown error, possibly temporary | Retry with backoff |
| 2 | Temporary service error (downtime or overload) | Retry with backoff |
| 3 | Capability or permission issue for this method | Check the app has the product / feature enabled |
| 4 | App rate limit reached | Back off; read `X-App-Usage` |
| 10 | Permission not granted or removed | `GET /debug_token`; check App Review / Advanced Access; check the asset is assigned |
| 17 | User rate limit reached | Back off |
| 32 | Page-level rate limit (Pages API with a user token) | Use a Page or system-user token; back off |
| 100 | Invalid or unsupported parameter | Read the message; often a wrong id type (phone number id vs WABA id) |
| 102 | Session error | See the subcode; re-login |
| 190 | Access token invalid or expired | Mark the connection for reconnect; don't retry |
| 200–299 | Permission error | As for 10 |
| 341 | Application limit reached | Back off; check app usage |
| 368 | Temporarily blocked for policy violations | Stop; check account quality |
| 506 | Duplicate post | Don't resend |
| 613 | Custom rate limit (subcode 1996: inconsistent request volume) | Smooth traffic; back off |
| 80000–80014 | Business Use Case throttling: 80000 Ads Insights, 80001 Pages, 80002 Instagram, 80003 Custom Audience, 80004 Ads Management, 80005 LeadGen, 80006 Messenger, 80008 WhatsApp Business Management, 80009 Catalog, 80014 Catalog Batch | Read `X-Business-Use-Case-Usage` (`estimated_time_to_regain_access`) and wait |

**Login subcodes** (typically with 190 or 102):

| Subcode | Means | Do |
|---|---|---|
| 458 | App not installed (user deauthorized it) | Ask the user to reconnect |
| 459 | User checkpointed | User must log in at facebook.com |
| 460 | Password changed | Reconnect |
| 463 | Token expired | Get a new token |
| 464 | Unconfirmed user | User must log in at facebook.com |
| 467 | Invalid token (expired, revoked or invalid) | Reconnect |

## WhatsApp Cloud API

### Auth and throttling

| Code | Means | Do |
|---|---|---|
| 0 | Unable to authenticate the app user | Check the token |
| 10, 200–299, 131005 | Permission not granted or removed | Check token scopes and asset assignment |
| 190 | Access token expired | Reconnect |
| 4 | App hit its API call rate limit | Back off |
| 80007 | WABA rate limit reached | Back off; spread over time |
| 130429 | Cloud API throughput reached | Queue per phone number; back off |
| 131056 | Pair rate limit: too many messages to the same user too fast | Space sends to that user (1 per 6 s) |
| 131048 | Spam rate limit: too many previous messages blocked or flagged | Slow down; fix content and targeting |
| 133016 | Too many register / deregister attempts on this number | Wait before retrying |

### Integrity and account

| Code | Means | Do |
|---|---|---|
| 368 | Account restricted or disabled for policy | Check Business Support Home |
| 131031 | Account restricted, or request data didn't match the account (for example wrong two-step PIN) | Check account status and the PIN |
| 131042 | Payment method problem | The business fixes billing |
| 131057 | Account in maintenance mode (for example during a throughput upgrade) | Retry shortly |
| 130497 | Account restricted from messaging users in certain countries | Check restrictions |
| 33 | Business phone number deleted | Reconnect a number |

### Sending

| Code | Means | Do |
|---|---|---|
| 100 | Unsupported or misspelled parameter | Fix the payload |
| 131000 | Unknown error | Retry later; log `fbtrace_id` |
| 131008 | Required parameter missing | Fix the payload |
| 131009 | Parameter value invalid | Fix the payload |
| 131016 | Service temporarily unavailable | Retry with backoff |
| 131021 | Sender and recipient are the same number | Don't |
| 131026 | Undeliverable: not a WhatsApp number, user hasn't accepted the latest terms, or old app version | Don't retry blindly; mark the contact |
| 131037 | The 555 (Meta test) number has no approved display name | Approve the name or use a real number |
| 131045 | Phone number registration error | Re-register the number |
| 131047 | More than 24 hours since the user last replied | Send a template |
| 131049 | Marketing message not delivered "to maintain healthy ecosystem engagement" | Wait at least 24 h; don't retry sooner |
| 131066 | (From March 2027) marketing not delivered due to template quality or max price | As 131049 |
| 131050 | User stopped marketing messages from you | Respect the opt-out |
| 131051 | Unsupported message type | Fix the payload |
| 131052 | Couldn't download the media the user sent | Ask the user to resend |
| 131053 | Couldn't upload the media in your message | Check URL reachability, size, MIME type |
| 131063 | Marketing templates disabled for this Cloud API setup | Check configuration |
| 131064 | Messaging limited for template categorization violations | Fix template categories; wait out the restriction |
| 130403 | The business has blocked this user | Unblock to message |
| 130472 | Not sent as part of a Meta experiment | Nothing to fix |

### Templates

| Code | Means | Do |
|---|---|---|
| 132000 | Parameter count doesn't match the template | Match components |
| 132001 | Template doesn't exist in that language or isn't approved | Check name, language, status |
| 132005 | Translated text too long | Shorten parameters |
| 132007 | Content violates WhatsApp policy | Edit and resubmit |
| 132012 | Parameter format wrong | Match each parameter's type |
| 132015 | Template paused for low quality | Wait (3 h / 6 h) or unpause; fix content |
| 132016 | Paused too many times; permanently disabled | Create a new template |
| 132068 | Flow blocked | Check the Flow |
| 132069 | Flow throttled (10 sends in the last hour) | Wait |
| 2388019 | Template limit exceeded (sending) | Reduce template count |
| 2388293, 2388299 | Template creation: too many parameters for the text; leading or trailing parameters | Rewrite the template |

### Registration

| Code | Means | Do |
|---|---|---|
| 133000 | Previous deregistration failed | Deregister again first |
| 133004 | Server temporarily unavailable | Retry later |
| 133005 | Two-step PIN incorrect | Use or reset the PIN |
| 133006 | Number must be verified first | Verify the number |
| 133008 | Too many PIN guesses | Wait |
| 133009 | PIN entered too fast | Slow down |
| 133010 | Number not registered | `POST /{phone-number-id}/register` |
| 133015 | Number recently deleted; deletion not complete | Wait |
| 2593109 | Coexistence: business declined history sharing | Nothing to sync |

Other: 135000 (generic parameter error), 134011 (WhatsApp Payments terms not accepted), and the Marketing Messages API's own codes (131055, 134100–134102, 132018).

## Messenger and Instagram

See the full table in [instagram-messenger.md](instagram-messenger.md). The ones you'll meet first:

| Code / subcode | Means |
|---|---|
| 10 / 2018278, 10 / 2534022 | Outside the messaging window |
| 551, 551 / 1545041, 200 / 1545041 | Person isn't available right now; don't retry |
| 200 / 2018028 | `pages_messaging` not approved or app not live |
| 10 / 2018300, 100 / 2534037 | Another app owns the thread |
| 100 / 2534014 | Instagram user id used instead of IGSID |

## Reading a failure

A WhatsApp send can return 200 and fail later. Check the `statuses` webhook with `status: failed` and its `errors[]`; the code there is the real one.

## Official references

- [WhatsApp error codes](https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes.md).
- [Graph API error handling](https://developers.facebook.com/docs/graph-api/guides/error-handling): error object, codes, login subcodes.
- [Graph API rate limiting](https://developers.facebook.com/docs/graph-api/overview/rate-limiting): platform vs Business Use Case limits, headers, throttle codes.
- [Access token debugging and errors](https://developers.facebook.com/docs/facebook-login/access-tokens/debugging-and-error-handling).
- [Messenger error codes](https://developers.facebook.com/documentation/business-messaging/messenger-platform/error-codes).

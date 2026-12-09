# Meta's official docs: where to look

Meta changes limits, prices, versions and error codes several times a year. This skill's references were checked against the docs in December 2026; when a fact decides what you do, **fetch the official page and check it**.

## How to read Meta's docs as an agent

- Meta is moving docs from `developers.facebook.com/docs/...` to `developers.facebook.com/documentation/...`. Old URLs mostly redirect; some reference pages 404.
- Pages are rendered with JavaScript, so a plain fetch often returns only navigation. **Append `.md` to any `/documentation/...` URL** to get Meta's own markdown copy.
- Indexes built for LLMs: [developers.facebook.com/llms.txt](https://developers.facebook.com/llms.txt) (everything) and [WhatsApp llms.txt](https://developers.facebook.com/documentation/business-messaging/whatsapp/llms.txt).
- Help Center pages (`facebook.com/business/help/...`) only render in a browser. Use them for what business admins see and click; use developer docs for API facts.
- Dates matter. When a page says "starting <date>", compare it with today before applying it.

## WhatsApp Business Platform

Base: `https://developers.facebook.com/documentation/business-messaging/whatsapp/`

| Topic | Page |
|---|---|
| Embedded Signup | [implementation](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/implementation/), [versions](https://developers.facebook.com/docs/whatsapp/embedded-signup/versions), [onboarding as a Solution Partner](https://developers.facebook.com/docs/whatsapp/embedded-signup/onboarding-customers-as-a-solution-partner), [coexistence](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users) |
| Tech Providers | [get started](https://developers.facebook.com/docs/whatsapp/solution-providers/get-started-for-tech-providers), [system users](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/manage-system-users.md), [phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/manage-phone-numbers.md), [multi-partner solutions](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/multi-partner-solutions.md), [multi-solution conversations](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/multi-solution-conversations.md) |
| Phone numbers and names | [phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers), [display names](https://developers.facebook.com/documentation/business-messaging/whatsapp/display-names) |
| Sending | [send messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages) |
| Webhooks | [overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview), [create endpoint](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint), [override callback](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/override), [status reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status.md), [message reference (referral)](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/text/) |
| Routing | [conversation routing](https://developers.facebook.com/documentation/business-messaging/whatsapp/conversation-routing/overview.md) |
| Templates | [categorization](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization.md), [quality](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-quality.md), [pausing](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-pausing.md), [per-user marketing limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/per-user-limits.md) |
| Limits | [messaging limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits.md), [throughput](https://developers.facebook.com/documentation/business-messaging/whatsapp/throughput.md), [rate limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/about-the-platform.md) |
| Pricing | [pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing.md), [non-template messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages.md) |
| Errors | [error codes](https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes.md) |

## Messenger and Instagram

| Topic | Page |
|---|---|
| Messenger sending and policy | [send messages](https://developers.facebook.com/documentation/business-messaging/messenger-platform/send-messages), [Send API](https://developers.facebook.com/documentation/business-messaging/messenger-platform/reference/send-api), [policy](https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy) |
| Messenger webhooks and routing | [webhooks](https://developers.facebook.com/documentation/business-messaging/messenger-platform/webhooks), [conversation routing](https://developers.facebook.com/documentation/business-messaging/messenger-platform/conversation-routing), [error codes](https://developers.facebook.com/documentation/business-messaging/messenger-platform/error-codes) |
| Human Agent | [feature reference](https://developers.facebook.com/documentation/development/features-reference/human-agent) |
| Instagram | [platform overview (three setups)](https://developers.facebook.com/documentation/instagram-platform/overview), [Instagram Login messaging](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api), [webhooks](https://developers.facebook.com/documentation/instagram-platform/webhooks/setup), [private replies](https://developers.facebook.com/documentation/instagram-platform/private-replies) |
| Pages | [webhooks for Pages](https://developers.facebook.com/documentation/pages-api/webhooks-for-pages), [`subscribed_apps`](https://developers.facebook.com/docs/graph-api/reference/page/subscribed_apps) |

## Lead Ads, ads and Conversions API

| Topic | Page |
|---|---|
| Lead Ads | [leadgen webhooks](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-leadgen), [retrieving](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/retrieving), [testing](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/testing-troubleshooting), [testing tool](https://developers.facebook.com/tools/lead-ads-testing) |
| Conversions API | [using the API](https://developers.facebook.com/documentation/ads-commerce/conversions-api/using-the-api), [server event](https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/server-event), [customer information](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/customer-information-parameters), [deduplication](https://developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events), [dataset quality](https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api) |
| CAPI for CRM / business messaging | [Conversion Leads](https://developers.facebook.com/docs/marketing-api/conversions-api/conversion-leads-integration), [CRM payload](https://developers.facebook.com/documentation/ads-commerce/conversions-api/conversion-leads-integration/crm-integration/3-implementing-the-crm-integration), [lead id](https://developers.facebook.com/documentation/ads-commerce/conversions-api/conversion-leads-integration/how-to-find-the-lead-id), [business messaging](https://developers.facebook.com/documentation/ads-commerce/conversions-api/business-messaging) |
| Marketing API | [insights](https://developers.facebook.com/docs/marketing-api/insights), [action types](https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/), [rate limiting](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/rate-limiting), [system users](https://developers.facebook.com/docs/marketing-api/system-users/overview) |

## Platform: apps, access, tokens

| Topic | Page |
|---|---|
| Access and modes | [access levels](https://developers.facebook.com/docs/graph-api/overview/access-levels), [app modes](https://developers.facebook.com/docs/development/build-and-test/app-modes), [webhooks](https://developers.facebook.com/docs/graph-api/webhooks) |
| App Review | [submission guide](https://developers.facebook.com/docs/app-review/submission-guide), [screen recordings](https://developers.facebook.com/docs/app-review/submission-guide/screen-recordings), [common mistakes](https://developers.facebook.com/docs/app-review/submission-guide/common-mistakes), [data deletion callback](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback) |
| Verification | [Business Verification for apps](https://developers.facebook.com/documentation/development/release/business-verification), [Access Verification retired (2026)](https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps) |
| Ongoing duties | [Data Use Checkup](https://developers.facebook.com/docs/development/maintaining-data-access/data-use-checkup), [Data Protection Assessment](https://developers.facebook.com/docs/development/maintaining-data-access/data-protection-assessment), [Developer Policies](https://developers.facebook.com/devpolicy), [Platform Terms](https://developers.facebook.com/terms) |
| Graph API | [changelog](https://developers.facebook.com/docs/graph-api/changelog), [versioning](https://developers.facebook.com/docs/graph-api/guides/versioning), [error handling](https://developers.facebook.com/docs/graph-api/guides/error-handling), [rate limiting](https://developers.facebook.com/docs/graph-api/overview/rate-limiting), [securing requests](https://developers.facebook.com/docs/graph-api/securing-requests) |
| Login and tokens | [Login for Business](https://developers.facebook.com/docs/facebook-login/facebook-login-for-business), [debugging tokens](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/debugging), [long-lived tokens](https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived), [token errors](https://developers.facebook.com/docs/facebook-login/access-tokens/debugging-and-error-handling) |

## Tools

- [Graph API Explorer](https://developers.facebook.com/tools/explorer): try calls with your token.
- [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken): the UI for `debug_token`.
- [Lead Ads Testing Tool](https://developers.facebook.com/tools/lead-ads-testing).
- [Meta Status](https://metastatus.com): check for an outage before debugging.

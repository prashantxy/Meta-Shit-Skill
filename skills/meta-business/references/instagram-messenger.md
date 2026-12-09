# Instagram and Messenger messaging

Same webhook and signature rules as WhatsApp ([whatsapp-messaging.md](whatsapp-messaging.md)), different assets and windows. Checked against Meta's docs in December 2026; every `/documentation/...` page has a `.md` copy (index: [llms.txt](https://developers.facebook.com/llms.txt)).

## Messenger: assets and sending

- Messenger runs on a Facebook Page. Send with `POST /{page-id}/messages` and a Page access token from the Page that sends, `recipient: { id: <PSID> }`. Other recipient types: `comment_id` / `post_id` (private replies), `user_ref`, one-time notification and notification-message tokens.
- PSIDs are page-scoped. App-scoped ids from Facebook Login **don't work** with the Messenger Platform.
- `messaging_type`: `RESPONSE`, `UPDATE`, `MESSAGE_TAG`, `NON_PROMOTIONAL_SUBSCRIPTION`, `UTILITY`.

## Instagram: three setups

Know which one your app uses; permissions, tokens and hosts differ, and mixing them is a common source of code 10 / 200-series errors.

| Setup | Host | Token | Page needed | Permissions |
|---|---|---|---|---|
| Unified Login (recommended for new integrations) | `graph.facebook.com` | Business Integration System User token via Facebook Login for Business | No (business portfolio required) | `instagram_*` |
| Instagram Login (existing integrations) | `graph.instagram.com` | Instagram User token | No | `instagram_business_basic`, `instagram_business_manage_messages`, `instagram_business_manage_comments`, `instagram_business_content_publish` |
| Facebook Login, Page-linked (existing integrations) | `graph.facebook.com` | Page token | Yes | `instagram_basic`, `instagram_manage_messages`, `pages_manage_metadata`, `pages_show_list`, `business_management`; private replies also need `instagram_manage_comments` and `pages_messaging` |

Instagram Login messaging: `POST /{ig-id}/messages` (or `/me/messages`), `recipient: { id: <IGSID> }`, text up to 1,000 bytes. Using an Instagram user id instead of the Instagram-scoped id gives 100 / 2534014.

## Tokens

- Long-lived user token (about 60 days) → `GET /{user-id}/accounts` → Page tokens with **no expiry date**. The person must have a role on the Page.
- Page tokens still get invalidated: the user changes password (190 / 460), deauthorizes the app (190 / 458), or security events. Meta won't tell you; you find out on the next call. Store them encrypted, and mark the connection for reconnect on 190.

## Webhooks

- Page fields: `messages`, `messaging_postbacks`, `message_reads`, `message_deliveries`, `messaging_handovers`, `feed` (comments and posts). Instagram uses `messaging_seen` instead of reads and deliveries, and `comments` / `live_comments` for comments.
- Subscribe with `POST /{page-id}/subscribed_apps?subscribed_fields=...` and a Page token from someone with the MANAGE, CREATE_CONTENT or MODERATE task, plus `pages_manage_metadata` and `pages_show_list` (`pages_messaging` and the MESSAGING task for message fields).
- **Send the full field list every time, then GET to confirm.** The docs don't say whether the POST replaces or merges the existing fields; treat it as replacing so you never drop a field another feature needs.
- Instagram: you can't pick fields per account; every account gets all fields the app subscribes to. `comments` and `live_comments` need Advanced Access. Private accounts get no comment or mention webhooks.

## Messaging windows

- **24 hours** after most user actions (a message, a comment on your post, a reaction, an m.me / ig.me link). After a person's first message from a Click-to-Messenger or Click-to-Direct ad, the window can last **up to 7 days**.
- Outside it, sends fail with **10 / 2018278** or **10 / 2534022** ("This message is sent outside of allowed window").
- **Message tags.** `CONFIRMED_EVENT_UPDATE`, `ACCOUNT_UPDATE` and `POST_PURCHASE_UPDATE` were retired on **27 April 2026**; requests with them get error 100. What's left is **Human Agent**, plus Utility Messages, Marketing Messages on Messenger, Sponsored Messages and One-Time Notifications (the last three Messenger-only).
- **Human Agent** lets a person reply up to **7 days** after the user's last message or in-thread action, on Messenger and Instagram. It's a feature that needs App Review and Business Verification. Send with `messaging_type: MESSAGE_TAG` and the human agent tag. Never use it for automated or scheduled sends; that risks the feature for the whole app (see [app-review-and-verification.md](app-review-and-verification.md)).

## Private replies to comments

One message to the commenter, within **7 days** of the comment (Instagram Live: only during the broadcast), sent with `recipient: { comment_id }` (Messenger also `post_id`). The conversation continues only if the person replies. An invalid comment gives 100 / 2534025.

## Conversation Routing (formerly Handover Protocol)

Messenger moved everyone from Handover Protocol to **Conversation Routing**, which keeps most of the old API: pass, take, release, request and extend thread control. Control expires after 24 hours of inactivity unless extended. If your app isn't the thread owner it receives messages on the **standby** channel and must not reply. If another app (for example Meta Business Agent) owns the thread, untagged sends fail with 10 / 2018300 or 100 / 2534037. Without a default app, every connected app gets webhooks and take-thread-control is blocked.

## Access and development mode

- Standard Access: webhooks and messaging only for people with a role on your app. Advanced Access (App Review + Business Verification): your customers. App Review isn't needed if you only message for your own Page.
- Instagram apps must be **Live** to receive webhooks for app users.
- Until `pages_messaging` is approved and the app is live, messaging non-role users fails with 200 / 2018028.

## Common errors

| Code / subcode | Means |
|---|---|
| 10 / 2018278, 10 / 2534022 | Outside the messaging window |
| 551, 551 / 1545041, 200 / 1545041 | Person isn't available or isn't receiving your messages; don't retry |
| 100 / 2018001 | No matching user (wrong PSID) |
| 10 / 2018108 | They can't receive your messages right now |
| 10 / 1893063 | Page temporarily restricted from sending |
| 613 / 2018338 | Tagged messages to one person too often |
| 613 / 2534040 | Rate limit |
| 200 / 2018028 | `pages_messaging` not approved or app not live |
| 100 / 2534014 | Instagram user id used instead of IGSID |
| 100 / 2534025 | Comment not valid for a private reply |
| 10 / 2018300, 100 / 2534037 | Another app owns the thread |
| 200 / 2534041 | The account owner turned off DM access for apps |

## Debugging tips

- Line up a support session with your login analytics. A burst of "cancelled" login events during the exact window of a screen share tells you the failure is inside Meta's login popup, not in your code exchange.
- "The account isn't connected" during review usually means the UI never shows which account is connected. Show "Connected as @handle".

## Official references

- [Send messages](https://developers.facebook.com/documentation/business-messaging/messenger-platform/send-messages) and [Send API reference](https://developers.facebook.com/documentation/business-messaging/messenger-platform/reference/send-api).
- [Messenger Platform policy](https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy): windows, tags, private replies.
- [Human Agent feature](https://developers.facebook.com/documentation/development/features-reference/human-agent).
- [Messenger error codes](https://developers.facebook.com/documentation/business-messaging/messenger-platform/error-codes).
- [Messenger webhooks](https://developers.facebook.com/documentation/business-messaging/messenger-platform/webhooks) and [Webhooks for Pages](https://developers.facebook.com/documentation/pages-api/webhooks-for-pages).
- [Page `subscribed_apps` reference](https://developers.facebook.com/docs/graph-api/reference/page/subscribed_apps).
- [Conversation Routing](https://developers.facebook.com/documentation/business-messaging/messenger-platform/conversation-routing).
- [Instagram Platform overview](https://developers.facebook.com/documentation/instagram-platform/overview): the three setups.
- [Instagram Login messaging API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api) and [Page-linked Instagram send](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/features/send-message).
- [Instagram private replies](https://developers.facebook.com/documentation/instagram-platform/private-replies) and [Messenger private replies](https://developers.facebook.com/documentation/business-messaging/messenger-platform/discovery/private-replies).
- [Instagram webhooks setup](https://developers.facebook.com/documentation/instagram-platform/webhooks/setup).
- [Long-lived tokens](https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived).

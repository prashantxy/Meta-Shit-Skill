# Instagram and Messenger messaging

Same webhook and signature rules as WhatsApp ([whatsapp-messaging.md](whatsapp-messaging.md)), different assets and windows.

## Assets and tokens

- Messenger runs on a Facebook Page; send with the Page access token: `POST /{page-id}/messages` (or `/me/messages` with the Page token).
- Instagram DMs run on an Instagram professional account. Two API flavours exist: Instagram API with Instagram Login (`instagram_business_*` permissions, no Page needed) and the older Facebook Login flow where the Instagram account is linked to a Page (`instagram_manage_messages`, `pages_messaging`). Know which one your app uses; the permissions, tokens and endpoints differ, and mixing them is a common source of code 10 / 200-series errors.
- Get Page tokens from `GET /me/accounts` after login. Long-lived user token → Page token that doesn't expire unless the user's access changes. Store them encrypted, and re-fetch when the Page admin changes.
- Subscribe the Page to the fields you need (`messages`, `messaging_postbacks`, `message_reads`, `feed` for comments). As with Lead Ads, the subscribe call sets the list: read, merge, write ([lead-ads.md](lead-ads.md)).

## Messaging windows

- **24 hours** after the user's last message: send anything.
- **After 24 hours**: only with a message tag for its specific purpose. `HUMAN_AGENT` allows a human reply up to 7 days after the user's last message, and needs its own review ([app-review-and-verification.md](app-review-and-verification.md)). Outside the window the send fails with `(#10) This message is sent outside of allowed window`.
- Never put automated or scheduled sends behind `HUMAN_AGENT`. It can cost the feature for the whole app.

## Development mode

An unpublished app only receives webhooks for people with a role on the app (and test webhooks from the dashboard). If "real messages don't arrive" during a pilot, check the app mode before anything else. Public replies to comments and DMs from strangers need the app live with approved permissions.

## Comments

- Comments arrive on the Page `feed` field (Facebook) or the Instagram `comments` field.
- Private replies to a comment open a DM thread; they have their own time limit and one-reply rule. Check the current docs before building a comment-to-DM funnel.
- Moderation (hide, delete) needs the manage-comments permission for that platform.

## Debugging tips

- Use your analytics to line up a merchant's support session with backend events. In one connect investigation, a burst of Messenger "cancelled" login events in a 20-minute window matched the screen share exactly, which confirmed the popup failure was on the merchant's side of the login, not in the code exchange.
- Instagram "the account isn't connected" during review usually means the UI never shows which account is connected. Show "Connected as @handle".

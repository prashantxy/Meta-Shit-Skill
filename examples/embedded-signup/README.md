# Example: Embedded Signup connect flow

## Symptom

> Most businesses can't connect their WhatsApp number. Some say the Facebook popup never opens, some say it "times out", and a few connected but never receive messages. Nobody on our team can reproduce it.

## Try it

```
/meta-business review examples/embedded-signup/connect.js — most WhatsApp connects fail and we can't reproduce it
```

## What the skill should find

1. **`FB.login` runs after an `await`.** The session fetch happens first, so the browser no longer treats `FB.login` as part of the click and can block the popup. Call `FB.login` synchronously in the click handler; fetch state before or in parallel.
2. **A 2-minute timeout kills real connects.** Creating a WABA and verifying a number by SMS takes longer. Remove it or make it long, and rely on the session events.
3. **Session events are ignored except the finish.** `CANCEL` (with `current_step`) and `ERROR` (with `error_code`, `session_id`) are swallowed, so there's no funnel and no way to tell why connects fail. Log them with a connect attempt id.
4. **No origin check** on the `message` listener. Accept only origins ending in `facebook.com`.
5. **Outdated Embedded Signup options.** `sessionInfoVersion: "3"` belongs to versions Meta deprecated in October 2026. Use `extras: { setup: {}, version: "v5" }`; on v5, coexistence is on by default.
6. **A failed WABA subscription is ignored.** `subscribed_apps` failing means no webhooks ever arrive, which is exactly "connected but never receive messages". Fail the connect. Also `fetch` doesn't throw on 4xx, so the `try` catches nothing; check `response.ok`.
7. **The system user step is silently skipped** when `META_SYSTEM_USER_ID` isn't set in that environment. Make missing config an error at startup.
8. **No ownership check.** Nothing confirms the WABA belongs to the business that signed in.
9. **Token exchange errors aren't checked**, and the `code` (valid 5 minutes) is sent after a race that may already have timed out.
10. **Config drift risk.** The frontend `config_id` and the backend `META_APP_ID` come from different env sources; if they belong to different apps, every exchange fails. Verify both per environment.
11. **Pinned to Graph v21.0**, which stops working in January 2027. Use one shared version setting.
12. **No metrics.** Add connect started, succeeded, failed by reason, timed out.

References: [whatsapp-connect.md](../../skills/meta-business/references/whatsapp-connect.md), [config-and-security.md](../../skills/meta-business/references/config-and-security.md).

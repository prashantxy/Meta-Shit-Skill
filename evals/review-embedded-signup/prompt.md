---
description: "Most businesses can't connect their WhatsApp number with our Connect button - som"
tags: [code-review]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Most businesses can't connect their WhatsApp number with our Connect button: some say the popup never opens, some say it times out, a few connected but never receive messages. Here's our code. What's wrong?

`examples/embedded-signup/connect.js`:

```javascript
// Frontend: the "Connect WhatsApp" button (browser code), plus the backend
// route that finishes the connection. Answer key in README.md.

// ---------- browser ----------

const CONNECT_TIMEOUT_MS = 120_000;

export async function onConnectClick(agentId) {
  const session = await fetch(`/api/agents/${agentId}/meta/session`).then((r) =>
    r.json()
  );

  let signup = null;
  window.addEventListener("message", (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === "WA_EMBEDDED_SIGNUP") signup = data.data;
    } catch {}
  });

  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Connect timed out")), CONNECT_TIMEOUT_MS)
  );

  const login = new Promise((resolve) => {
    FB.login(
      (response) => resolve(response.authResponse?.code),
      {
        config_id: process.env.NEXT_PUBLIC_META_CONFIG_ID,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
          featureType: "whatsapp_business_app_onboarding",
          sessionInfoVersion: "3",
        },
      }
    );
  });

  const code = await Promise.race([login, timeout]);
  await fetch(`/api/agents/${agentId}/meta/exchange`, {
    method: "POST",
    body: JSON.stringify({ code, signup, state: session.state }),
  });
}

// ---------- backend ----------

export async function exchange(req, res) {
  const { code, signup } = JSON.parse(req.body);
  const graph = "https://graph.facebook.com/v21.0";

  const token = await fetch(
    `${graph}/oauth/access_token?client_id=${process.env.META_APP_ID}` +
      `&client_secret=${process.env.META_APP_SECRET}&code=${code}`
  ).then((r) => r.json());

  try {
    await fetch(`${graph}/${signup.waba_id}/subscribed_apps`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
  } catch (err) {
    console.warn("subscribe failed, continuing", err);
  }

  if (process.env.META_SYSTEM_USER_ID) {
    await fetch(`${graph}/${signup.waba_id}/assigned_users`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.META_SYSTEM_USER_TOKEN}` },
      body: new URLSearchParams({
        user: process.env.META_SYSTEM_USER_ID,
        tasks: '["MANAGE"]',
      }),
    });
  }

  await saveConnection({
    wabaId: signup.waba_id,
    phoneNumberId: signup.phone_number_id,
    token: token.access_token,
  });
  res.json({ ok: true });
}
```

---
description: "Customers say they tap 'Confirm order' on our WhatsApp message and nothing happe"
tags: [code-review]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Customers say they tap 'Confirm order' on our WhatsApp message and nothing happens, and a few text replies go missing each day. Sends work. Here is our webhook receiver. Find the problems.

`examples/whatsapp-webhook/webhook.js`:

```javascript
// A WhatsApp Cloud API webhook receiver, as it often looks in a first version.
// Express + a message queue. Point the meta-business skill at this file and
// ask it to review it. The answer key is in README.md.

import express from "express";
import crypto from "node:crypto";
import { queue } from "./queue.js";

const app = express();
app.use(express.json());

const APP_SECRET = process.env.META_APP_SECRET;
const VERIFY_TOKEN = process.env.META_VERIFY_TOKEN;

app.get("/webhooks/meta", (req, res) => {
  if (req.query["hub.mode"] === "subscribe") {
    return res.status(200).send(req.query["hub.challenge"]);
  }
  res.sendStatus(400);
});

function isValidSignature(req) {
  const header = req.get("x-hub-signature-256") || "";
  const expected =
    "sha256=" +
    crypto
      .createHmac("sha256", APP_SECRET)
      .update(JSON.stringify(req.body))
      .digest("hex");
  return header === expected;
}

app.post("/webhooks/meta", async (req, res) => {
  if (!isValidSignature(req)) return res.sendStatus(401);

  res.sendStatus(200);

  for (const entry of req.body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;

      for (const message of value.messages ?? []) {
        if (message.type !== "text") continue;
        queue
          .publish("inbound-message", {
            from: message.from,
            text: message.text.body,
            phoneNumberId: value.metadata.phone_number_id,
          })
          .catch((err) => console.error("publish failed", err));
      }

      for (const status of value.statuses ?? []) {
        if (status.status === "failed") {
          console.warn("message failed", status.id);
        }
      }
    }
  }
});

app.listen(3000);
```

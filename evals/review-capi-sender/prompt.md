---
description: "Events Manager shows our 'Qualified' lead conversions at 2-6x the number in our"
tags: [code-review]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Events Manager shows our 'Qualified' lead conversions at 2-6x the number in our CRM, some stage changes never show up, and after a weekend outage nothing was sent for hours. This sender runs every minute, sometimes on several instances. Review it.

`examples/capi-sender/sender.js`:

```javascript
// Sends CRM lead-stage changes to Meta (Conversions API, Conversion Leads).
// Runs every minute from a scheduler; several instances may run at once.
// Answer key in README.md.

import crypto from "node:crypto";
import { db } from "./db.js";

const sha256 = (v) => crypto.createHash("sha256").update(String(v)).digest("hex");

export async function sweep() {
  const cursor = await db.cursor.get("capi");

  const changes = await db.query(
    `SELECT * FROM stage_changes WHERE created_at > $1 ORDER BY created_at LIMIT 5000`,
    [cursor]
  );
  if (changes.length === 0) return;

  const pending = changes.filter((c) => !c.sent_at);

  const events = pending.map((c) => ({
    event_name: c.stage_name,
    event_time: Math.floor(new Date(c.created_at).getTime() / 1000),
    action_source: "system_generated",
    user_data: {
      lead_id: sha256(c.lead_id),
      em: [sha256(c.email)],
      ph: [sha256(c.phone)],
    },
    custom_data: {
      event_source: "crm",
      lead_event_source: "Our CRM",
    },
  }));

  const res = await fetch(
    `https://graph.facebook.com/v27.0/${process.env.META_DATASET_ID}/events` +
      `?access_token=${process.env.META_CAPI_TOKEN}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: events,
        test_event_code: process.env.META_TEST_EVENT_CODE,
      }),
    }
  );

  if (!res.ok) {
    console.error("CAPI failed", await res.text());
    return;
  }

  for (const c of pending) {
    await db.query(`UPDATE stage_changes SET sent_at = now() WHERE id = $1`, [c.id]);
  }
  await db.cursor.set("capi", changes[changes.length - 1].created_at);
}
```

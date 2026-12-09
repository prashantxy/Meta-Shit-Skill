---
description: "Sends work but replies and button taps never arrive"
tags: [use-case, whatsapp, routing]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Our WhatsApp order-confirmation template sends fine and we even get read receipts, but when customers tap the Confirm button or reply, our webhook never receives anything. What's going on?

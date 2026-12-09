---
description: "Messenger send fails after tag retirement"
tags: [use-case, messenger]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Our order-update messages on Messenger started failing with error code 100. We send them outside the 24-hour window using the POST_PURCHASE_UPDATE message tag. Nothing changed in our code.

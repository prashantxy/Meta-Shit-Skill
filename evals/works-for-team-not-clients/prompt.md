---
description: "Access-level failure for real clients"
tags: [use-case, app-review, instagram]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Our Instagram DM integration works perfectly on our own test accounts. For real client accounts, API calls fail with error 10 or 200 and webhooks never arrive. What should we check?

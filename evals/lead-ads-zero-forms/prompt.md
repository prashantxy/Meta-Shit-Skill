---
description: "Lead Ads connect lists 0 forms; leads_retrieval missing from the login config wizard"
tags: [use-case, lead-ads]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

We're adding direct Meta Lead Ads to our CRM. When I made the Facebook Login for Business configuration, `leads_retrieval` wasn't in the permissions list, so I left it out. Now the Connect popup works and the user picks their Page, but every Page shows 0 lead forms. What's wrong?

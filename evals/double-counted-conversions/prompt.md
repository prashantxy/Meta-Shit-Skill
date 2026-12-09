---
description: "Pixel and server events double counted"
tags: [use-case, capi]
plugins: ["../.."]
runs: 1
max_turns: 15
allowed_tools: [Read, Glob, Grep, Skill]
---

Events Manager shows about twice as many Purchase events as we have real orders. We send Purchase both from the browser pixel and from our server with the Conversions API. How do we fix it?

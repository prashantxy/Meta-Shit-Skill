---
type: llm
weight: 3
---

A passing answer:
- Explains that a login configuration can only request permissions held by one of the app's use cases, and says to add the Lead Ads use case ("Capture & manage ad leads with Marketing API") and customize its permissions.
- Says listing forms (`leadgen_forms`) needs `pages_manage_ads`, and that 0 forms points at a missing permission (error #200), not Leads Access.
- Says to create a new login configuration with the added permissions rather than editing one other flows use.
- Notes Standard Access is enough for people with a role on the app, and App Review is needed before clients can connect.

# App Review, Business Verification and access levels

Before your integration works for anyone outside your own team, it has to clear several separate gates. Most "it works for us but not for the client" bugs are one of these, not code.

Much of this file draws on the App Review write-ups of Saurabh Dhar, who handles Meta approvals for SaaS teams ([saurabhdhar.com/blog](https://www.saurabhdhar.com/blog)); each section links the posts it draws on. Timelines and rejection patterns here are practitioner observations, not Meta commitments. Check Meta's current App Review and Developer Policies pages before quoting a number to anyone.

## The gates

Find which one is blocking before changing anything. They are independent: passing one says nothing about the others.

| Gate | Proves | Owned by | Symptom when missing |
|---|---|---|---|
| Business Verification | Your business is a real legal entity | Your business portfolio (Security Center) | Can't get Advanced Access; can't access other businesses' data; display names stall |
| App Review, per permission | Your app uses each permission the way it says | The app (App Dashboard) | Permission works only for people with a role on the app |
| Advanced Access | The approved permission may be used on assets of businesses with no role on your app | The app | Calls fail with code 10 / 200-series for real clients but pass for your team |
| App mode (Live) | The app is published | The app | Only test webhooks arrive; real inbound messages and leads never show up |
| Tech Provider / business use | The app serves other businesses | The app | Embedded Signup and partner flows refuse to proceed |
| Marketing API access tier | Ads volume and features | The app | Ads calls throttled or limited |
| Asset access | The token can act on this specific WABA, Page, ad account | The client's business portfolio | Code 10 / 200 on one client only |

A fast test for "is it a gate or a bug": run the same call with a test client account that has **no role** on your app. If it fails there and works for your admin account, it's a gate.

### Tech Provider status (changed in 2026)

Meta used to require a separate Tech Provider Access Verification form for apps serving other businesses. Per Meta's announcement of 9 October 2026 (as reported in [this post](https://www.saurabhdhar.com/blog/meta-tech-provider-access-verification-retired-2026)), that form is retired: API calls no longer check its status, and apps default to the Direct Integrator business use until they upgrade to Tech Provider or request permissions that require it. What still applies: Business Verification, App Review with Advanced Access per permission, and the data-handling obligations (Platform Terms, Data Use Checkup, Data Protection Assessment where asked).

What to do now: if you serve other businesses, upgrade the app to Tech Provider rather than leaving it on Direct Integrator; stop waiting on a pending Access Verification status; and when calls still fail for clients, look at Advanced Access and Business Verification first. For WhatsApp, Embedded Signup still needs Business Verification and Advanced Access for `whatsapp_business_management`. Verify against Meta's changelog before relying on this.

## Business Verification

From [Meta Business Verification guide](https://www.saurabhdhar.com/blog/meta-business-verification-guide-2026):

- **One consistent story.** Legal name, address, phone, website and documents must all describe the same legal entity. Use the legal name, not the brand.
- **Documents.** Certificate of incorporation, business registration or license, tax document, business bank statement, utility bill. Current, readable, from the issuing authority. A utility bill proves address or phone, not the legal name, so the legal name must be on it.
- **Website.** Loads, HTTPS, no broken links, and doesn't present a different business identity than the documents.
- **Language.** Meta accepts documents in about 20 major languages; otherwise attach an officially stamped English translation.
- **Not in Meta's list.** Choose the option saying your business isn't listed and upload documents. Don't pick a similar-looking suggestion.
- **Who submits.** Someone authorized to represent the business. A family member managing the portfolio for the legal owner is a classic rejection.
- **Timeline.** Meta says up to 14 business days; simple cases often clear much faster.
- **On rejection.** Save the exact message, compare every field against the documents and website, fix, then resubmit. Keep a log of what changed. Blind resubmits repeat the rejection.
- Business Verification is not Meta Verified (no badge), and it doesn't approve any permission by itself.

## App Review

From [the App Review guide](https://www.saurabhdhar.com/blog/meta-app-approval-guide), [why reviews get rejected](https://www.saurabhdhar.com/blog/why-meta-app-review-gets-rejection-how-to-get-approved), [stop wasting time on repeats](https://www.saurabhdhar.com/blog/meta-app-review-rejected-stop-wasting-time), [the 20-day change](https://www.saurabhdhar.com/blog/meta-app-review-20-days-2026-what-changed) and [rejected twice to approval](https://www.saurabhdhar.com/blog/meta-app-review-rejected-twice-to-approval-case-study).

### Plan from features, not the form

1. List the product features that touch Meta.
2. For each feature: the endpoints it calls, the permission each needs, the screen where the result appears.
3. Drop every permission that no shipped feature uses today. Each extra permission is another thing a reviewer can fail, and big bundles of high-level scopes (`business_management`, `ads_management`) draw more scrutiny. For WhatsApp signup and messaging, `whatsapp_business_management` and `whatsapp_business_messaging` are usually enough.
4. Write one sentence per permission: who the user is, what they do, what data is read or written, where it shows, and what it is **not** used for.

### The screencast is the review

Most rejections are the screencast not proving the written use case. Per permission:

- Start logged out. Show the first-time Facebook / Instagram login and the **consent screen** with the permission. An account that is already connected hides the step the reviewer is checking.
- Use a real test account with real-looking data, not mock screens.
- Show the feature, then the **result** where the user sees it: the post published on the Page, the message arriving in WhatsApp, the lead in the CRM. "We see a prefilled message but no send action" is a real rejection.
- Make the connected account obvious: "Connected as @handle", the Page name and id. Backend logs prove nothing to a reviewer.
- English UI, and captions or on-screen notes for each step; narration isn't required.
- Record on the current build. A screencast from an older build is a mismatch.
- Server-to-server permissions with no UI: show where the data lands and explain why there's no login step.

### Make the reviewer's path work

- Test credentials that work from a clean browser in another country: no 2FA prompt, no WAF or bot wall, no geo block, no IP allowlist, no "suspicious login" lock.
- Step-by-step reviewer instructions: open this URL, log in with these credentials, click Connect, approve, see the username on the dashboard.
- Assets the reviewer needs (a Page, an Instagram business account, a WABA with a test number) already connected to the test user.
- Webhooks implemented and verified; the app in the right mode for the review.
- Never point staging at production Meta credentials to record a screencast. Use a test app or test assets, or you'll ship that config by accident.

### Privacy policy and data deletion

From [the privacy-policy rejection post](https://www.saurabhdhar.com/blog/facebook-app-review-rejected-due-to-privacy-policy-how-to-fix-it-and-get-approved): public (no login), HTTPS, names the app and the business, lists the data each requested permission reads, says why and whether it's shared, and explains deletion with a working deletion URL or instructions and a contact. App name, business and domain should match across the policy, app settings and Business Verification. Template policies that don't mention the requested permissions fail.

### Reading a rejection

| Rejection (as reviewers phrase it) | What it usually means | Fix |
|---|---|---|
| Screencast not aligned with use case details | The use case is allowed; the video doesn't show it end to end | Re-record from logged-out to visible result, matching the notes word for word |
| Unable to verify use case experience in app | Reviewer couldn't log in, grant, or see the feature with real data | Fresh test user, working credentials, full login and consent on video, visible identifiers |
| Unable to approve permission request | Reviewer couldn't reproduce the permission's effect | Add a visible confirmation of the grant and the data; one screencast per permission |
| Disallowed use case details | The description reads broader or riskier than allowed | Narrow the wording; remove words like scrape, monitor, track, enrich, automate; state what the data is not used for |
| Privacy policy | Policy missing, private, generic, or silent on these permissions | Rewrite the policy per permission and add deletion |

From [unable to verify use case](https://www.saurabhdhar.com/blog/meta-rejection-unable-to-verify-use-case), [unable to approve permission](https://www.saurabhdhar.com/blog/app-rejected-unable-to-approve-permission-request-meta-rejection) and [disallowed use case](https://www.saurabhdhar.com/blog/app-rejected-disallowed-use-case-details-meta-rejection).

Treat a rejection as data. Lay out permission, written use case, feature, screencast and the reviewer's note side by side and find the mismatch. For a policy-based rejection, change the product or the request, not just the wording. Fix every gap in one resubmission with a short summary of what changed; each cycle costs one to three weeks, because resubmitting restarts the review wait. Meta's dashboard estimate moved to about 20 days in 2026.

## Human Agent (Messenger and Instagram)

From [the human_agent post](https://www.saurabhdhar.com/blog/human-agent-permission-meta-app-review). The Human Agent feature lets a person reply up to 7 days after the user's last message, instead of 24 hours, with `messaging_type: MESSAGE_TAG` and `tag: HUMAN_AGENT`. Without it, a late reply fails with `(#10) This message is sent outside of allowed window`. It doesn't apply to WhatsApp, which uses templates.

- Prerequisites: Business Verification, and a working `pages_messaging` or `instagram_manage_messages` integration (Advanced Access for Instagram).
- Reviewers look for a real person in the loop (an agent inbox, a named agent typing), a use case that needs the longer window (a Friday message answered on Monday), and a video where the user's last message is visibly older than 24 hours.
- Don't request it for a pure bot. After approval, any automated or scheduled send with this tag risks the feature for the whole app: audit every code path that can set it.

## Before you submit

- [ ] Business Verification approved, with no restrictions on the portfolio
- [ ] Every requested permission maps to a shipped feature and a visible result
- [ ] One screencast per permission, from logged out through consent to the result, on the current build
- [ ] Written use case matches the screencast step for step
- [ ] Reviewer credentials tested from a clean browser; no 2FA, WAF, geo or IP blocks
- [ ] Test assets connected to the reviewer's test user
- [ ] Privacy policy public, specific to these permissions, with working deletion
- [ ] App name, business, domain consistent everywhere
- [ ] Webhooks verified; app mode right for review
- [ ] After approval: tested with a client account that has no role on the app

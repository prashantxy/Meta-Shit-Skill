# Meta-Shit-Skill

A skill for Claude Code, Codex and other coding agents that makes them debug and build Meta Business Platform integrations like an engineer who has already been burned by them: WhatsApp Cloud API, Embedded Signup, Instagram and Messenger, Lead Ads, Click-to-WhatsApp ads, the Conversions API (CAPI), and getting through App Review and Business Verification.

It's built from failure patterns that show up again and again in production Meta integrations: connect flows failing silently for weeks, button replies going to another provider because of conversation routing, sends blocked by a display name that looks approved but isn't, conversions counted several times by overlapping senders. Each one is a check the agent runs before it touches your code.

## Install

For Claude Code, install it as a plugin:

```bash
claude plugin marketplace add prashantxy/Meta-Shit-Skill
claude plugin install meta-business@prashantxy
```

Add `--scope project` to the install to turn it on for everyone in a project (commit `.claude/settings.json`), or `--scope local` for just you in one project. Then start a new session, or run `/reload-plugins`.

To copy it by hand instead:

```bash
git clone https://github.com/prashantxy/Meta-Shit-Skill
mkdir -p ~/.claude/skills && cp -r Meta-Shit-Skill/skills/meta-business ~/.claude/skills/
```

For Codex:

```
$skill-installer install https://github.com/prashantxy/Meta-Shit-Skill/tree/main/skills/meta-business
```

Or copy `skills/meta-business` into `~/.agents/skills/` (or `.agents/skills/` in one project).

For Google Antigravity, copy it into `~/.gemini/config/skills/`.

## Use

Type `/meta-business` with the problem, or just describe it and the agent picks the skill up:

```
/meta-business WhatsApp sends fail with 131037 for one client
/meta-business our webhook never gets button replies but sends work
/meta-business review our Lead Ads webhook and CAPI sender
why does the Facebook connect popup land on the home page?
our instagram_business_basic review was rejected twice, what's wrong?
```

## What it does

- **Intake.** Asks for the surface, environment, app ids, the exact Graph error and the asset ids before guessing.
- **Triage.** Maps the symptom to likely causes in the order worth checking, Meta-side settings first.
- **Verify on Meta's side.** Reads live state with Graph API calls (subscriptions, `name_status`, token scopes) instead of rereading code.
- **Fix and prove.** Smallest change that removes the cause, plus the check or metric that would have caught it.
- **Merchant guides.** When the fix lives in the merchant's Business Manager, writes them plain steps.

## What's inside

| File | Covers |
|---|---|
| [SKILL.md](skills/meta-business/SKILL.md) | The workflow, principles, what not to do, a build checklist |
| [triage.md](skills/meta-business/references/triage.md) | Symptom → causes → how to check |
| [whatsapp-connect.md](skills/meta-business/references/whatsapp-connect.md) | Embedded Signup, coexistence, the login popup, WABA subscription |
| [whatsapp-messaging.md](skills/meta-business/references/whatsapp-messaging.md) | Webhooks, conversation routing, display names, templates, rate limits |
| [instagram-messenger.md](skills/meta-business/references/instagram-messenger.md) | Page and Instagram tokens, messaging windows, HUMAN_AGENT, development mode |
| [app-review-and-verification.md](skills/meta-business/references/app-review-and-verification.md) | Business Verification, App Review, Advanced Access, Tech Provider, screencasts, rejections |
| [lead-ads.md](skills/meta-business/references/lead-ads.md) | Leadgen webhooks, Page subscriptions, Leads Access, sheet imports |
| [ads-and-capi.md](skills/meta-business/references/ads-and-capi.md) | CTWA ads, insights, campaign / CTWA / lead-quality CAPI, outbox |
| [config-and-security.md](skills/meta-business/references/config-and-security.md) | Apps per environment, drift, secrets, Graph versions, App Review, monitoring |
| [error-codes.md](skills/meta-business/references/error-codes.md) | Graph, login, rate-limit, WhatsApp, Messenger and Instagram error codes, and what to do |
| [client-guides.md](skills/meta-business/references/client-guides.md) | Writing fix-it steps for merchants |
| [meta-docs.md](skills/meta-business/references/meta-docs.md) | Index of Meta's official docs by topic, and how agents should read them |

An MCP server with Graph API diagnostics (read subscriptions, name status, token scopes, routing hints) is planned.

## Sources

Every reference was checked against Meta's official developer documentation in December 2026 and ends with links to the pages it relies on. Meta changes limits, prices and versions often; the skill tells the agent to re-check the official page whenever a fact decides the fix.

## Credits

The App Review, Business Verification and Human Agent material draws on the write-ups of [Saurabh Dhar](https://www.saurabhdhar.com/blog), paraphrased and linked from [app-review-and-verification.md](skills/meta-business/references/app-review-and-verification.md). Everything else comes from production incidents.

## Contributing

Hit a Meta issue this skill didn't know? Open a PR adding the symptom to `triage.md` and the details to the right reference. Keep it general: no app ids, tokens, client names or internal paths.

## License

[CC BY 4.0](LICENSE). Use it, change it and share it, including commercially, as long as you credit Prashant Dubey ([@prashantxy](https://github.com/prashantxy)) and link back to this repository.

# Writing guides for merchants

Many Meta problems are fixed in the merchant's own Business Manager, by the merchant. Your job is to find the cause and write steps a non-technical business admin can follow without a call.

## Shape

1. **What's wrong, in one sentence, in their words.** "Your WhatsApp number can't send messages yet because Meta hasn't approved its display name." Not "131037".
2. **Why.** One or two sentences. What Meta requires and what's missing in their account.
3. **Who has to do it.** The role needed (business portfolio admin, someone with two-factor authentication on, the person who owns the Facebook Page).
4. **Steps.** Numbered, each one screen. Use the labels Meta shows. Say what they should see when a step worked.
5. **What happens after.** How long Meta usually takes, what changes right away and what doesn't (for example, routing changes apply to new chats first).
6. **What to send back.** A screenshot of a specific screen, or a confirmation, so you can check.

## Rules

- No jargon: "WhatsApp account" not "WABA", "your number" not "phone number id", unless they need to paste the id into a support form.
- Dashboard labels change. Say where to go ("Business settings, then WhatsApp accounts") and what it's for, so they can find it if a label moved.
- Never ask for passwords, tokens or two-factor codes.
- If the last resort is Meta support, give them the exact ids to quote and a one-paragraph message to paste.
- Keep the internal diagnosis (logs, code, other clients) out of the guide.

## Example: display name not approved

> **Your number can't send messages yet**
>
> Meta has to approve the name shown on your WhatsApp number before it can send. Right now your name is saved but not approved, so every message is blocked.
>
> Someone who is an admin of your Meta business portfolio needs to do this:
>
> 1. Open WhatsApp Manager and pick your number. Under the name, check the status. It should say Approved. If it says In review or Rejected, continue.
> 2. If the name won't save and nothing happens, finish your business setup first: in WhatsApp Manager open Message campaigns and click Get started, and complete every step.
> 3. Complete business verification in Business settings → Security Center. Approval is much more likely after it.
> 4. Save the name again. It should change to In review.
>
> Meta usually reviews names within a few days. Send us a screenshot of the status once it says Approved and we'll test a message.

## Example: replies not arriving

> **Customer replies are going to another provider**
>
> Your WhatsApp number is connected to us and to another provider. Meta sends customer replies only to the one marked as primary, which is the other provider right now, so we can send but never see replies.
>
> A business admin with two-factor authentication on needs to open Business settings, go to WhatsApp accounts, choose your account, and set us as primary in conversation routing.
>
> New chats will reach us right away. Chats already open may still go to the other provider until they've been quiet for a while. If calls were routed there too, they move to us as well.

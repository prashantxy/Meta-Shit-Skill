# Example: Conversions API sender for lead stages

## Symptom

> Events Manager shows our "Qualified" conversions at 2–6 times the number in our CRM, some stage changes never show up at all, and after a weekend outage nothing was sent for hours.

## Try it

```
/meta-business review examples/capi-sender/sender.js — Meta counts our lead conversions several times and misses others
```

## What the skill should find

1. **No `event_id`.** Meta can't deduplicate retries or overlapping sends. Use a stable id per stage change (for example the row id).
2. **Overlapping sweeps send the same rows.** Several instances read the same unsent rows and send them. Claim rows atomically (`SELECT ... FOR UPDATE SKIP LOCKED`, or an `UPDATE ... RETURNING` claim) before sending.
3. **The cursor is on `created_at` alone.** Rows sharing a timestamp at the batch edge are skipped forever. Use `(created_at, id)`.
4. **`lead_id` is hashed.** Meta wants the raw 15–17 digit leadgen id as a number; hashed, every event fails to match (and an invalid `lead_id` gets the event rejected).
5. **Email and phone aren't normalized before hashing.** Trim and lowercase emails; phone as digits only with country code, no leading zeros. Missing values hash to `sha256("undefined")`.
6. **Stale events fail the whole batch.** After an outage, anything older than 7 days makes Meta reject the request, so nothing gets through and the cursor never moves. Filter old events; mark them skipped.
7. **Batches over 1,000 events are rejected.** `LIMIT 5000` can exceed the cap. Send in chunks of at most 1,000.
8. **`test_event_code` is sent whenever the env var is set.** If it's set in production, real events land in Test Events and don't count. Only send it from an explicit test action.
9. **No timeout and no retry limit.** A hanging request blocks the sweep; a permanently failing one retries forever. Add a timeout, a retry count, and a dead state.
10. **Token failures aren't handled.** On 190 or a permission error, pause sending and ask for a reconnect instead of retrying every minute.

References: [ads-and-capi.md](../../skills/meta-business/references/ads-and-capi.md).

# Docs Feedback For "Touching the Ledger"

I checked the current official Canton docs and your feedback is mostly directionally right. A few items are fully confirmed, while a couple of the validator-specific details still need to be treated as deployment-specific rather than universal.

## Confirmed

- `POST /api/validator/v0/admin/users` with `{ "name": "..." }` works on this validator and returns a `party_id`.
- `GET /api/ledger/v2/state/ledger-end` is the correct ledger-end method.
- The participant has package bytes that contain `TransferPreapproval`, `Splice.Wallet.TransferPreapproval`, `Holding`, and `TransferInstruction`.
- The workshop repo shows the useful distinction between `TransferPreapprovalProposal` and the final `TransferPreapproval` state.
- The repo also confirms that incoming CC can appear as a `Splice.AmuletTransferInstruction:AmuletTransferInstruction`.
- The live internal-party path for `TransferPreapprovalProposal` succeeds when `actAs` is the allocated party and `synchronizerId` is `global-domain::1220be58c29e65de40bf273be1dc2b266d43a9a002ea5b18955aeef7aac881bb471a`.
- A `Holding`-only ACS filter with `limit` works cleanly and currently returns an empty set for the allocated party.
- `v2` is the current JSON Ledger API version on Canton 3.x.
- `submit-and-wait` requires `commandId`, `userId`, `actAs`, `readAs`, and `commands`.
- Active contract queries use `activeAtOffset` and can be driven from the ledger end offset.
- Party management is under the Admin API in Canton 3.x, not the Ledger API.
- Token Standard factory choice execution uses an `ExerciseCommand` with a factory contract id, choice name, and choice arguments.

## Needs Careful Rewording

- The exact admin endpoint for allocating an internal party is not stated in the docs page I checked. Your `POST /v0/admin/users` result may be correct for that validator, but I would present it as "the working validator-specific endpoint" rather than a universal Canton REST path.
- The `TransferPreapproval` blocker is believable, but the docs page itself does not prove the exact package-qualified template id or the required create arguments. That part should be described as an environment/package mismatch until you confirm the deployed package registry on DevNet.
- The repo suggests that the CC receive path is a Token Standard transfer instruction flow, so the workshop should probably call that out explicitly instead of implying a legacy wallet-offer acceptance.

## Recommended Edit To Your Feedback

I would keep the core message, but soften the language around the two validator-specific blockers. The safest wording is:

- "The docs should name the exact admin endpoint used by this DevNet validator."
- "The docs should include the concrete package-qualified template id and create arguments for `TransferPreapproval`, or point to the registry lookup needed to resolve them."

That keeps your feedback accurate without over-claiming beyond what the public docs currently show.

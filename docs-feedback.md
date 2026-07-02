# Docs Feedback For "Touching the Ledger"

Ran through the official Canton docs and compared notes. Most of your feedback is on the money. A few things are solidly confirmed, a couple are specific to this DevNet setup and shouldn't be presented as universal.

## Confirmed

- `POST /api/validator/v0/admin/users` with `{ "name": "..." }` works here and gives back a `party_id`.
- `GET /api/ledger/v2/state/ledger-end` is the right endpoint for ledger end.
- The participant has packages for `TransferPreapproval`, `Splice.Wallet.TransferPreapproval`, `Holding`, and `TransferInstruction`.
- The workshop repo makes the distinction between `TransferPreapprovalProposal` and the final `TransferPreapproval` state — useful.
- Incoming CC can show up as a `Splice.AmuletTransferInstruction:AmuletTransferInstruction`.
- The internal-party path for `TransferPreapprovalProposal` works when `actAs` is the allocated party and `synchronizerId` is `global-domain::1220be58c29e65de40bf273be1dc2b266d43a9a002ea5b18955aeef7aac881bb471a`.
- A `Holding`-only ACS filter with `limit` works fine, currently returns empty for the allocated party.
- `v2` is the current JSON Ledger API version on Canton 3.x.
- `submit-and-wait` needs `commandId`, `userId`, `actAs`, `readAs`, and `commands`.
- Active contract queries use `activeAtOffset` and can be derived from the ledger end offset.
- Party management lives under the Admin API on Canton 3.x, not the Ledger API.
- Token Standard factory choices use an `ExerciseCommand` with a factory contract id, choice name, and choice args.

## Needs Careful Rewording

- The docs I checked don't mention the exact admin endpoint for allocating an internal party. Your `POST /v0/admin/users` might be right for this validator, but it's better to frame it as "this is what works on our DevNet" rather than a general Canton REST path.
- The `TransferPreapproval` issue is plausible, but the docs don't confirm the exact package template id or the create arguments needed. That should be called out as an environment mismatch until you verify the deployed package registry on DevNet.
- The repo shows CCs arriving via the Token Standard transfer instruction flow, so the workshop should say that explicitly instead of hinting at the old wallet-offer flow.

## Recommended Edit

The core feedback is worth keeping, just needs to be less definitive about the two validator-specific parts. Something like:

- "The docs should name the actual admin endpoint this DevNet validator uses."
- "The docs should include the concrete package-qualified template id and create arguments for `TransferPreapproval`, or at least point to the registry lookup to resolve them."

Same point, just doesn't overclaim beyond what the public docs actually say.

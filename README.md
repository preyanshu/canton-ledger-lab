# Touching the Ledger

A small Canton low-level lab that keeps the API shapes close at hand while leaving the environment-specific pieces configurable.

## What is in here

- JWT auth against the validator IdP
- Admin user / party allocation helpers
- Ledger end lookup
- Ledger API submit-and-wait request helpers
- ACS query helpers
- Admin topology generate / submit helpers
- Token Standard factory request scaffolding
- A docs-feedback note that separates confirmed facts from assumptions

## Quick start

```bash
node src/cli.mjs docs
```

Set these environment variables for real calls:

- `CANTON_IDP_BASE_URL`
- `CANTON_CLIENT_ID`
- `CANTON_CLIENT_SECRET`
- `CANTON_LEDGER_BASE_URL`
- `CANTON_ADMIN_BASE_URL`
- `CANTON_USER_ID`
- `CANTON_PARTY_HINT`
- `CANTON_TOPOLOGY_PUBLIC_KEY`
- `CANTON_TOPOLOGY_SYNCHRONIZER`
- `CANTON_SIGNED_TOPOLOGY_TXS_JSON`
- `CANTON_ACTIVE_AT_OFFSET`
- `CANTON_FACTORY_CONTRACT_ID`
- `CANTON_FACTORY_TEMPLATE_ID`
- `CANTON_FACTORY_CHOICE`
- `CANTON_FACTORY_CHOICE_ARGUMENT`
- `CANTON_DISCLOSED_CONTRACTS_JSON`

## Notes

This project is intentionally conservative. The validator-specific admin path for party allocation and the exact preapproval contract shape can vary by deployment, so the CLI lets you supply those values instead of hardcoding the lab into one node shape.

Live validator notes discovered while wiring the flow:

- `POST /api/validator/v0/admin/users` accepts `{ "name": "..." }` and returns the created `party_id`.
- `POST /api/validator/v0/admin/external-party/topology/generate` expects `party_hint`, `public_key`, and `synchronizer`.
- `POST /api/validator/v0/admin/external-party/topology/submit` expects `public_key` and `signed_topology_txs`.
- `GET /api/ledger/v2/state/ledger-end` is the correct ledger-end call on this participant.

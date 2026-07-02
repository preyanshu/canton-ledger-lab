# Touching the Ledger

A small Canton low-level lab that keeps the API shapes close at hand while leaving the environment-specific pieces configurable.

## What is in here

- JWT auth against the validator IdP
- Party creation helpers
- Ledger end lookup
- Ledger API submit-and-wait request helpers
- ACS query helpers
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
- `CANTON_ACTIVE_AT_OFFSET`
- `CANTON_FACTORY_CONTRACT_ID`
- `CANTON_FACTORY_TEMPLATE_ID`
- `CANTON_FACTORY_CHOICE`
- `CANTON_FACTORY_CHOICE_ARGUMENT`
- `CANTON_DISCLOSED_CONTRACTS_JSON`

## Notes

This project is intentionally conservative. The validator-specific admin path for party allocation and the exact preapproval contract shape can vary by deployment, so the CLI lets you supply those values instead of hardcoding the lab into one node shape.

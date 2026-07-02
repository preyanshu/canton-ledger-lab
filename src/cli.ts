import { fetchAccessToken } from "./auth.js";
import {
  CantonClient,
  buildAcsPayload,
  buildAdminUserPayload,
  buildHoldingAcsPayload,
  buildFactoryExercisePayload,
  buildGenerateTopologyPayload,
  buildPreapprovalCreatePayload,
  buildPreapprovalSubmitRequest,
  buildSubmitTopologyPayload,
  buildTransferAcceptExercisePayload,
} from "./canton-client.js";
import { printJson } from "./http.js";
import fs from "node:fs/promises";

function env(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parseArgs(argv: string[]): { args: string[]; flags: Record<string, string | true> } {
  const args: string[] = [];
  const flags: Record<string, string | true> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const entry = argv[index];
    if (entry.startsWith("--")) {
      const key = entry.slice(2);
      const next = argv[index + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        index += 1;
      } else {
        flags[key] = true;
      }
    } else {
      args.push(entry);
    }
  }
  return { args, flags };
}

async function loadJsonFile(path: string): Promise<unknown> {
  const text = await fs.readFile(path, "utf8");
  return JSON.parse(text);
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  const { flags } = parseArgs(rest);

  if (!command || command === "docs") {
    printJson({
      project: "Touching the Ledger",
      commands: [
        "auth",
        "admin:user-create",
        "validator:user",
        "validator:dso",
        "party:create",
        "ledger:end",
        "ledger:submit",
        "ledger:acs",
        "ledger:acs-holding",
        "admin:topology-generate",
        "admin:topology-submit",
        "preapproval:create",
        "preapproval:submit",
        "token:accept",
        "token:factory",
      ],
      notes: [
        "Ledger API v2 is current on Canton 3.x.",
        "Party allocation is admin-side in Canton 3.x.",
        "submit-and-wait needs commandId, userId, actAs, readAs, and commands.",
      ],
    });
    return;
  }

  if (command === "auth") {
    const token = await fetchAccessToken({
      idpBaseUrl: requireEnv("CANTON_IDP_BASE_URL"),
      clientId: requireEnv("CANTON_CLIENT_ID"),
      clientSecret: requireEnv("CANTON_CLIENT_SECRET"),
    });
    printJson(token);
    return;
  }

  const token = env("CANTON_ACCESS_TOKEN");
  const client = new CantonClient({
    ledgerBaseUrl: requireEnv("CANTON_LEDGER_BASE_URL"),
    adminBaseUrl: env("CANTON_ADMIN_BASE_URL") || null,
    token,
    userId: env("CANTON_USER_ID", "ledger-api-user"),
  });

  if (command === "party:create") {
    const payload = buildAdminUserPayload({
      name: flags.name as string | undefined ?? requireEnv("CANTON_PARTY_HINT"),
    });
    const result = await client.createAdminUser(payload);
    printJson(result);
    return;
  }

  if (command === "validator:user") {
    const result = await client.getValidatorUser();
    printJson(result);
    return;
  }

  if (command === "validator:dso") {
    const result = await client.getDsoPartyId();
    printJson(result);
    return;
  }

  if (command === "admin:topology-generate") {
    const payload = buildGenerateTopologyPayload({
      publicKey: requireEnv("CANTON_TOPOLOGY_PUBLIC_KEY"),
      partyHint: (flags.hint as string | undefined) ?? requireEnv("CANTON_PARTY_HINT"),
      synchronizer: env("CANTON_TOPOLOGY_SYNCHRONIZER", "validator"),
    });
    const result = await client.generateExternalPartyTopology(payload);
    printJson(result);
    return;
  }

  if (command === "admin:topology-submit") {
    const request = buildSubmitTopologyPayload({
      publicKey: requireEnv("CANTON_TOPOLOGY_PUBLIC_KEY"),
      signedTopologyTxs: JSON.parse(requireEnv("CANTON_SIGNED_TOPOLOGY_TXS_JSON")),
    });
    const result = await client.submitExternalPartyTopology(request);
    printJson(result);
    return;
  }

  if (command === "ledger:submit") {
    const payloadPath = (flags.request as string | undefined) ?? requireEnv("CANTON_REQUEST_FILE");
    const request = (await loadJsonFile(payloadPath)) as Record<string, unknown>;
    if (!request.userId) {
      request.userId = client.userId;
    }
    const result = await client.submitAndWait(request);
    printJson(result);
    return;
  }

  if (command === "ledger:end") {
    const result = await client.ledgerEnd();
    printJson(result);
    return;
  }

  if (command === "ledger:acs") {
    const activeAtOffset = Number((flags.offset as string | undefined) ?? requireEnv("CANTON_ACTIVE_AT_OFFSET"));
    const payload = buildAcsPayload({ activeAtOffset });
    const result = await client.activeContracts(payload);
    printJson(result);
    return;
  }

  if (command === "ledger:acs-holding") {
    const payload = buildHoldingAcsPayload({
      activeAtOffset: Number((flags.offset as string | undefined) ?? requireEnv("CANTON_ACTIVE_AT_OFFSET")),
      partyId: (flags.party as string | undefined) ?? requireEnv("CANTON_PARTY_ID"),
      interfaceId: env(
        "CANTON_HOLDING_INTERFACE_ID",
        "#splice-api-token-holding-v1:Splice.Api.Token.HoldingV1:Holding",
      ),
    });
    const result = await client.activeContracts(payload);
    printJson(result);
    return;
  }

  if (command === "preapproval:create") {
    const request = buildPreapprovalCreatePayload({
      userId: env("CANTON_USER_ID", "ledger-api-user"),
      commandId: (flags.commandId as string | undefined) ?? `preapproval-${Date.now()}`,
      partyId: (flags.party as string | undefined) ?? requireEnv("CANTON_PARTY_ID"),
      synchronizerId: env("CANTON_SYNCHRONIZER_ID", "validator"),
      templateId: env(
        "CANTON_PREAPPROVAL_TEMPLATE_ID",
        "#splice-wallet:Splice.Wallet.TransferPreapproval:TransferPreapprovalProposal",
      ),
      createArguments: JSON.parse(requireEnv("CANTON_PREAPPROVAL_CREATE_ARGUMENTS_JSON")),
      readAs: env("CANTON_READ_AS_JSON") ? JSON.parse(env("CANTON_READ_AS_JSON")) : [],
      packageIdSelectionPreference: env("CANTON_PACKAGE_SELECTION_JSON")
        ? JSON.parse(env("CANTON_PACKAGE_SELECTION_JSON"))
        : [],
    });
    printJson(request);
    return;
  }

  if (command === "preapproval:submit") {
    const request = buildPreapprovalSubmitRequest({
      userId: env("CANTON_LEDGER_USER_ID", "validator-backend@clients"),
      commandId: (flags.commandId as string | undefined) ?? `preapproval-${Date.now()}`,
      partyId: (flags.party as string | undefined) ?? requireEnv("CANTON_PARTY_ID"),
      synchronizerId: env(
        "CANTON_SYNCHRONIZER_ID",
        "global-domain::1220be58c29e65de40bf273be1dc2b266d43a9a002ea5b18955aeef7aac881bb471a",
      ),
      templateId: env(
        "CANTON_PREAPPROVAL_TEMPLATE_ID",
        "#splice-wallet:Splice.Wallet.TransferPreapproval:TransferPreapprovalProposal",
      ),
      createArguments: JSON.parse(requireEnv("CANTON_PREAPPROVAL_CREATE_ARGUMENTS_JSON")),
      readAs: env("CANTON_READ_AS_JSON") ? JSON.parse(env("CANTON_READ_AS_JSON")) : [],
    });
    const result = await client.submitAndWait(request);
    printJson(result);
    return;
  }

  if (command === "token:accept") {
    const request = buildTransferAcceptExercisePayload({
      contractId: requireEnv("CANTON_TRANSFER_CONTRACT_ID"),
      templateId: env(
        "CANTON_TRANSFER_TEMPLATE_ID",
        "#splice-api-token-transfer-instruction-v1:Splice.Api.Token.TransferInstructionV1:TransferInstruction",
      ),
      interfaceId: env(
        "CANTON_TRANSFER_INTERFACE_ID",
        "#splice-api-token-transfer-instruction-v1:Splice.Api.Token.TransferInstructionV1:TransferInstruction",
      ),
      actorParty: (flags.party as string | undefined) ?? requireEnv("CANTON_PARTY_ID"),
      choiceArgument: JSON.parse(requireEnv("CANTON_TRANSFER_ACCEPT_CHOICE_ARGUMENT_JSON")),
      extraArgsContext: JSON.parse(requireEnv("CANTON_TRANSFER_ACCEPT_CONTEXT_JSON")),
      disclosedContracts: env("CANTON_DISCLOSED_CONTRACTS_JSON")
        ? JSON.parse(env("CANTON_DISCLOSED_CONTRACTS_JSON"))
        : [],
    });
    const result = await client.submitAndWait(request);
    printJson(result);
    return;
  }

  if (command === "token:factory") {
    const request = buildFactoryExercisePayload({
      userId: env("CANTON_USER_ID", "ledger-api-user"),
      commandId: (flags.commandId as string | undefined) ?? `factory-${Date.now()}`,
      actAs: [(flags.party as string | undefined) ?? requireEnv("CANTON_PARTY_ID")],
      readAs: env("CANTON_READ_AS_JSON") ? JSON.parse(env("CANTON_READ_AS_JSON")) : [],
      contractId: requireEnv("CANTON_FACTORY_CONTRACT_ID"),
      templateId: requireEnv("CANTON_FACTORY_TEMPLATE_ID"),
      choice: requireEnv("CANTON_FACTORY_CHOICE"),
      choiceArgument: JSON.parse(requireEnv("CANTON_FACTORY_CHOICE_ARGUMENT")),
      disclosedContracts: env("CANTON_DISCLOSED_CONTRACTS_JSON")
        ? JSON.parse(env("CANTON_DISCLOSED_CONTRACTS_JSON"))
        : [],
    });
    const result = await client.submitAndWait(request);
    printJson(result);
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error: Error & { body?: unknown }) => {
  const body = error?.body ? `\n${JSON.stringify(error.body, null, 2)}` : "";
  process.stderr.write(`${error.message}${body}\n`);
  process.exitCode = 1;
});

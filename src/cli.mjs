import { fetchAccessToken } from "./auth.mjs";
import {
  CantonClient,
  buildAcsPayload,
  buildAdminUserPayload,
  buildFactoryExercisePayload,
  buildGenerateTopologyPayload,
  buildSubmitTopologyPayload,
} from "./canton-client.mjs";
import { printJson } from "./http.mjs";
import fs from "node:fs/promises";

function env(name, fallback = "") {
  return process.env[name] ?? fallback;
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parseArgs(argv) {
  const args = [];
  const flags = {};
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

async function loadJsonFile(path) {
  const text = await fs.readFile(path, "utf8");
  return JSON.parse(text);
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const { flags } = parseArgs(rest);

  if (!command || command === "docs") {
    printJson({
      project: "Touching the Ledger",
      commands: [
        "auth",
        "admin:user-create",
        "party:create",
        "ledger:end",
        "ledger:submit",
        "ledger:acs",
        "admin:topology-generate",
        "admin:topology-submit",
        "token:factory"
      ],
      notes: [
        "Ledger API v2 is current on Canton 3.x.",
        "Party allocation is admin-side in Canton 3.x.",
        "submit-and-wait needs commandId, userId, actAs, readAs, and commands."
      ]
    });
    return;
  }

  if (command === "auth") {
    const token = await fetchAccessToken({
      idpBaseUrl: requireEnv("CANTON_IDP_BASE_URL"),
      clientId: requireEnv("CANTON_CLIENT_ID"),
      clientSecret: requireEnv("CANTON_CLIENT_SECRET")
    });
    printJson(token);
    return;
  }

  const token = env("CANTON_ACCESS_TOKEN");
  const client = new CantonClient({
    ledgerBaseUrl: requireEnv("CANTON_LEDGER_BASE_URL"),
    adminBaseUrl: env("CANTON_ADMIN_BASE_URL"),
    token,
    userId: env("CANTON_USER_ID", "ledger-api-user")
  });

  if (command === "party:create") {
    const payload = buildAdminUserPayload({
      name: flags.name ?? requireEnv("CANTON_PARTY_HINT")
    });
    const result = await client.createAdminUser(payload);
    printJson(result);
    return;
  }

  if (command === "admin:topology-generate") {
    const payload = buildGenerateTopologyPayload({
      publicKey: requireEnv("CANTON_TOPOLOGY_PUBLIC_KEY"),
      partyHint: flags.hint ?? requireEnv("CANTON_PARTY_HINT"),
      synchronizer: env("CANTON_TOPOLOGY_SYNCHRONIZER", "validator")
    });
    const result = await client.generateExternalPartyTopology(payload);
    printJson(result);
    return;
  }

  if (command === "admin:topology-submit") {
    const request = buildSubmitTopologyPayload({
      publicKey: requireEnv("CANTON_TOPOLOGY_PUBLIC_KEY"),
      signedTopologyTxs: JSON.parse(requireEnv("CANTON_SIGNED_TOPOLOGY_TXS_JSON"))
    });
    const result = await client.submitExternalPartyTopology(request);
    printJson(result);
    return;
  }

  if (command === "ledger:submit") {
    const payloadPath = flags.request ?? requireEnv("CANTON_REQUEST_FILE");
    const request = await loadJsonFile(payloadPath);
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
    const activeAtOffset = Number(flags.offset ?? requireEnv("CANTON_ACTIVE_AT_OFFSET"));
    const payload = buildAcsPayload({ activeAtOffset });
    const result = await client.activeContracts(payload);
    printJson(result);
    return;
  }

  if (command === "token:factory") {
    const request = buildFactoryExercisePayload({
      contractId: requireEnv("CANTON_FACTORY_CONTRACT_ID"),
      templateId: requireEnv("CANTON_FACTORY_TEMPLATE_ID"),
      choice: requireEnv("CANTON_FACTORY_CHOICE"),
      choiceArgument: JSON.parse(requireEnv("CANTON_FACTORY_CHOICE_ARGUMENT")),
      disclosedContracts: env("CANTON_DISCLOSED_CONTRACTS_JSON")
        ? JSON.parse(env("CANTON_DISCLOSED_CONTRACTS_JSON"))
        : []
    });
    printJson(request);
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error) => {
  const body = error?.body ? `\n${JSON.stringify(error.body, null, 2)}` : "";
  process.stderr.write(`${error.message}${body}\n`);
  process.exitCode = 1;
});

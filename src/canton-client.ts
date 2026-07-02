import { requestJson } from "./http.js";
import { randomUUID } from "node:crypto";

function trimBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/$/, "");
}

interface CantonClientOptions {
  ledgerBaseUrl: string;
  adminBaseUrl: string | null;
  token: string;
  userId?: string;
}

export class CantonClient {
  ledgerBaseUrl: string;
  adminBaseUrl: string | null;
  token: string;
  userId: string;

  constructor({ ledgerBaseUrl, adminBaseUrl, token, userId = "ledger-api-user" }: CantonClientOptions) {
    this.ledgerBaseUrl = trimBaseUrl(ledgerBaseUrl);
    this.adminBaseUrl = adminBaseUrl ? trimBaseUrl(adminBaseUrl) : null;
    this.token = token;
    this.userId = userId;
  }

  async createParty({ url, payload }: { url: string; payload: unknown }): Promise<unknown> {
    return requestJson(url, {
      method: "POST",
      token: this.token,
      body: payload,
    });
  }

  async createAdminUser(payload: unknown): Promise<unknown> {
    return requestJson(`${this.adminBaseUrl}/v0/admin/users`, {
      method: "POST",
      token: this.token,
      body: payload,
    });
  }

  async getValidatorUser(): Promise<unknown> {
    return requestJson(`${this.adminBaseUrl}/v0/validator-user`, {
      method: "GET",
      token: this.token,
    });
  }

  async getDsoPartyId(): Promise<unknown> {
    return requestJson(`${this.adminBaseUrl}/v0/scan-proxy/dso-party-id`, {
      method: "GET",
      token: this.token,
    });
  }

  async generateExternalPartyTopology(payload: unknown): Promise<unknown> {
    return requestJson(`${this.adminBaseUrl}/v0/admin/external-party/topology/generate`, {
      method: "POST",
      token: this.token,
      body: payload,
    });
  }

  async submitExternalPartyTopology(payload: unknown): Promise<unknown> {
    return requestJson(`${this.adminBaseUrl}/v0/admin/external-party/topology/submit`, {
      method: "POST",
      token: this.token,
      body: payload,
    });
  }

  async submitAndWait(payload: unknown): Promise<unknown> {
    return requestJson(`${this.ledgerBaseUrl}/v2/commands/submit-and-wait`, {
      method: "POST",
      token: this.token,
      body: payload,
    });
  }

  async ledgerEnd(): Promise<unknown> {
    return requestJson(`${this.ledgerBaseUrl}/v2/state/ledger-end`, {
      method: "GET",
      token: this.token,
    });
  }

  async activeContracts(payload: unknown): Promise<unknown> {
    return requestJson(`${this.ledgerBaseUrl}/v2/state/active-contracts`, {
      method: "POST",
      token: this.token,
      body: payload,
    });
  }
}

interface CreatePartyPayload {
  partyIdHint: string;
  identityProviderId?: string;
}

export function buildCreatePartyPayload({
  partyIdHint,
  identityProviderId = "",
}: CreatePartyPayload): Record<string, unknown> {
  return { partyIdHint, identityProviderId };
}

interface SubmitAndWaitPayload {
  commandId: string;
  userId: string;
  actAs: string[];
  readAs?: string[];
  commands: unknown[];
}

export function buildSubmitAndWaitPayload({
  commandId,
  userId,
  actAs,
  readAs = [],
  commands,
}: SubmitAndWaitPayload): Record<string, unknown> {
  return {
    commandId,
    userId,
    actAs,
    readAs,
    commands,
  };
}

interface AcsPayload {
  activeAtOffset: number;
  verbose?: boolean;
  includeCreatedEventBlob?: boolean;
}

export function buildAcsPayload({
  activeAtOffset,
  verbose = false,
  includeCreatedEventBlob = true,
}: AcsPayload): Record<string, unknown> {
  return {
    eventFormat: {
      filtersByParty: {},
      filtersForAnyParty: {
        cumulative: [
          {
            identifierFilter: {
              WildcardFilter: {
                value: {
                  includeCreatedEventBlob,
                },
              },
            },
          },
        ],
      },
      verbose,
    },
    verbose,
    activeAtOffset,
  };
}

interface HoldingAcsPayload {
  activeAtOffset: number;
  partyId: string;
  interfaceId: string;
  verbose?: boolean;
}

export function buildHoldingAcsPayload({
  activeAtOffset,
  partyId,
  interfaceId,
  verbose = true,
}: HoldingAcsPayload): Record<string, unknown> {
  return {
    activeAtOffset,
    filter: {
      filtersByParty: {
        [partyId]: {
          cumulative: [
            {
              identifierFilter: {
                InterfaceFilter: {
                  value: {
                    interfaceId,
                    includeInterfaceView: true,
                    includeCreatedEventBlob: false,
                  },
                },
              },
            },
          ],
        },
      },
      filtersForAnyParty: {
        cumulative: [
          {
            identifierFilter: {
              WildcardFilter: {
                value: {
                  includeCreatedEventBlob: false,
                },
              },
            },
          },
        ],
      },
    },
  };
}

interface AdminUserPayload {
  name: string;
}

export function buildAdminUserPayload({ name }: AdminUserPayload): Record<string, unknown> {
  return { name };
}

interface GenerateTopologyPayload {
  publicKey: string;
  partyHint: string;
  synchronizer: string;
}

export function buildGenerateTopologyPayload({
  publicKey,
  partyHint,
  synchronizer,
}: GenerateTopologyPayload): Record<string, unknown> {
  return {
    public_key: publicKey,
    party_hint: partyHint,
    synchronizer,
  };
}

interface SubmitTopologyPayload {
  publicKey: string;
  signedTopologyTxs: unknown;
}

export function buildSubmitTopologyPayload({
  publicKey,
  signedTopologyTxs,
}: SubmitTopologyPayload): Record<string, unknown> {
  return {
    public_key: publicKey,
    signed_topology_txs: signedTopologyTxs,
  };
}

interface FactoryExercisePayload {
  userId: string;
  commandId: string;
  actAs: string[];
  readAs?: string[];
  contractId: string;
  templateId: string;
  choice: string;
  choiceArgument: unknown;
  disclosedContracts?: unknown[];
}

export function buildFactoryExercisePayload({
  userId,
  commandId,
  actAs,
  readAs = [],
  contractId,
  templateId,
  choice,
  choiceArgument,
  disclosedContracts = [],
}: FactoryExercisePayload): Record<string, unknown> {
  return {
    userId,
    commandId,
    actAs,
    readAs,
    commands: [
      {
        ExerciseCommand: {
          contractId,
          templateId,
          choice,
          choiceArgument,
        },
      },
    ],
    disclosedContracts,
  };
}

interface PreapprovalCreatePayload {
  userId: string;
  commandId: string;
  partyId: string;
  synchronizerId: string;
  templateId: string;
  createArguments: unknown;
  readAs?: string[];
  packageIdSelectionPreference?: unknown[];
}

export function buildPreapprovalCreatePayload({
  userId,
  commandId,
  partyId,
  synchronizerId,
  templateId,
  createArguments,
  readAs = [],
  packageIdSelectionPreference = [],
}: PreapprovalCreatePayload): Record<string, unknown> {
  return {
    userId,
    commandId,
    actAs: [partyId],
    readAs,
    synchronizerId,
    verboseHashing: false,
    packageIdSelectionPreference,
    commands: [
      {
        CreateCommand: {
          templateId,
          createArguments,
        },
      },
    ],
  };
}

export function buildPreapprovalSubmitRequest(
  params: PreapprovalCreatePayload,
): Record<string, unknown> {
  return buildPreapprovalCreatePayload(params);
}

interface TransferAcceptExercisePayload {
  contractId: string;
  templateId: string;
  interfaceId: string;
  actorParty: string;
  choiceArgument: unknown;
  extraArgsContext: unknown;
  disclosedContracts?: unknown[];
}

export function buildTransferAcceptExercisePayload({
  contractId,
  templateId,
  interfaceId,
  actorParty,
  choiceArgument,
  extraArgsContext,
  disclosedContracts = [],
}: TransferAcceptExercisePayload): Record<string, unknown> {
  return {
    userId: actorParty,
    commandId: `accept-${randomUUID()}`,
    actAs: [actorParty],
    readAs: [],
    commands: [
      {
        ExerciseCommand: {
          contractId,
          templateId,
          interfaceId,
          choice: "TransferInstruction_Accept",
          choiceArgument: {
            extraArgs: {
              context: extraArgsContext,
            },
            ...(choiceArgument as Record<string, unknown>),
          },
        },
      },
    ],
    disclosedContracts,
  };
}

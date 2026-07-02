import { requestJson } from "./http.mjs";
import { randomUUID } from "node:crypto";

function trimBaseUrl(baseUrl) {
  return baseUrl.replace(/\/$/, "");
}

export class CantonClient {
  constructor({
    ledgerBaseUrl,
    adminBaseUrl,
    token,
    userId = "ledger-api-user"
  }) {
    this.ledgerBaseUrl = trimBaseUrl(ledgerBaseUrl);
    this.adminBaseUrl = adminBaseUrl ? trimBaseUrl(adminBaseUrl) : null;
    this.token = token;
    this.userId = userId;
  }

  async createParty({ url, payload }) {
    return requestJson(url, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }

  async createAdminUser(payload) {
    return requestJson(`${this.adminBaseUrl}/v0/admin/users`, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }

  async getValidatorUser() {
    return requestJson(`${this.adminBaseUrl}/v0/validator-user`, {
      method: "GET",
      token: this.token
    });
  }

  async getDsoPartyId() {
    return requestJson(`${this.adminBaseUrl}/v0/scan-proxy/dso-party-id`, {
      method: "GET",
      token: this.token
    });
  }

  async generateExternalPartyTopology(payload) {
    return requestJson(`${this.adminBaseUrl}/v0/admin/external-party/topology/generate`, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }

  async submitExternalPartyTopology(payload) {
    return requestJson(`${this.adminBaseUrl}/v0/admin/external-party/topology/submit`, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }

  async submitAndWait(payload) {
    return requestJson(`${this.ledgerBaseUrl}/v2/commands/submit-and-wait`, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }

  async ledgerEnd() {
    return requestJson(`${this.ledgerBaseUrl}/v2/state/ledger-end`, {
      method: "GET",
      token: this.token
    });
  }

  async activeContracts(payload) {
    return requestJson(`${this.ledgerBaseUrl}/v2/state/active-contracts`, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }
}

export function buildCreatePartyPayload({ partyIdHint, identityProviderId = "" }) {
  return { partyIdHint, identityProviderId };
}

export function buildSubmitAndWaitPayload({
  commandId,
  userId,
  actAs,
  readAs = [],
  commands
}) {
  return {
    commandId,
    userId,
    actAs,
    readAs,
    commands
  };
}

export function buildAcsPayload({ activeAtOffset, verbose = false, includeCreatedEventBlob = true }) {
  return {
    eventFormat: {
      filtersByParty: {},
      filtersForAnyParty: {
        cumulative: [
          {
            identifierFilter: {
              WildcardFilter: {
                value: {
                  includeCreatedEventBlob
                }
              }
            }
          }
        ]
      },
      verbose
    },
    verbose,
    activeAtOffset
  };
}

export function buildHoldingAcsPayload({ activeAtOffset, partyId, interfaceId, verbose = true }) {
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
                    includeCreatedEventBlob: false
                  }
                }
              }
            }
          ]
        }
      },
      filtersForAnyParty: {
        cumulative: [
          {
            identifierFilter: {
              WildcardFilter: {
                value: {
                  includeCreatedEventBlob: false
                }
              }
            }
          }
        ]
      }
    }
  };
}

export function buildAdminUserPayload({ name }) {
  return { name };
}

export function buildGenerateTopologyPayload({ publicKey, partyHint, synchronizer }) {
  return {
    public_key: publicKey,
    party_hint: partyHint,
    synchronizer
  };
}

export function buildSubmitTopologyPayload({ publicKey, signedTopologyTxs }) {
  return {
    public_key: publicKey,
    signed_topology_txs: signedTopologyTxs
  };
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
  disclosedContracts = []
}) {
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
          choiceArgument
        }
      }
    ],
    disclosedContracts
  };
}

export function buildPreapprovalCreatePayload({
  userId,
  commandId,
  partyId,
  synchronizerId,
  templateId,
  createArguments,
  readAs = [],
  packageIdSelectionPreference = []
}) {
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
          createArguments
        }
      }
    ]
  };
}

export function buildPreapprovalSubmitRequest({
  userId,
  commandId,
  partyId,
  synchronizerId,
  templateId,
  createArguments,
  readAs = []
}) {
  return buildPreapprovalCreatePayload({
    userId,
    commandId,
    partyId,
    synchronizerId,
    templateId,
    createArguments,
    readAs
  });
}

export function buildTransferAcceptExercisePayload({
  contractId,
  templateId,
  interfaceId,
  actorParty,
  choiceArgument,
  extraArgsContext,
  disclosedContracts = []
}) {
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
              context: extraArgsContext
            },
            ...choiceArgument
          }
        }
      }
    ],
    disclosedContracts
  };
}

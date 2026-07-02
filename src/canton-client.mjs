import { requestJson } from "./http.mjs";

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

  async submitAndWait(payload) {
    return requestJson(`${this.ledgerBaseUrl}/v2/commands/submit-and-wait`, {
      method: "POST",
      token: this.token,
      body: payload
    });
  }

  async ledgerEnd() {
    return requestJson(`${this.ledgerBaseUrl}/v2/state/ledger-end`, {
      method: "POST",
      token: this.token,
      body: {}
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

export function buildFactoryExercisePayload({
  contractId,
  templateId,
  choice,
  choiceArgument,
  disclosedContracts = []
}) {
  return {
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

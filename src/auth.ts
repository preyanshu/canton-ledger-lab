import { requestJson } from "./http.js";

interface AuthParams {
  idpBaseUrl: string;
  clientId: string;
  clientSecret: string;
}

interface AuthResult {
  accessToken: string;
  expiresIn: number;
}

export async function fetchAccessToken({
  idpBaseUrl,
  clientId,
  clientSecret,
}: AuthParams): Promise<AuthResult> {
  const url = `${idpBaseUrl.replace(/\/$/, "")}/realms/master/protocol/openid-connect/token`;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(`Auth failed: ${response.status} ${response.statusText}`) as Error & Record<string, unknown>;
    error.body = payload;
    throw error;
  }

  return {
    accessToken: payload.access_token as string,
    expiresIn: Number(payload.expires_in ?? 600),
  };
}

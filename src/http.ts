interface RequestJsonOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  token?: string;
}

export async function requestJson(url: string, options: RequestJsonOptions = {}): Promise<unknown> {
  const { method = "GET", headers = {}, body, token } = options;

  const finalHeaders = new Headers(headers);
  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }
  if (body !== undefined && !finalHeaders.has("content-type")) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} ${response.statusText}`) as Error & Record<string, unknown>;
    error.status = response.status;
    error.body = parsed;
    throw error;
  }

  return parsed;
}

export function printJson(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

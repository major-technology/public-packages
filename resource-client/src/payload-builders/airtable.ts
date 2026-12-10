import type { ApiAirtablePayload, HttpMethod, QueryParams, JsonBody } from "../schemas";

/**
 * Build an Airtable invoke payload
 * @param method HTTP method to use
 * @param path Airtable API path relative to https://api.airtable.com/v0 (e.g., "/meta/bases" or "/appXXX/Table%20Name")
 * @param options Additional options
 */
export function buildAirtableInvokePayload(
  method: HttpMethod,
  path: string,
  options?: {
    query?: QueryParams;
    body?: JsonBody;
    timeoutMs?: number;
  }
): ApiAirtablePayload {
  return {
    type: "api",
    subtype: "airtable",
    method,
    path,
    query: options?.query,
    body: options?.body,
    timeoutMs: options?.timeoutMs ?? 30000,
  };
}

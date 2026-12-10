import type { JsonBody, HttpMethod, QueryParams } from "./common";

/**
 * Payload for invoking a Airtable API resource
 * Note: Airtable authentication is handled automatically by the API
 */
export interface ApiAirtablePayload {
  type: "api";
  subtype: "airtable";
  /** HTTP method to use */
  method: HttpMethod;
  /** Airtable API path relative to https://api.airtable.com/v0 (e.g., "/meta/bases" or "/appXXX/Table%20Name") */
  path: string;
  /** Optional query parameters */
  query?: QueryParams;
  /** Optional JSON body */
  body?: JsonBody;
  /** Optional timeout in milliseconds (default: 30000) */
  timeoutMs?: number;
}

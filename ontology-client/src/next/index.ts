import { OntologyClient } from "../client";
import type { OntologyClientConfig } from "../types";
import { defaultGetHeaders } from "./auth";

/**
 * Next.js-aware factory: identical to the base `createOntologyClient`, but
 * defaults `getHeaders` to lift `x-major-user-jwt` from the inbound request.
 * Pass an explicit `getHeaders` to override.
 */
export function createOntologyClient(config: OntologyClientConfig = {}): OntologyClient {
  return new OntologyClient({
    ...config,
    getHeaders: config.getHeaders ?? defaultGetHeaders,
  });
}

export { OntologyClient } from "../client";
export type {
  OntologyClientConfig,
  DescribeOntologyRequest,
  DescribeOntologyResponse,
  OntologyDefinition,
  OntologyObject,
  OntologyProperty,
  SqlQueryRequest,
  SqlQueryResponse,
} from "../types";
export {
  OntologyClientError,
  OntologyValidationError,
  OntologyAuthError,
  OntologyNotFoundError,
  OntologyUnavailableError,
} from "../errors";

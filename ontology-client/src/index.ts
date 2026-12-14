export { OntologyClient, createOntologyClient } from "./client";
export type {
  OntologyClientConfig,
  DescribeOntologyRequest,
  DescribeOntologyResponse,
  OntologyDefinition,
  OntologyObject,
  OntologyProperty,
  SqlQueryRequest,
  SqlQueryResponse,
} from "./types";
export {
  OntologyClientError,
  OntologyValidationError,
  OntologyAuthError,
  OntologyNotFoundError,
  OntologyUnavailableError,
} from "./errors";

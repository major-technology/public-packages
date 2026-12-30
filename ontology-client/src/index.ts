export { OntologyClient, createOntologyClient } from "./client";
export type {
  OntologyClientConfig,
  DescribeOntologyRequest,
  DescribeOntologyResponse,
  OntologyAction,
  OntologyDefinition,
  OntologyObject,
  OntologyProperty,
  SqlQueryRequest,
  SqlQueryResponse,
  RunActionRequest,
  RunActionResponse,
  RunQueryRequest,
} from "./types";
export {
  OntologyClientError,
  OntologyValidationError,
  OntologyAuthError,
  OntologyNotFoundError,
  OntologyUnavailableError,
} from "./errors";

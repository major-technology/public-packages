/**
 * Error hierarchy for the Major ontology client. Every error extends
 * {@link OntologyClientError}, which carries the HTTP status (when the failure
 * came from a response) and the server's `x-request-id` for support/debugging.
 */
export class OntologyClientError extends Error {
  readonly httpStatus?: number;
  readonly requestId?: string;

  constructor(message: string, httpStatus?: number, requestId?: string) {
    super(message);
    this.name = "OntologyClientError";
    this.httpStatus = httpStatus;
    this.requestId = requestId;
  }
}

/** The request was rejected as invalid, e.g. SQL that fails or tries to write (HTTP 400). */
export class OntologyValidationError extends OntologyClientError {
  constructor(message: string, requestId?: string) {
    super(message, 400, requestId);
    this.name = "OntologyValidationError";
  }
}

/**
 * Authentication or authorization failed (HTTP 401/403): no caller token, or
 * the app or its deployer may not read this ontology.
 */
export class OntologyAuthError extends OntologyClientError {
  constructor(message: string, httpStatus?: number, requestId?: string) {
    super(message, httpStatus, requestId);
    this.name = "OntologyAuthError";
  }
}

/** The ontology could not be found (HTTP 404). */
export class OntologyNotFoundError extends OntologyClientError {
  constructor(message: string, requestId?: string) {
    super(message, 404, requestId);
    this.name = "OntologyNotFoundError";
  }
}

/**
 * The read could not run: the ontology's database is not ready (HTTP 409), or a
 * transport error prevented the request.
 */
export class OntologyUnavailableError extends OntologyClientError {
  constructor(message: string, httpStatus?: number, requestId?: string) {
    super(message, httpStatus, requestId);
    this.name = "OntologyUnavailableError";
  }
}

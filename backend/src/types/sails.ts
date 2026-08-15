/**
 * src/types/sails.ts
 *
 * Minimal type declarations for Sails.js request/response objects.
 *
 * The @types/sails package is outdated; we declare what we need here.
 * Extend as the project grows — do not add types for unused Sails features.
 */

export interface SailsRequest {
  method: string;
  path: string;
  headers: Record<string, string>;
  /** Route and URL parameters (e.g. :id) */
  params: Record<string, string>;
  /** Parsed query string */
  query: Record<string, unknown>;
  /** Parsed request body */
  body: Record<string, unknown>;
}

export interface SailsResponse {
  /** 200 OK */
  ok(data?: unknown): void;
  /** 201 Created */
  created(data?: unknown): void;
  /** 400 Bad Request */
  badRequest(data?: unknown): void;
  /** 404 Not Found */
  notFound(data?: unknown): void;
  /** 403 Forbidden */
  forbidden(data?: unknown): void;
  /** 500 Server Error */
  serverError(data?: unknown): void;
  /** Set status code and return response object for chaining */
  status(code: number): this;
  /** Send JSON body directly */
  json(data: unknown): void;
}

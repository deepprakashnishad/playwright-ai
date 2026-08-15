# API Conventions

## Overview

All HTTP APIs in this platform follow consistent conventions.
This document is the authoritative reference for backend API design.

---

## Versioning

All endpoints are prefixed with `/api/v1/`.

```
/api/v1/projects
/api/v1/requirements
/api/v1/test-suites
/api/v1/test-cases
/api/v1/test-runs
/api/v1/applications
```

When a breaking change is needed, introduce `/api/v2/` alongside v1.
Do not change v1 in a breaking way once it is in use.

---

## Resource Naming

- Use **kebab-case** plural nouns for collection endpoints
- Nest resources only one level deep where it aids clarity
- Avoid deep nesting (more than two levels)

```
GET  /api/v1/projects                          # list all projects
POST /api/v1/projects                          # create a project
GET  /api/v1/projects/:id                      # get a project
PATCH /api/v1/projects/:id                     # update a project
DELETE /api/v1/projects/:id                    # delete a project

GET  /api/v1/test-suites?projectId=:id         # list suites for a project
POST /api/v1/test-suites                        # create a suite

GET  /api/v1/test-cases?suiteId=:id            # list cases for a suite
POST /api/v1/test-cases                         # create a test case

POST /api/v1/test-runs                          # start a test run
GET  /api/v1/test-runs/:id                      # get a test run with results
```

---

## HTTP Methods

| Method | Use | Idempotent |
|---|---|---|
| `GET` | Read one or many | Yes |
| `POST` | Create a resource or trigger an action | No |
| `PATCH` | Partial update | Yes |
| `PUT` | Full replacement (avoid unless necessary) | Yes |
| `DELETE` | Remove a resource | Yes |

---

## HTTP Status Codes

| Code | Meaning | When to use |
|---|---|---|
| 200 | OK | Successful GET, PATCH, DELETE |
| 201 | Created | Successful POST that creates a resource |
| 204 | No Content | Successful DELETE with no body |
| 400 | Bad Request | Validation failure, malformed input |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Authenticated but not authorized |
| 404 | Not Found | Resource does not exist |
| 409 | Conflict | Duplicate resource or state conflict |
| 422 | Unprocessable Entity | Semantically invalid input |
| 500 | Internal Server Error | Unexpected server error |

---

## Response Envelope

### Success — single resource

```json
{
  "data": {
    "id": "...",
    "name": "..."
  }
}
```

### Success — collection

```json
{
  "data": [...],
  "meta": {
    "total": 42,
    "page": 1,
    "perPage": 20
  }
}
```

### Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "name is required",
    "details": [
      { "field": "name", "message": "name is required" }
    ]
  }
}
```

---

## Pagination

Collection endpoints that may return many records must support pagination.

Query parameters:
- `page` — 1-based page number (default: `1`)
- `perPage` — records per page (default: `20`, max: `100`)

Response `meta`:
```json
{
  "total": 150,
  "page": 2,
  "perPage": 20,
  "totalPages": 8
}
```

---

## Filtering and Sorting

Use query parameters for filtering:

```
GET /api/v1/test-cases?suiteId=abc&status=approved
GET /api/v1/test-runs?testCaseId=xyz&status=failed
```

Use `sortBy` and `sortOrder` for sorting:

```
GET /api/v1/projects?sortBy=createdAt&sortOrder=desc
```

- `sortOrder` values: `asc` | `desc` (default: `asc`)
- Only expose sort fields that are indexed in the database

---

## Validation

- Validate all inputs at the controller boundary before passing to services
- Return `400` with field-level error details for validation failures
- Services should not receive invalid data — validate before calling

---

## Request IDs

Every request should be assigned a unique `X-Request-Id` header by the server.
Include this ID in error logs to enable request tracing.

---

## CORS

CORS origins are configured via `CORS_ALLOWED_ORIGINS` in the environment.
In development: `http://localhost:5173` (React dev server).
In production: restrict to the deployed frontend origin.

---

## Authentication (future)

Authentication is not implemented in Phase 1.

When implemented:
- Use JWT bearer tokens in the `Authorization: Bearer <token>` header
- Do not accept tokens in query parameters
- Refresh token rotation — invalidate old tokens on refresh

---

## Do Not

- Do not expose internal database IDs in any form other than UUIDs
- Do not expose Knex/SQL error messages to API consumers
- Do not return stack traces in production responses
- Do not use different conventions in different controllers — consistency is required

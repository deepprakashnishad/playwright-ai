# Development Roadmap

## Strategy

This platform is built incrementally. Each phase delivers a working, testable
increment. No phase should attempt to implement future-phase concerns.

> Before implementing a new feature, read the relevant `docs/architecture/`
> and `docs/specifications/` files, then inspect the existing implementation
> in the affected area.

> Do not modify documented architectural contracts silently. If an
> implementation requires changing a documented architectural decision,
> explain the proposed change and its impact before applying it.

---

## Phase Overview

```
Phase 1  — Project Foundation            ← current
Phase 2  — Domain Model + Database
Phase 3  — Sails API Foundation
Phase 4  — React Foundation
Phase 5  — Manual Test Execution
Phase 6  — TestRunner Abstraction
Phase 7  — Playwright Runner
Phase 8  — Application Explorer
Phase 9  — AI Test Generation
Phase 10 — AI Navigation
Phase 11 — Python Evaluation Service
Phase 12 — RAGAS Integration
Phase 13 — Evaluation Plugin Architecture
Phase 14 — Async Execution
Phase 15 — Reporting + Traceability
Phase 16 — CI/CD + Production Hardening
```

---

## Phase 1 — Project Foundation ✅

**Goal:** Establish the monorepo, tooling, and architectural knowledge base.

Deliverables:
- [x] Monorepo structure: `frontend/`, `backend/`, `evaluation/`
- [x] Frontend: React + Vite + TypeScript + MUI + React Router + TanStack Query
- [x] Backend: Sails.js + TypeScript + Knex + PostgreSQL config
- [x] Evaluation: Python + FastAPI stub + health endpoint
- [x] `tsc --noEmit` passes for frontend and backend
- [x] `.github/copilot-instructions.md` — stable engineering rules
- [x] `docs/architecture/` — system, domain, execution, evaluation
- [x] `docs/specifications/` — test definition, API conventions, AI contracts
- [x] `docs/roadmap.md` — this file
- [x] Architecture consistency review — domain model, TestStepTarget, ExecutionResult, AIProvider separation
- [x] Final architecture freeze — Requirement.type, TestCase.type/preconditions, role target format, wait semantics, orchestrator lifecycle, ManualRunner boundary
- [x] Evaluation execution model intentionally deferred to Phase 11 — whether it uses `TestRunner` or a separate pathway is undecided
- [x] Reuse-First principle documented — `docs/architecture/reuse-strategy.md` created

---

## Phase 2 — Domain Model + Database

**Goal:** Establish the PostgreSQL schema through Knex migrations.
No application logic yet — schema only.

Deliverables:
- [ ] Knex migration: `projects` table
- [ ] Knex migration: `applications` table
- [ ] Knex migration: `requirements` table
  - `type` column: `functional` | `non-functional` | `constraint`
- [ ] Knex migration: `test_suites` table
- [ ] Knex migration: `test_cases` table
  - `type` column: `ui` | `api` | `evaluation`
  - `preconditions` JSONB — optional array of free-text strings
  - `steps` JSONB — array of `TestStep` with `target: { type, value }` and optional `expectedResult`
  - `requirement_ids` JSONB — MVP array of requirement UUID references
- [ ] Knex migration: `test_runs` table
  - `application_id` UUID FK → `applications` (required)
  - `metadata` JSONB
- [ ] Knex migration: `test_results` table — `evidence` JSONB
- [ ] All foreign keys and indexes defined
- [ ] Migrations verified against a real PostgreSQL instance
- [ ] `backend/src/types/domain.ts` fully aligned with schema:
  - `Requirement.type` added
  - `TestCase.type` added
  - `TestCase.preconditions` added as optional `string[]`
  - `TestStep.target` is `TestStepTarget { type, value }` (not a plain string)
  - `TestStep.expectedResult` optional string
  - `TestRun.applicationId` required UUID FK
  - `TestCase.requirementIds` typed with JSONB-MVP note
  - All stale comments (e.g. `selector hint`) removed

Architecture reference: `docs/architecture/domain-model.md`
Step specification: `docs/specifications/test-definition.md`

---

## Phase 3 — Sails API Foundation

**Goal:** Build the REST API layer for core CRUD operations.
Thin controllers, business logic in services.

Deliverables:
- [ ] `ProjectsController` + `ProjectService`
- [ ] `RequirementsController` + `RequirementService`
- [ ] `TestSuitesController` + `TestSuiteService`
- [ ] `TestCasesController` + `TestCaseService`
- [ ] `ApplicationsController` + `ApplicationService`
- [ ] Consistent error handling and response format
- [ ] Input validation on all endpoints
- [ ] Unit tests for all services
- [ ] API integration tests (health + CRUD)

Architecture reference: `docs/specifications/api-conventions.md`

---

## Phase 4 — React Foundation

**Goal:** Build the React application structure and connect it to the Sails API.

Deliverables:
- [ ] App shell with navigation (MUI AppBar + Drawer)
- [ ] Projects list page + create/edit modal
- [ ] React Router routes for all major sections
- [ ] TanStack Query hooks for project CRUD
- [ ] Axios API client with base URL configuration
- [ ] Error boundary and loading states

---

## Phase 5 — Manual Test Execution

**Goal:** Allow a human tester to execute a test case step-by-step through the UI.

Deliverables:
- [ ] Test case viewer UI
- [ ] Test execution UI (step-by-step with pass/fail/skip per step)
- [ ] Evidence capture (notes, manual screenshots)
- [ ] `TestRun` + `TestResult` creation on completion
- [ ] `ManualRunner` service in the backend
- [ ] Basic execution history view

Architecture reference: `docs/architecture/execution-architecture.md`

---

## Phase 6 — TestRunner Abstraction

**Goal:** Introduce the `TestRunner` interface to support multiple runner implementations.

Deliverables:
- [ ] `TestRunner` interface defined
- [ ] `ExecutionResult` and `StepExecutionResult` types defined
- [ ] `RunContext` interface defined
- [ ] `TestRunOrchestrator` service — selects runner, invokes it, persists `TestRun` + `TestResult` from `ExecutionResult`
- [ ] `ManualRunner` refactored to implement `TestRunner` and return `ExecutionResult`
- [ ] Unit tests for the orchestrator

Architecture reference: `docs/architecture/execution-architecture.md`

---

## Phase 7 — Playwright Runner

**Goal:** Implement automated browser execution of `TestCase` records.

The `PlaywrightRunner` is an **in-process TypeScript module within Sails**.
Do not create a separate Playwright service.

Deliverables:
- [ ] `PlaywrightRunner` implementing `TestRunner`
- [ ] Returns `ExecutionResult` — does not write to the database
- [ ] Full action vocabulary support (navigate, click, input, select, assert, wait, screenshot)
- [ ] Full `TestStepTarget` type support (url, text, label, role)
- [ ] Placeholder resolution from `RunContext.parameters`
- [ ] Screenshot capture on failure and at `screenshot` steps
- [ ] E2E tests of the runner against a real test application

Architecture reference: `docs/architecture/execution-architecture.md`

---

## Phase 8 — Application Explorer

**Goal:** Allow the platform to crawl a running application and build `ApplicationKnowledge`.

Deliverables:
- [ ] Playwright-based page crawler
- [ ] Page discovery: URLs, titles, elements, accessibility tree, screenshots
- [ ] `ApplicationKnowledge` stored in the database
- [ ] Explorer UI — trigger crawl, view discovered pages and elements

Architecture reference: `docs/specifications/ai-contracts.md`

---

## Phase 9 — AI Test Generation

**Goal:** Use AI workflow services to generate `Requirement` and `TestCase` drafts from BRD documents.

Deliverables:
- [ ] `AIProvider` interface (`complete`, `completeStructured`) + `OpenAIProvider` or `GeminiProvider`
- [ ] `RequirementExtractor` service — uses `AIProvider`, returns `GeneratedRequirement[]`
- [ ] `TestCaseGenerator` service — uses `AIProvider`, returns `GeneratedTestCase[]`
- [ ] BRD upload + requirement generation flow
- [ ] AI-generated requirement review UI (approve / reject)
- [ ] AI-generated test case generation from approved requirements
- [ ] AI-generated test case review UI
- [ ] All AI output validated against domain schemas (action vocabulary, `TestStepTarget` format)
- [ ] AI output is created with `status: draft`; human review is required before promotion to `approved`

Architecture reference: `docs/specifications/ai-contracts.md`

---

## Phase 10 — AI Navigation

**Goal:** Allow AI to determine test navigation using application knowledge.

Deliverables:
- [ ] `NavigationPlanner` service — uses `AIProvider` + `ApplicationKnowledge`
- [ ] Assisted navigation mode: user gives goal, `NavigationPlanner` generates steps
- [ ] Autonomous navigation mode: `NavigationPlanner` uses `ApplicationKnowledge`
- [ ] Navigation suggestions reviewable before execution
- [ ] `semantic` target type enabled and validated in step input

Architecture reference: `docs/specifications/ai-contracts.md`

---

## Phase 11 — Python Evaluation Service

**Goal:** Build the evaluation service foundation and HTTP contract.

Deliverables:
- [ ] `EvaluationProvider` abstract base class
- [ ] `EvaluationRequest` / `EvaluationResult` Pydantic models
- [ ] `/api/v1/evaluate` endpoint in FastAPI
- [ ] Sails client for calling the evaluation service
- [ ] Unit tests for the contract layer

Architecture reference: `docs/architecture/evaluation-architecture.md`

---

## Phase 12 — RAGAS Integration

**Goal:** Integrate RAGAS through the evaluation execution model established in Phase 11.

Deliverables:
- [ ] `RagasProvider` implementing `EvaluationProvider`
- [ ] RAGAS metrics: faithfulness, answer relevancy, context precision, context recall
- [ ] Evaluation triggered through the execution model defined in Phase 11
- [ ] Evaluation results stored as JSONB in the persistence model defined in Phase 11
- [ ] Basic evaluation results display in the UI

---

## Phase 13 — Evaluation Plugin Architecture

**Goal:** Make evaluation providers pluggable without changing the Sails API contract.

Deliverables:
- [ ] Provider registry — select provider by name from `EvaluationRequest.provider`
- [ ] `DeepEvalProvider` stub
- [ ] Documentation for adding custom providers
- [ ] Provider list endpoint: `GET /api/v1/providers`

---

## Phase 14 — Async Execution

**Goal:** Move test execution to an asynchronous model for long-running runs.

Deliverables:
- [ ] `TestRun` status polling endpoint
- [ ] Async execution queue (in-process first, external queue only if justified)
- [ ] Real-time status updates in the UI (polling or WebSocket)

---

## Phase 15 — Reporting + Traceability

**Goal:** Answer the traceability questions defined in the domain model.

Deliverables:
- [ ] Requirement coverage report: which requirements have no test cases?
- [ ] Requirement status report: which requirements are failing?
- [ ] Test run history and trend charts
- [ ] Evidence gallery for failed runs

---

## Phase 16 — CI/CD + Production Hardening

**Goal:** Make the platform deployable and maintainable in a real environment.

Deliverables:
- [ ] Dockerfile for backend and frontend
- [ ] Docker Compose for local full-stack development
- [ ] GitHub Actions CI pipeline (lint, type-check, test)
- [ ] Environment-specific configuration
- [ ] Authentication (JWT)
- [ ] Rate limiting and request validation hardening

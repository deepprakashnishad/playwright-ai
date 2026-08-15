# Copilot Instructions — AI Testing Platform

This file contains the stable engineering rules and constraints for this project.
Read this file before making any implementation decisions.

For deeper architectural detail, read the files under `docs/`.

---

## Project Purpose

We are building an **AI-native software testing platform**.

Immediate goals (in order of priority):
1. Learn advanced software testing architecture.
2. Build a strong portfolio/resume project.
3. Gradually evolve the system into a commercial product.

The platform will eventually support:
- BRD/document analysis and AI-generated requirements
- AI-generated manual test cases
- Manual test execution with evidence capture
- Browser automation via Playwright
- Application exploration and AI-assisted navigation
- RAG/LLM evaluation (RAGAS, DeepEval, custom providers)
- Test reporting and requirement traceability
- AI-assisted failure analysis and test maintenance

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, TanStack Query, Material UI |
| Backend | Node.js, Sails.js, TypeScript, REST API, PostgreSQL |
| Automation | Playwright |
| Evaluation | Python, FastAPI, RAGAS → future: DeepEval, custom evaluators |

**Infrastructure rule:** Do not introduce Kafka, RabbitMQ, Kubernetes, Redis, or other distributed infrastructure unless explicitly requested with a concrete justification. Start simple.

---

## The Most Important Architectural Rule

> **Test intent must be independent of test execution technology.**

A `TestCase` must not be a Playwright script.
A `TestCase` must not be tightly coupled to any runner.

The canonical `TestCase` describes **WHAT** should be tested.
The runner determines **HOW** it is executed.

The same `TestCase` must be executable through:
- Manual Runner
- Playwright Runner
- API Runner (future)

Note: whether RAG/LLM evaluation uses the `TestRunner` interface is undetermined — to be decided in Phase 11.

**Prohibited inside a canonical `TestCase` or `TestStep`:**
- CSS selectors
- XPath expressions
- Playwright-specific code or locators
- Browser-specific implementation details
- Arbitrary executable JavaScript
- Any runner-specific syntax

**When a `TestStep` has a target, `target` must be a structured `TestStepTarget` object. It must never contain CSS selectors, XPath, or framework-specific locators. Actions such as duration `wait` and `screenshot` may omit `target` as defined by the Test Definition Specification.**
```
{ "type": "text" | "label" | "role" | "url" | "semantic", "value": "..." }
```
The runner translates the semantic target into the actual locator. The TestCase never does.

See `docs/architecture/execution-architecture.md` for the full execution model.
See `docs/specifications/test-definition.md` for the full `TestStep` specification.

---

## Domain Model (summary)

```
Project
 ├── Requirements
 ├── TestSuites
 │      └── TestCases
 │             └── TestSteps
 └── Applications

TestCase
 └── TestRuns
        └── TestResults
```

Full definitions: `docs/architecture/domain-model.md`

---

## Separation of Responsibilities

### React
- UI, user interaction, state/query management, form validation, displaying results
- Must NOT contain business logic that belongs in Sails

### Sails.js
- API, domain logic, persistence, test orchestration, external service calls
- Controllers must be thin — business logic belongs in services

### Playwright
- Browser interaction, DOM interaction, navigation, screenshots, video, logs

### Python Evaluation Service
- RAGAS, LLM evaluation, evaluation metrics, future evaluation providers
- Sails must NOT import Python libraries or RAGAS directly
- Communication: Sails → HTTP → Python FastAPI

---

## AI Architecture Rules

- AI must not be tightly coupled to a single vendor (OpenAI or Gemini)
- All LLM communication goes through an `AIProvider` abstraction (low-level: `complete`, `completeStructured`)
- `AIProvider` handles LLM transport only — it does NOT contain domain logic or workflow methods
- Domain-level AI capabilities are implemented as **workflow services** that use `AIProvider`:
  - `RequirementExtractor` — Phase 9
  - `TestCaseGenerator` — Phase 9
  - `NavigationPlanner` — Phase 10
  - `FailureAnalyzer` — future
- AI-generated content is **draft/untrusted** until human-reviewed
- AI must produce structured output matching domain schemas, not arbitrary prose
- AI-generated actions must be represented as structured step definitions, not executable code
- AI must not use the `semantic` target type before Phase 10 is implemented

Lifecycle for AI-generated content:
```
AI generation → draft status → Human Review → approved
```

Note: `"Generated"` is the event that creates a `draft` record; it is not a stored status.
Stored status values are: `draft` · `approved` · `deprecated`

Full specification: `docs/specifications/ai-contracts.md`

## Execution Architecture Rules

- Runners return `ExecutionResult` — not `TestRun` or `TestResult` domain objects
- The `TestRunOrchestrator` translates `ExecutionResult` into persisted `TestRun` + `TestResult` records
- Runners must not write to the database directly
- The `PlaywrightRunner` is an in-process TypeScript module within Sails — no separate Playwright service
- The `PlaywrightRunner` may be moved to a worker process only when a concrete requirement (parallel execution, fault isolation, etc.) justifies it
- The `TestRunner` interface is introduced in Phase 6, when the second runner is implemented
- Do not introduce the `TestRunner` interface before Phase 6

Full specification: `docs/architecture/execution-architecture.md`

---

## Domain Independence Rule

Domain entities must not depend on infrastructure.
The following are prohibited inside `TestCase`, `TestStep`, or any domain entity:
- CSS selectors, XPath, Playwright API calls
- OpenAI/Gemini SDK references
- RAGAS/DeepEval imports
- Raw SQL or Knex calls
- Arbitrary executable code or JavaScript

Infrastructure adapters (runners, providers, repositories) translate between domain intent and execution.

Full specification: `docs/architecture/domain-model.md`

---

## Pre-Implementation Protocol

Before implementing **any** feature or making **any** architectural change:

1. Read `.github/copilot-instructions.md` (this file)
2. Read the relevant `docs/architecture/` document(s)
3. Read the relevant `docs/specifications/` document(s)
4. Inspect existing code in the affected area
5. Identify all files that will be created or modified
6. For new dependencies: consult `docs/architecture/reuse-strategy.md`

If the implementation requires changing a documented architectural decision:

> **STOP. Explain the conflict and the proposed change before modifying any
> documentation or code.** Do not silently introduce a new architectural concept.

---

## Development Principles

Follow throughout the project:
- SOLID principles
- Separation of concerns
- Dependency inversion
- Interface-oriented design
- Strong typing everywhere
- Testability — services must be independently testable
- Small, cohesive modules
- Explicit domain boundaries
- Extensibility over cleverness
- Meaningful error handling
- **Reuse-first** — evaluate existing libraries before reimplementing; see `docs/architecture/reuse-strategy.md`

Avoid:
- God classes or god services
- Fat controllers
- Business logic inside React components
- Business logic inside Sails controllers
- Hard-coded AI provider names in domain logic
- Hard-coded Playwright logic in `TestCase` models
- Duplicate representations of the same test
- Premature microservices or premature abstraction

---

## API Conventions (summary)

- REST, versioned: `/api/v1/...`
- Resource-oriented naming
- Consistent HTTP status codes, error format, pagination, and filtering

Full conventions: `docs/specifications/api-conventions.md`

---

## Reuse-First Rule

> Before implementing a capability, evaluate whether a mature open-source library
> already solves it. Prefer reuse when the project is mature, actively maintained,
> and license-compatible with potential commercial use.

Classify capabilities as:
- **Category A (Core Domain)** — build ourselves (TestCase model, orchestration, AI workflows)
- **Category B (Commodity Infrastructure)** — use existing libraries (grids, forms, validation, charts)
- **Category C (Execution Engines)** — use established frameworks (Playwright, RAGAS)
- **Category D (Full Applications)** — evaluate carefully; never let them replace our domain model

License rule: never assume "open source = safe for commercial use".
Document the license and flag anything requiring legal review.

Full strategy: `docs/architecture/reuse-strategy.md`

---

## Security Rules

- Never commit API keys or secrets
- Use environment variables for all secrets
- Do not log secrets or sensitive values
- Use `{{placeholder}}` syntax for parameterized test values (e.g. `{{username}}`)
- Treat AI-generated test actions as untrusted input
- Do not allow arbitrary code execution through AI-generated test definitions

---

## Database Rules

- PostgreSQL is the primary database
- All schema changes go through Knex migrations — no manual DB modifications
- Changes must be reproducible from a clean install
- Use normalized relational structures for core entities
- JSONB is acceptable for flexible/metadata fields (e.g. `steps`, `metadata`, `evidence`)
- Do not put the entire domain into a single JSON column

---

## Development Roadmap (summary)

Current phase: **Phase 1 — Project Foundation**

Full roadmap: `docs/roadmap.md`

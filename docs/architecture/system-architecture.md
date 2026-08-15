# System Architecture

## Overview

This document describes the high-level system architecture of the AI Testing Platform.

For domain entity definitions see `domain-model.md`.
For test execution flow see `execution-architecture.md`.
For evaluation service design see `evaluation-architecture.md`.

---

## System Layers

```
┌─────────────────────────────────────────────────────┐
│                   React Frontend                    │
│  (Vite · TypeScript · React Router · TanStack       │
│   Query · Material UI)                              │
└────────────────────┬────────────────────────────────┘
                     │ REST /api/v1/
                     ▼
┌─────────────────────────────────────────────────────┐
│                  Sails.js Backend                   │
│  (Node.js · TypeScript · PostgreSQL via Knex)       │
│                                                     │
│  Controllers (thin) → Services → Domain             │
└───────┬─────────────────────────────┬───────────────┘
        │ HTTP                         │ Playwright
        ▼                             ▼
┌───────────────────┐     ┌──────────────────────────┐
│ Python Evaluation │     │  Browser (Playwright)     │
│ Service           │     │  - Navigation             │
│ (FastAPI · RAGAS) │     │  - Screenshots / Video    │
└───────────────────┘     │  - DOM / Accessibility    │
                          └──────────────────────────┘
```

---

## Service Boundaries

### Frontend (React)

Responsibilities:
- Rendering the UI
- User interaction and form handling
- Calling the Sails REST API via TanStack Query
- Displaying test results, requirements, and execution evidence

Not responsible for:
- Any business logic
- Direct database access
- AI orchestration
- Test execution

### Backend (Sails.js)

Responsibilities:
- REST API (`/api/v1/...`)
- Domain and business logic (in services, not controllers)
- Persistence via Knex + PostgreSQL
- Orchestrating test execution
- Calling the Python evaluation service over HTTP
- Managing the AI provider through an abstraction layer

Not responsible for:
- Rendering UI
- Browser automation implementation (delegates to Playwright runner)
- RAGAS / DeepEval internals

### Playwright Runner

Deployment: **In-process TypeScript module within the Sails application.**
There is no separate Playwright service at this stage.

Responsibilities:
- Receiving a structured `TestCase` and `RunContext` from the `TestRunOrchestrator`
- Interpreting `TestStep` actions as Playwright browser operations
- Capturing screenshots, video, and browser logs
- Returning an `ExecutionResult` (not persisted — the orchestrator handles persistence)

Not responsible for:
- Defining what a test means (that is the `TestCase`)
- Persisting results (the `TestRunOrchestrator` does this)
- Running as a separate process (future option only, when justified)

### Python Evaluation Service (FastAPI)

Responsibilities:
- Receiving evaluation requests from Sails over HTTP
- Running RAGAS, DeepEval, or custom evaluation logic
- Returning structured `EvaluationResult` objects

Not responsible for:
- Test orchestration
- Domain persistence
- Communicating with the browser

---

## Communication Patterns

| From | To | Protocol | Notes |
|---|---|---|---|
| React | Sails | REST / JSON | Versioned `/api/v1/` |
| Sails | PostgreSQL | TCP (Knex) | Migrations managed |
| Sails | PlaywrightRunner | In-process function call | Via `TestRunner` interface; no IPC in initial implementation |
| Sails | Python Evaluation | HTTP / JSON | Stable API contract |

No message queues, pub/sub, or event buses are used in the initial implementation.
These may be introduced in a later phase if async execution at scale requires them.

---

## Port Map (Development)

| Service | Port |
|---|---|
| React (Vite dev server) | 5173 |
| Sails.js | 1337 |
| Python FastAPI | 8000 |
| PostgreSQL | 5432 |

---

## Security Posture (initial)

- API keys and secrets live exclusively in `.env` files — never in source control
- CORS is restricted to the React dev origin in development
- AI-generated test actions are treated as untrusted input — they are structured step definitions, not executable code
- Parameterized test values use `{{placeholder}}` syntax, never literal credentials

---

## Extensibility Principles

- The `TestRunner` abstraction allows new runners to be added without modifying `TestCase` or domain logic
- The `AIProvider` abstraction allows new AI vendors to be swapped without modifying workflow services
- AI workflow services (`RequirementExtractor`, `TestCaseGenerator`, `NavigationPlanner`) are separate from `AIProvider` — they use it, not extend it
- The `EvaluationProvider` abstraction (in the Python service) allows new evaluators to be plugged in without changing the Sails API contract
- Before adding any new library or framework, consult `docs/architecture/reuse-strategy.md`

---

## Future System Components

The following components are **not part of the current system** but are planned
in the roadmap. They are documented here so their future position is understood
and their boundaries are not pre-empted by current implementation.

### Application Explorer (Phase 8)

```
Sails Application
      │
      └── Application Explorer Service
                │
                └── Playwright (in-process)
                          │
                          ▼
                       Browser
                          │
                   Page Discovery
                  DOM / Accessibility
                  Visible UI Elements
                  Screenshots
                          │
                          ▼
                ApplicationKnowledge
                  (stored in database)
```

The `Application Explorer` is a Sails service (not a separate process) that uses
Playwright to crawl a running application. Its output is `ApplicationKnowledge`,
a domain entity introduced in Phase 8.

`ApplicationKnowledge` is then used by the `NavigationPlanner` AI workflow
service (Phase 10) to resolve `semantic` targets and generate structured
`TestStep[]` records.

**Do not implement the Application Explorer or `ApplicationKnowledge` before Phase 8.**

### AI Workflow Services (Phase 9+)

Domain-specific services that use `AIProvider` for LLM communication:

| Service | Phase | Purpose |
|---|---|---|
| `RequirementExtractor` | 9 | BRD → `GeneratedRequirement[]` |
| `TestCaseGenerator` | 9 | `Requirement` → `GeneratedTestCase[]` |
| `NavigationPlanner` | 10 | Objective + `ApplicationKnowledge` → `TestStep[]` |
| `FailureAnalyzer` | future | `TestRun` → failure analysis |

These services reside inside Sails. They use `AIProvider` for LLM calls but own
all domain logic, prompt construction, and output validation themselves.

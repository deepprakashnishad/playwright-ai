# Reuse Strategy

## Purpose

This document defines the engineering principles around choosing between building
a capability ourselves and reusing an existing open-source component or library.

It is a decision framework — not a dependency list. Do not add libraries here.
When the relevant implementation phase arrives, perform the evaluation described
below and record the outcome.

---

## Reuse-First Principle

> Before implementing a capability, first evaluate whether a mature open-source
> component or library already provides the required functionality.

Prefer reuse over reimplementation when **all** of the following are true:

- The project is mature and stable enough for our use case
- The component is actively maintained
- The license is compatible with the current project and potential future commercial use
- Security and dependency risks are acceptable
- The component has an appropriate extension or integration model
- Integration does not force us to violate our architecture
- Integration and maintenance cost are lower than implementing the capability ourselves

**Prefer the smallest reusable component** rather than adopting an entire
application framework unnecessarily.

Our domain model and business logic remain owned by this project.
External components must adapt to our domain contracts — not redefine them.

Do not copy source code from external projects unless the license explicitly
permits it and the license obligations have been reviewed.

---

## Reuse Categories

Classify every capability decision into one of the following categories.

### Category A — Core Domain: Build ourselves

These are the capabilities that define the platform's competitive value.
They must be built and owned by this project.

| Capability | Rationale |
|---|---|
| Canonical `TestCase` / `TestStep` model | Core domain concept |
| Requirement traceability | Domain-specific relationship model |
| Test execution orchestration (`TestRunOrchestrator`) | Domain-specific lifecycle |
| Semantic target model (`TestStepTarget`) | Platform differentiator |
| Application Knowledge model | Domain concept (Phase 8+) |
| AI workflow services (`RequirementExtractor`, `TestCaseGenerator`, `NavigationPlanner`) | Platform differentiator |
| Evaluation abstraction contract | Domain concept |
| Requirement ↔ TestCase ↔ TestRun traceability | Core platform value |
| Domain-specific reporting and dashboards | Core platform value |

### Category B — Commodity Infrastructure: Prefer existing libraries

These are well-understood, widely solved problems. Do not reinvent them.

| Area | Examples |
|---|---|
| UI data grids | Use a mature React grid component |
| Form controls | MUI is already in the stack |
| Rich-text / document editor | Use a mature open-source editor |
| Date/time handling | Use a mature date library |
| File upload | Use a mature component |
| Charts and visualizations | Use a mature charting library |
| Toast / notification system | Use a mature notification library |
| HTTP client | Axios is already in the stack |
| Query/cache management | TanStack Query is already in the stack |
| Validation / schema parsing | Use a mature validation library (e.g. Zod, Yup) |
| UUID generation | Use a standard UUID library |
| Logging | Use a mature structured logging library |
| Markdown rendering | Use a mature Markdown renderer |

### Category C — Execution Engines / Proven Systems: Use the established framework

These are capabilities where building an alternative would be unreasonable
and existing solutions are the de-facto standard.

| Capability | Established solution |
|---|---|
| Browser automation | Playwright (already adopted) |
| RAG evaluation metrics | RAGAS (planned Phase 12) |
| LLM evaluation framework | DeepEval or similar (Phase 13+) |
| Accessibility tree inspection | Browser built-ins + Playwright |
| Document parsing (BRD ingestion) | Established document-processing libraries |
| Test assertion libraries (unit tests) | Jest (already in stack) |

### Category D — Full Open-Source Applications: Evaluate with care

A complete application must not be adopted merely because it provides one
useful feature. Evaluate whether specific sub-components can be reused
without adopting the entire application.

Existing test-management applications may be useful:
- as **reference implementations** to learn from
- as **import/export sources** for test data migration
- as sources of specific **embeddable components** (with compatible licensing)

They must **not** replace our domain model without an explicit architecture decision.

---

## Open-Source Evaluation Checklist

Use this checklist before adopting any significant external component
(Category B meaningful dependencies and all Category C/D candidates).

Not required for small utility packages (UUID generators, date formatters, etc.).

```
Project name:
Repository URL:
License:
License category: permissive (MIT/BSD/Apache-2.0) | weak copyleft | strong copyleft | source-available
Commercial-use compatible: yes | no | requires review
Version evaluated:
Latest release date:
Last meaningful commit:
Release cadence (approx.):
Known security advisories:
Transitive dependency count (approx.):
Extension / customisation model:
Integration mechanism (npm package / HTTP API / import):
TypeScript support: native | DefinitelyTyped | none
React compatibility: yes | no | n/a
Sails.js compatibility: yes | no | n/a
Data ownership implications:
API stability (semver, changelog quality):
Migration / exit strategy:
Reason for selecting this component:
Alternatives considered:
Decision: adopt | reject | defer
```

---

## License Rule

This project may eventually become commercial. The license of every adopted
component must be understood before integration.

At minimum, classify the license into:

| Category | Examples | Risk |
|---|---|---|
| Permissive | MIT, BSD-2, BSD-3, Apache-2.0 | Low — generally safe for commercial use |
| Weak copyleft | LGPL, MPL | Medium — generally usable but file-level obligations may apply |
| Strong copyleft | GPL, AGPL | High — may require open-sourcing our code; requires legal review |
| Source-available / proprietary | BSL, SSPL, custom | High — often not "open source"; requires legal review |

**Copilot must never assume: "open source = safe for commercial use."**

Do not make a final legal determination — flag licenses that require review
and record them in the evaluation checklist.

---

## Candidate Evaluation Areas

The following areas should be evaluated against existing open-source solutions
when their implementation phase arrives. No selection has been made yet.

### React Frontend

| Area | When to evaluate | Notes |
|---|---|---|
| Data grid (test runs, requirements tables) | Phase 4–5 | Consider MUI DataGrid, AG Grid Community, TanStack Table |
| Rich-text / Markdown editor (BRD upload, descriptions) | Phase 9 | Consider open-source editors with permissive licenses |
| JSON / structured step editor | Phase 6 | Consider Monaco Editor (MIT), CodeMirror |
| Drag-and-drop (step reordering) | Phase 6 | Consider dnd-kit (MIT) |
| Charts (execution history, coverage) | Phase 15 | Consider Recharts (MIT), Chart.js |
| Schema / form validation | Phase 3+ | Consider Zod (MIT) |
| Markdown rendering | Phase 4+ | Consider react-markdown (MIT) |

### Backend (Sails/Node.js)

| Area | When to evaluate | Notes |
|---|---|---|
| Schema validation | Phase 3 | Consider Zod (MIT) |
| Structured logging | Phase 3 | Consider Pino (MIT) |
| Document / BRD text extraction | Phase 9 | Evaluate parsers for PDF, DOCX, HTML |

### Evaluation Service (Python)

| Area | When to evaluate | Notes |
|---|---|---|
| RAGAS | Phase 12 | Already planned; evaluate version/license at implementation |
| DeepEval | Phase 13 | Evaluate license carefully (check if BSL/SSPL) |
| LLM provider SDKs | Phase 9+ | Consider LangChain, LlamaIndex, or direct SDKs |

### Accessibility / DOM

| Area | When to evaluate | Notes |
|---|---|---|
| Accessibility tree parsing | Phase 8 | Playwright has built-in accessibility snapshot support |

---

## Components That Must Not Be Reinvented

The following exist as mature, battle-tested solutions. Under no circumstances
should this platform build competing implementations:

- **Browser automation engine** — Playwright is the execution engine. Do not
  implement a competing browser controller.
- **React rendering / virtual DOM** — React is the rendering engine.
- **HTTP transport** — Axios + Sails.js handle this.
- **PostgreSQL driver** — Use `pg` via Knex; do not write a raw driver.
- **UUID generation** — Use a standard library.
- **JWT handling** — Use a standard, audited library when authentication is added.
- **TLS/cryptography** — Always use Node.js built-ins or audited libraries.
  Never implement cryptographic primitives.

---

## Components That Remain Our Domain

The following must always be implemented and owned by this project:

- The canonical `TestCase` / `TestStep` / `TestStepTarget` data model
- The `TestRunOrchestrator` execution lifecycle
- The `TestRunner` interface and runner abstraction
- Requirement ↔ TestCase traceability
- AI workflow services (`RequirementExtractor`, `TestCaseGenerator`, `NavigationPlanner`)
- The `AIProvider` abstraction
- The evaluation HTTP contract (Sails ↔ Python service boundary)
- The `ApplicationKnowledge` model and Application Explorer service
- All domain business rules and validation logic

---

## Architectural Boundary Preservation

Reuse must not cause architectural leakage.

| Layer | Allowed reuse | Prohibited |
|---|---|---|
| React | UI components, data grids, editors — rendering only | Business logic, domain validation |
| Sails services | Utility libraries (logging, validation, parsing) | Framework-level replacements |
| `PlaywrightRunner` | Playwright API | Competing browser automation implementations |
| `AIProvider` | LLM SDK (OpenAI, Gemini) | AI SDK logic in domain entities |
| Python evaluation | RAGAS, DeepEval (via provider abstraction) | Direct RAGAS calls in Sails |

A third-party React component may render or edit domain data.
It must not own business rules or define domain schemas.

# Domain Model

## Overview

This document defines the canonical domain entities for the AI Testing Platform,
their responsibilities, relationships, and design rationale.

These entities are the source of truth. Persistence (Knex), transport (REST DTOs),
and execution (Runners) all map to and from these definitions.

---

## Domain Independence Principle

The domain model must not depend on infrastructure.

The following must **never** appear inside domain entities, `TestCase`, or `TestStep`:

| Prohibited | Belongs in |
|---|---|
| Playwright API calls | `PlaywrightRunner` |
| CSS selectors | `PlaywrightRunner` (locator resolution) |
| XPath expressions | `PlaywrightRunner` (locator resolution) |
| Arbitrary JavaScript | Not permitted in test definitions |
| OpenAI/Gemini SDK calls | `AIProvider` implementation |
| RAGAS/DeepEval imports | Python evaluation service |
| PostgreSQL queries | Knex repository layer |
| FastAPI models | Python evaluation service |

Infrastructure adapters (runners, providers, repositories) translate between
domain intent and technology-specific execution. The domain entities describe
the intent; adapters do the work.

---

## Entity Map

```
Project
 ├── Applications
 ├── Requirements
 └── TestSuites
        └── TestCases
               └── TestSteps

TestCase
 └── TestRuns
        └── TestResults
```

---

## Entities

### Project

The top-level container for all testing work.

| Field | Type | Notes |
|---|---|---|
| id | UUID | Primary key |
| name | string | Required |
| description | string | Optional |
| createdAt | timestamp | |
| updatedAt | timestamp | |

A `Project` owns:
- `Requirements` — the functional requirements to be tested
- `TestSuites` — grouped collections of test cases
- `Applications` — the systems under test

---

### Application

Represents the system under test (SUT).

| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| projectId | UUID | FK → Project |
| name | string | |
| baseUrl | string | Base URL for browser runners |
| description | string | Optional |
| createdAt | timestamp | |
| updatedAt | timestamp | |

A `Project` may have multiple applications (e.g. web app and mobile web).

---

### Requirement

A functional requirement that tests must cover.

| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| projectId | UUID | FK → Project |
| title | string | |
| description | string | Optional |
| type | enum | `functional` · `non-functional` · `constraint` |
| status | enum | `draft` · `approved` · `deprecated` |
| createdAt | timestamp | |
| updatedAt | timestamp | |

**Status lifecycle:**
AI-generated requirements start as `draft`. A human reviewer must approve them
before they are treated as authoritative.

**Traceability:** `TestCase` records reference `requirementIds[]`.
This enables coverage queries:
- Which requirements have no covering test case?
- Which requirements are covered by a failing test?

---

### TestSuite

A logical grouping of `TestCase` records within a `Project`.

| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| projectId | UUID | FK → Project |
| name | string | |
| description | string | Optional |
| createdAt | timestamp | |
| updatedAt | timestamp | |

---

### TestCase

> **The most important domain entity.**

A `TestCase` represents **test intent** — what should be tested and how to
verify it — completely independent of execution technology.

**A `TestCase` must not be a Playwright script.**
**A `TestCase` must not contain CSS selectors, XPath, or any runner-specific locators.**
**A `TestCase` must not contain arbitrary executable code.**

| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| suiteId | UUID | FK → TestSuite |
| name | string | |
| description | string | Optional |
| type | enum | `ui` · `api` · `evaluation` — see note below |
| preconditions | JSONB (string[]) | Optional free-text list of preconditions |
| steps | JSONB | Array of `TestStep` |
| status | enum | `draft` · `approved` · `deprecated` |
| requirementIds | JSONB (UUID[]) | MVP persistence — see note below |
| createdAt | timestamp | |
| updatedAt | timestamp | |

**TestCase.type — values and meaning:**

| Value | Meaning |
|---|---|
| `ui` | Browser-based interaction test — executed by `PlaywrightRunner` or `ManualRunner` |
| `api` | HTTP API test — executed by `ApiRunner` (future) |
| `evaluation` | RAG/LLM output quality evaluation — relationship with runners TBD in Phase 11 |

For Phase 2, only `ui` is actively used. `api` and `evaluation` are defined now
so the schema accommodates them without a breaking migration later.

**TestCase.preconditions:**
A free-text list of conditions that must be true before the test can run
(e.g. `"User account exists"`). Used in manual test documentation. Automated
runners do not execute preconditions — they assume preconditions are met.

**Traceability — persistence decision note:**
The domain concept is a *collection of requirement references* (zero or more
`Requirement` IDs that this test case covers). For the MVP, this is persisted as
a JSONB array of UUIDs — a deliberate simplicity decision, not an architectural
constraint. A relational join table (`test_case_requirements`) may be introduced
in Phase 15 (Reporting + Traceability) if coverage queries become a performance or
complexity bottleneck. Do not pre-emptively introduce the join table.

**Status lifecycle:**
AI-generated test cases start as `draft`. They must be human-reviewed and
approved before being used in automated execution.

---

### TestStep

A single action within a `TestCase`. Stored as JSONB inside `TestCase.steps`.

| Field | Type | Notes |
|---|---|---|
| order | integer | Execution sequence |
| action | enum | See action vocabulary below |
| target | `TestStepTarget` | Structured semantic target — see above |
| value | string | Input value or wait duration (ms); supports `{{placeholder}}` syntax |
| condition | string | For `assert` and condition-`wait` steps. Full vocabulary: `docs/specifications/test-definition.md` |
| expectedResult | string | Optional human-readable expected outcome for this step |

**TestStepTarget — structured semantic target:**

```
target:
  type: "text" | "label" | "role" | "url" | "semantic"
  value: string
```

| Type | Meaning | Example |
|---|---|---|
| `url` | A URL or route (for `navigate`) | `{ type: "url", value: "/login" }` |
| `text` | The visible text of an element | `{ type: "text", value: "Login" }` |
| `label` | The accessible label of a form field | `{ type: "label", value: "Email address" }` |
| `role` | ARIA role + accessible name, combined as `"ariaRole:accessibleName"` | `{ type: "role", value: "button:Login" }` |
| `semantic` | Human description for AI-assisted resolution | `{ type: "semantic", value: "the main submit button" }` |

**`role` type format:** `value` must be `"ariaRole:accessibleName"` — for example
`"button:Login"`, `"link:Home"`, `"combobox:Country"`. The colon separates the
ARIA role from the accessible name. This maps directly to
`page.getByRole("button", { name: "Login" })` and eliminates ambiguity.

**Critical rule:** `target.value` must NEVER be a CSS selector, XPath expression,
or any other framework-specific locator. It must always be a human-readable
semantic description. The runner (not the TestCase) is responsible for resolving
a semantic target into an actual browser locator.

The `semantic` target type is reserved for Phase 10+ (AI Navigation) and should
not be used before the AI navigation layer is implemented.

**Action vocabulary (initial):**

| Action | Meaning |
|---|---|
| `navigate` | Go to a URL or route |
| `click` | Click an element |
| `input` | Type a value into an input |
| `select` | Choose a dropdown option |
| `assert` | Assert a condition about an element |
| `wait` | Wait for a condition or duration |
| `screenshot` | Capture a screenshot at this point |

Each runner interprets these actions in its own way:
- The `ManualRunner` presents them as human-readable instructions
- The `PlaywrightRunner` translates target type + value into Playwright locators
- Future runners may translate them to API calls or other mechanisms

**expectedResult field:**
An optional human-readable string describing what should be true after this step
executes. Used in manual test documentation and AI analysis. It is NOT used by
automated runners for assertion logic — the `condition` field on `assert` steps
drives machine-executed assertions. Both may be present on the same step.

Example:
```json
{
  "order": 5,
  "action": "assert",
  "target": { "type": "text", "value": "Dashboard" },
  "condition": "visible",
  "expectedResult": "The Dashboard page is displayed after successful login"
}
```

**Parameterization:**
Values may use `{{placeholder}}` syntax (e.g. `{{username}}`, `{{password}}`).
Placeholders are resolved at execution time — never stored as literal credentials.

---

### TestRun

A single execution of a `TestCase` against a specific `Application`.

| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| testCaseId | UUID | FK → TestCase |
| applicationId | UUID | FK → Application — which SUT this run executed against |
| runnerType | enum | `manual` · `playwright` · `api` |
| status | enum | `pending` · `running` · `passed` · `failed` · `error` |
| startedAt | timestamp | |
| completedAt | timestamp | Optional |
| metadata | JSONB | Runner-specific context (browser, viewport, environment) |

**Application context design decision:**
`applicationId` belongs on `TestRun`, not on `TestCase`. Rationale:
- A `TestCase` represents intent and must remain reusable across environments
- The same login test should run against development, staging, and production
  by specifying a different `Application` at run time — not by duplicating the test
- `TestCase` has no `applicationId`; it is application-agnostic by design
- The execution layer resolves `applicationId` → `Application.baseUrl` when
  building the `RunContext` passed to the runner

This means `TestRun` is the record that answers: "what application, at what URL,
under what runner, produced these results?"

---

### TestResult

The result of a single `TestStep` within a `TestRun`.

| Field | Type | Notes |
|---|---|---|
| id | UUID | |
| testRunId | UUID | FK → TestRun |
| stepOrder | integer | Which step produced this result |
| status | enum | `passed` · `failed` · `skipped` · `error` |
| message | string | Optional failure message or notes |
| evidence | JSONB | Screenshots, video path, console logs |
| createdAt | timestamp | |

---

## Traceability Matrix (future capability)

Once implemented, the system must support these queries:

| Query | How |
|---|---|
| Which tests cover requirement R? | `TestCase.requirementIds` contains R |
| Which requirements have no tests? | Requirements with no TestCase referencing them |
| Which requirements are currently failing? | Requirements whose covering TestCases have a failed TestRun |
| What evidence exists for a failed run? | `TestResult.evidence` for the given `TestRun` |

---

## Design Decisions

**Why add `type` and `preconditions` to TestCase?**
The canonical example in `docs/specifications/test-definition.md` has always
included these fields. Adding them to the domain table makes the documentation
consistent. `type` is an enum that enables runners to validate they can execute
a given test case. `preconditions` is free text that supports manual testing
documentation without adding implementation complexity.

**Why add `type` to Requirement?**
The AI requirement generation contract (see `docs/specifications/ai-contracts.md`)
generates a `type` field (`functional`, `non-functional`, `constraint`). For AI
output to map cleanly to the domain, the domain must accept this field.

**Why is `role` target value format `"ariaRole:accessibleName"`?**
A plain accessible name string (e.g. `"Login button"`) requires the runner to
guess the ARIA role, making locator resolution non-deterministic. The combined
format `"button:Login"` maps directly to `page.getByRole("button", { name: "Login" })`
without ambiguity. It remains human-readable and avoids introducing nested
object fields to the target structure.

**Why is `steps` stored as JSONB?**
The step structure is flexible and evolves independently of the relational schema.
Storing steps as JSONB avoids a highly normalised table that would add join cost
without providing meaningful query advantages for the current use cases.

**Why is `TestCase` status a lifecycle enum, not a boolean?**
`draft → approved → deprecated` gives future workflows (AI review queues,
audit trails) a richer state machine to work with.

**Why are `requirementIds` a JSONB array rather than a join table?**
The domain concept is a *collection of requirement references*. JSONB array is an
MVP persistence decision based on simplicity — it supports all traceability queries
needed through Phase 9. It is not an architectural constraint. A relational
join table may be introduced in Phase 15 (Reporting + Traceability) if the query
patterns justify it. Do not introduce it earlier.

**Why is `TestStepTarget` a structured object rather than a plain string?**
A plain `target: string` creates ambiguity — is "Login" the button text, its
accessible label, or something else? More critically, it leaves open the temptation
to store CSS selectors or XPath, which would tightly couple the TestCase to a
specific runner. A structured `{ type, value }` form:
1. Eliminates ambiguity about how the runner should locate the element
2. Makes it impossible to accidentally store a selector (type vocabulary has no
   selector entry)
3. Allows the PlaywrightRunner to choose the correct Playwright locator API
4. Remains fully human-readable for the ManualRunner

---

## ApplicationKnowledge — Phase 8+ Extension

`ApplicationKnowledge` is a domain entity that will be introduced in **Phase 8
(Application Explorer)**. It is **intentionally excluded from the Phase 2 schema**.

Future purpose:
```
Application
     ↓
Application Explorer Service (Phase 8 — in Sails, uses Playwright)
     ↓
ApplicationKnowledge
  - pages discovered
  - elements per page (role, label, type)
  - accessibility tree snapshot
  - screenshots
     ↓
NavigationPlanner (Phase 10 — AI workflow service)
  - uses ApplicationKnowledge + AIProvider
  - resolves 'semantic' targets
  - generates structured TestStep[] from high-level objectives
     ↓
Playwright Runner
  - executes the generated structured steps
```

The `ApplicationKnowledge` data structure contract is documented in
`docs/specifications/ai-contracts.md` under "Application Knowledge Contract".

**Do not create `ApplicationKnowledge` tables, types, or service methods before
Phase 8.** The boundary must remain clean so Phase 8 can introduce it without
breaking existing entities.

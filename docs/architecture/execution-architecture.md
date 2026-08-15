# Execution Architecture

## Core Principle

> **Test intent must be independent of test execution technology.**

A `TestCase` describes **WHAT** should be tested.
A `TestRunner` determines **HOW** it is executed.

The same `TestCase` record must be executable by any registered runner
without modification.

---

## Execution Flow

```
Canonical TestCase (structured JSON steps)
          │
          ▼
    TestRunner (interface)
          │
          ▼
    ExecutionResult
      (runner output — not persisted directly)
          │
          ▼
  TestRunOrchestrator
      (translates to domain objects and persists)
          │
          ▼
     TestRun record
          │
          ▼
   TestResult records
     (one per step)
```

Future runners slot into the same interface without changing `TestCase` or domain logic:

```
    ┌──────────┬────────────────┬────────────────┐
    ▼          ▼                ▼
Manual    Playwright          API
Runner      Runner           Runner    (future)
    └──────────┴────────────────┘
                      │
                 ExecutionResult
                      │
           TestRunOrchestrator
                      │
           TestRun + TestResults
```

**Evaluation execution model — TBD in Phase 11.**
Whether RAG/LLM evaluation implements `TestRunner` or uses a separate orchestration
pathway will be decided when the concrete evaluation domain model is designed.

---

## Runner Output — ExecutionResult

Runners must **not** return `TestRun` or `TestResult` domain objects directly.
They return an `ExecutionResult`, which is a runner-level report of what happened
during execution. The `TestRunOrchestrator` is responsible for translating this
into persisted domain records.

```typescript
// Runner output — technology-neutral execution report
interface ExecutionResult {
  status: 'passed' | 'failed' | 'error';
  stepResults: StepExecutionResult[];
  /** Runner-specific metadata (browser name, viewport, timing, etc.) */
  metadata: Record<string, unknown>;
}

interface StepExecutionResult {
  stepOrder: number;
  status: 'passed' | 'failed' | 'skipped' | 'error';
  message?: string;
  evidence?: {
    screenshotPath?: string;
    videoPath?: string;
    logs?: string[];
  };
}
```

This separation provides three benefits:
1. Runners are decoupled from the persistence model — they can be tested independently
2. Different runners may carry different evidence types without polluting the domain model
3. The orchestrator becomes the single point responsible for creating `TestRun` and `TestResult` records

---

## TestRunner Interface (conceptual)

```typescript
interface TestRunner {
  execute(testCase: TestCase, context: RunContext): Promise<ExecutionResult>;
}

interface RunContext {
  /** Resolved from TestRun.applicationId → Application.baseUrl */
  applicationBaseUrl: string;
  applicationId: string;
  parameters: Record<string, string>; // resolves {{placeholders}}
  runnerOptions?: Record<string, unknown>;
}
```

All runners receive the same `TestCase` and `RunContext`.
All runners return an `ExecutionResult`.

Runners must not modify the `TestCase`.
Runners must not persist anything — they only return `ExecutionResult`.

The `TestRunOrchestrator`:
1. Receives the run request (testCaseId, applicationId, runnerType, parameters)
2. Validates the request (testCase exists, application exists, runnerType supported)
3. Creates the `TestRun` record with `status: pending`
4. Loads the `TestCase` and `Application` from the database
5. Builds the `RunContext` (resolves `applicationId` → `Application.baseUrl`)
6. Updates `TestRun.status` to `running`
7. Selects and invokes the correct `TestRunner`
8. On completion: converts `ExecutionResult.stepResults` into `TestResult` records
9. Updates `TestRun.status` to the final outcome (`passed`, `failed`, or `error`)

**The `TestRun` record is created at step 3, before execution begins.**
This ensures that if the runner crashes mid-execution, a `TestRun` record exists
with `status: running` and can be recovered. The orchestrator must update the
status to `error` on unhandled exceptions.

---

## Manual Runner

The `ManualRunner` is a **Sails service** that manages human-driven test execution.
It does NOT render UI — that is React's responsibility.

**Sails (ManualRunner) is responsible for:**
- Providing the ordered step list to the React UI via the API
- Receiving step-level outcomes (pass/fail/skip) and tester notes from the React UI
- Creating `TestResult` records for each reported step outcome
- Finalising the `TestRun` status when all steps are reported

**React UI is responsible for:**
- Rendering each step as a human-readable instruction
- Capturing and submitting pass/fail/skip decisions and notes
- Allowing the tester to attach screenshots as evidence

This runner does not automate anything.
It is the execution path for exploratory and acceptance testing.

---

## Playwright Runner

### Deployment model

The initial `PlaywrightRunner` is an **in-process TypeScript module within the
Sails application**. There is no separate Playwright microservice.

```
Sails Application Process
  │
  └── TestRunOrchestrator
            │
            └── PlaywrightRunner (TypeScript module)
                      │
                      └── Playwright API → Browser
```

This is the correct starting point because:
- Simpler to develop, debug, and test
- No inter-process communication overhead for initial use
- Sufficient for sequential single-user test runs

**Future boundary — worker/subprocess model:**
The `PlaywrightRunner` may be moved to a worker process or subprocess in a later
phase if any of the following become requirements:
- Parallel test execution across multiple browsers
- Resource isolation (browser crashes must not kill the Sails process)
- Long-running tests that would block the Sails event loop
- Scalability under load (multiple concurrent runs)
- Fault isolation between runs

Because the runner communicates through the `TestRunner` interface and returns a
plain `ExecutionResult`, this migration can happen without changing `TestCase`,
the orchestrator contract, or the domain model.

Do not move the runner out-of-process until one of the above requirements is
confirmed. The `TestRunner` interface is the boundary that makes this migration
possible — it is not a reason to do it prematurely.

### Behaviour

- Launches a browser via Playwright
- Resolves `{{placeholder}}` values from `RunContext.parameters`
- Translates each `TestStep.action` + `TestStep.target` into the corresponding Playwright operation
- Captures screenshots at `screenshot` steps and on failure
- Captures video and browser logs if configured
- Returns an `ExecutionResult` (never writes to the database directly)

**Step translation (target.type → Playwright locator):**

| `target.type` | `target.value` format | Playwright operation |
|---|---|---|
| `url` | URL path or absolute URL | `page.goto(value)` |
| `text` | Visible element text | `page.getByText(value)` |
| `label` | Accessible label of a form field | `page.getByLabel(value)` |
| `role` | `"ariaRole:accessibleName"` e.g. `"button:Login"` | `page.getByRole(ariaRole, { name: accessibleName })` |
| `semantic` | Phase 10+ only | Resolved via AI navigation layer |

**`role` parsing:** Split `value` on the first colon — left part is the ARIA role,
right part is the accessible name. Example: `"button:Login"` →
`page.getByRole("button", { name: "Login" })`.

**Selector prohibition:** The `PlaywrightRunner` must NOT fall back to CSS
selectors or XPath when the semantic target does not match. If a target cannot
be located, the step fails with a clear error. The solution is to improve the
canonical `TestCase` target, not to add selector fallbacks.

---

## Step Action Vocabulary

Authoritative definition: `docs/specifications/test-definition.md`.

Summary for quick reference:

| Action | Description |
|---|---|
| `navigate` | Go to a URL or route |
| `click` | Click an element |
| `input` | Type a value into an input field |
| `select` | Choose a dropdown option |
| `assert` | Assert a condition about an element |
| `wait` | Duration wait (`value` in ms, no target) OR condition wait (`target` + `condition`) |
| `screenshot` | Capture a screenshot at this point |

See `docs/specifications/test-definition.md` for full action/condition vocabulary,
wait semantics, and target type rules.

---

## Placeholder Resolution

Test values use `{{placeholder}}` syntax:

```json
{ "action": "input", "target": { "type": "label", "value": "Username" }, "value": "{{username}}" }
```

Placeholders are resolved from `RunContext.parameters` at execution time.
They are **never** stored as literal credentials.
The `PlaywrightRunner` must validate that all placeholders are resolved
before execution begins, and abort with a clear error if any are missing.

---

## Future Runners

### API Runner
Interprets `TestStep` actions as HTTP requests rather than browser operations.
Suitable for API-level integration tests.

### Evaluation Runner — relationship undetermined
RAG/LLM evaluation is a different workflow from browser/API test execution.
It is unclear at this stage whether evaluation will implement the `TestRunner`
interface or will be orchestrated through a separate pathway.

This will be determined during Phase 11 (Python Evaluation Service) based on
the concrete domain model at that time. Do not pre-emptively design the
`EvaluationRunner` or force RAG evaluation into the `TestRunner` abstraction.

---

## Implementation Order

1. Domain model documented (Phase 1 — complete)
2. Domain schema created via migrations (Phase 2)
3. `ManualRunner` — Phase 5
4. `TestRunner` interface + `ExecutionResult` types + `TestRunOrchestrator` — Phase 6
5. `PlaywrightRunner` (in-process) — Phase 7
6. `ApiRunner` — future
7. Evaluation execution model — **undetermined**; to be designed in Phase 11
   based on concrete requirements. Do not assume it will implement `TestRunner`.
8. Worker/subprocess `PlaywrightRunner` — only if Phase 14 (Async Execution)
   introduces a concrete requirement for it

Do not implement runner abstractions before they are needed.
Introduce the `TestRunner` interface when the second runner is implemented (Phase 6).

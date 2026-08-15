# Test Definition Specification

## Purpose

This document defines the canonical structure of a `TestCase` and its `TestStep` records.

A `TestCase` is the single authoritative representation of test intent.
It must be independent of any specific execution technology.

---

## Canonical Test Definition

```json
{
  "id": "TC-LOGIN-001",
  "name": "Login with valid credentials",
  "type": "ui",
  "preconditions": [
    "User account exists with known credentials"
  ],
  "steps": [
    {
      "order": 1,
      "action": "navigate",
      "target": { "type": "url", "value": "/login" },
      "expectedResult": "The login page is displayed"
    },
    {
      "order": 2,
      "action": "input",
      "target": { "type": "label", "value": "Username" },
      "value": "{{username}}"
    },
    {
      "order": 3,
      "action": "input",
      "target": { "type": "label", "value": "Password" },
      "value": "{{password}}"
    },
    {
      "order": 4,
      "action": "click",
      "target": { "type": "text", "value": "Login" }
    },
    {
      "order": 5,
      "action": "assert",
      "target": { "type": "text", "value": "Dashboard" },
      "condition": "visible",
      "expectedResult": "The Dashboard page is displayed after successful login"
    }
  ]
}
```

> This is the conceptual form. The exact database schema is defined in the
> migration files under `backend/db/migrations/`. The schema must reflect
> this structure, not the other way around.

---

## TestCase Metadata Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | UUID | Yes | Unique identifier |
| `suiteId` | UUID | Yes | FK → TestSuite |
| `name` | string | Yes | Short test name |
| `description` | string | No | Detailed test description |
| `type` | enum | Yes | `ui` · `api` · `evaluation` |
| `preconditions` | string[] | No | Free-text preconditions (documentation only) |
| `status` | enum | Yes | `draft` · `approved` · `deprecated` |
| `requirementIds` | UUID[] | No | Requirements this test covers (JSONB MVP) |
| `steps` | TestStep[] | Yes | The test intent as structured steps |

**`type` values:**

| Value | Meaning |
|---|---|
| `ui` | Browser-based interaction — runs on `ManualRunner` or `PlaywrightRunner` |
| `api` | HTTP API test — runs on `ApiRunner` (future) |
| `evaluation` | RAG/LLM quality evaluation — execution model TBD in Phase 11 |

**`preconditions`:** Documentation only. Automated runners assume preconditions
are satisfied. `ManualRunner` presents them to the tester before execution begins.

---

## TestStep Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `order` | integer | Yes | Execution sequence (1-based) |
| `action` | enum | Yes | The operation to perform |
| `target` | `TestStepTarget` | Depends on action | What to act on (see table below) |
| `value` | string | Depends on action | Input value or wait duration; supports `{{placeholder}}` |
| `condition` | string | For `assert` and condition-`wait` | Machine-executable assertion type (see vocabulary below) |
| `expectedResult` | string | No | Human-readable expected outcome |

### TestStepTarget

The `target` field is a structured object — never a CSS selector, XPath, or
framework-specific locator:

```
{ "type": "<type>", "value": "<human-readable value>" }
```

| Type | Use with | Value format | Example |
|---|---|---|---|
| `url` | `navigate` | URL path or absolute URL | `{ "type": "url", "value": "/login" }` |
| `text` | `click`, `assert`, `wait` | Visible element text | `{ "type": "text", "value": "Login" }` |
| `label` | `input`, `select`, `assert` | Accessible label of field | `{ "type": "label", "value": "Email address" }` |
| `role` | `click`, `assert` | `"ariaRole:accessibleName"` | `{ "type": "role", "value": "button:Login" }` |
| `semantic` | Future (Phase 10+) | Natural-language description | `{ "type": "semantic", "value": "the main submit button" }` |

**`role` type format:** The `value` must be `"ariaRole:accessibleName"`, for
example `"button:Login"`, `"link:Home"`, `"combobox:Country"`. The colon is
the separator. This format maps directly to `page.getByRole("button", { name: "Login" })`
without requiring the runner to guess the ARIA role.

**The `semantic` type is reserved for Phase 10 (AI Navigation) and must not be
used before the AI navigation layer is implemented.**

Each runner resolves the target in its own way:
- `ManualRunner` — renders `type` + `value` as a human-readable instruction
- `PlaywrightRunner` — maps `type` to the appropriate Playwright locator API

## TestStep Action Vocabulary

| Action | `target` required | `value` required | `condition` required | Description |
|---|---|---|---|---|
| `navigate` | Yes (type: `url`) | — | — | Navigate to a URL or route |
| `click` | Yes (type: `text`, `label`, or `role`) | — | — | Click an element |
| `input` | Yes (type: `label`) | Yes | — | Type a value into an input |
| `select` | Yes (type: `label`) | Yes | — | Choose a dropdown option |
| `assert` | Yes | — | Yes | Assert a condition about an element |
| `wait` | See below | See below | See below | Wait for a duration or a condition |
| `screenshot` | — | — | — | Capture a screenshot at this point |

### Wait action — two forms

The `wait` action has two distinct uses. Do not mix them.

**Duration wait** — pause for a fixed number of milliseconds:

```json
{
  "order": 3,
  "action": "wait",
  "value": "1500",
  "expectedResult": "Allow the animation to complete"
}
```

- `value` is the duration in milliseconds (as a string)
- `target` is omitted
- `condition` is omitted
- `ManualRunner`: presents as "Wait 1500ms"
- `PlaywrightRunner`: calls `page.waitForTimeout(1500)`

**Condition wait** — wait until an element satisfies a condition:

```json
{
  "order": 4,
  "action": "wait",
  "target": { "type": "text", "value": "Loading..." },
  "condition": "hidden",
  "expectedResult": "Loading indicator disappears"
}
```

- `target` identifies the element to watch
- `condition` specifies the state to wait for (same vocabulary as `assert`)
- `value` is omitted
- `ManualRunner`: presents as "Wait until [element] is [condition]"
- `PlaywrightRunner`: polls with `expect(locator).to[Condition]()` until satisfied

### Condition values for `assert`

| Condition | Meaning |
|---|---|
| `visible` | Element is visible in the viewport |
| `hidden` | Element is not visible |
| `contains` | Element text contains `value` |
| `equals` | Element text exactly equals `value` |
| `enabled` | Element is enabled (not disabled) |
| `disabled` | Element is disabled |
| `checked` | Checkbox/radio is checked |

## expectedResult vs condition

These two fields are distinct and complementary:

| Field | Purpose | Used by |
|---|---|---|
| `condition` | Machine-executable assertion type (`visible`, `contains`, `equals`) | Automated runners (PlaywrightRunner, ApiRunner) |
| `expectedResult` | Human-readable description of what should be true after this step | Manual testing, AI analysis, test documentation |

Both may appear on the same step. Only `condition` drives automated assertion
logic. `expectedResult` is documentation — it does not affect execution.

---

## Parameterization

Test values may reference runtime parameters using `{{placeholder}}` syntax:

```json
{ "action": "input", "target": { "type": "label", "value": "Email" }, "value": "{{email}}" }
```

Rules:
- Placeholders are resolved at execution time from `RunContext.parameters`
- Placeholders must **never** be stored as literal credentials in the database
- The execution engine must validate that all placeholders are resolved before running
- Missing placeholder values must abort execution with a clear error

---

## TestCase Types (initial)

| Type | Description |
|---|---|
| `ui` | Browser-based interaction test |
| `api` | HTTP API test (future) |
| `evaluation` | RAG/LLM output quality test (future) |

---

## Status Lifecycle

AI generation is an **event** that creates a record with `status: draft`.
`"Generated"` is not a stored status value — it is the description of the
triggering action.

The stored status values are:

| Status | Meaning |
|---|---|
| `draft` | Created (manually or by AI) but not yet reviewed |
| `approved` | Human-reviewed and approved for production use |
| `deprecated` | Retired; retained for historical traceability |

Lifecycle flow:

```
AI generation event  ←  or  →  Manual creation event
          ↓
       draft
          ↓
    Human Review
          ↓
     ┌──────┴────────┐
     ▼              ▼
  approved        Rejected
     ▼           (discarded or
  (in use)         archived)
     ▼
  deprecated
```

- Only `approved` test cases are included in automated scheduled runs
- `draft` test cases may be run manually for review purposes
- `deprecated` test cases are excluded from active suites but retained for traceability

---

## Evolution Note

This specification has been reviewed and updated in Phase 1.

The following items from the initial draft have been resolved:
- **TestStepTarget** — structured `{ type, value }` format adopted
- **`role` target format** — `"ariaRole:accessibleName"` (e.g., `"button:Login"`)
- **`expectedResult`** — optional human-readable outcome field added
- **`wait` semantics** — duration wait and condition wait clearly separated
- **TestCase `type` and `preconditions`** — added to domain model and this specification
- **Status lifecycle** — `"Generated"` clarified as an event, not a stored status

Areas that remain open for future phases:
- **Preconditions** — may become structured entities with execution hooks rather than free text
- **Data sets** — parametrized test cases may reference named data sets
- **Metadata** — tags, priority, estimated duration
- **`semantic` target type** — enabled by AI navigation (Phase 10)
- **`api` and `evaluation` TestCase types** — activated in their respective phases

Document changes to this specification with a version note before changing the
implementation.

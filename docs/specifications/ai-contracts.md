# AI Contracts

## Purpose

This document defines how the platform interacts with AI providers and
how AI-generated content flows through the system.

---

## Core Rules

1. AI must not be tightly coupled to a single vendor
2. All AI calls go through an `AIProvider` abstraction
3. AI-generated content is **draft/untrusted** until human-reviewed
4. AI must produce structured output matching domain schemas — not arbitrary prose
5. AI-generated actions must be structured step definitions — not executable code

---

## AIProvider — LLM Transport Abstraction

The `AIProvider` interface abstracts **LLM communication only**. It does not
know about requirements, test cases, or domain concepts.

```typescript
// Low-level: LLM communication only
interface AIProvider {
  /**
   * Send a prompt and receive a text completion.
   * Used by higher-level workflow services.
   */
  complete(prompt: string, options?: CompletionOptions): Promise<string>;

  /**
   * Send a prompt and receive a structured JSON response validated
   * against the provided schema.
   */
  completeStructured<T>(
    prompt: string,
    schema: JsonSchema,
    options?: CompletionOptions
  ): Promise<T>;
}

interface CompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}
```

Concrete implementations:
- `OpenAIProvider` — uses OpenAI API
- `GeminiProvider` — uses Google Gemini API

The active provider is selected via the `AI_PROVIDER` environment variable.
The provider name must never be hard-coded in domain logic or workflow services.

---

## AI Workflow Services

Application-level AI capabilities are implemented as **separate workflow services**
that use `AIProvider` internally. They own the prompts, the domain schemas, and
the validation logic. They do not inherit from or extend `AIProvider`.

```
AIProvider
   │  (LLM communication)
   └── used by → RequirementExtractor
   └── used by → TestCaseGenerator
   └── used by → NavigationPlanner     (Phase 10+)
   └── used by → FailureAnalyzer        (future)
```

### RequirementExtractor (Phase 9)

Extracts `Requirement` drafts from a BRD document.

```
BRD document text
      ↓
RequirementExtractor
      ↓
AIProvider.completeStructured()
      ↓
GeneratedRequirement[]
      ↓
   Draft
```

### TestCaseGenerator (Phase 9)

Generates `TestCase` drafts from an approved `Requirement`.

```
Approved Requirement
      ↓
TestCaseGenerator
      ↓
AIProvider.completeStructured()
      ↓
GeneratedTestCase[]
      ↓
   Draft
```

### NavigationPlanner (Phase 10+)

Generates structured `TestStep[]` from a test objective, using
`ApplicationKnowledge` to reason about available UI elements.

```
Test objective + ApplicationKnowledge
      ↓
NavigationPlanner
      ↓
AIProvider.completeStructured()
      ↓
TestStep[] (structured, validated against action vocabulary)
      ↓
Human Review
      ↓
 Approved
```

### FailureAnalyzer (future)

Analyses a failed `TestRun` and its `TestResult` records to suggest a cause.

**Do not implement any of these workflow services before their phase.**
Their interfaces will be designed at implementation time based on the
accepted architecture at that point.

---

## AI-Generated Content Lifecycle

AI generation is an **event** that creates a domain record with `status: draft`.
`"Generated"` is not a persistent status value — it describes how the draft
was created.

The stored status values for both `Requirement` and `TestCase` are:
`draft` · `approved` · `deprecated`

```
AI generation event
      ↓
    draft        ←  same status as manually created draft
      ↓
 Human Review UI
      ↓
  ┌─────┴──────┐
  ▼            ▼
approved     Rejected
  ▼           (discarded or archived for feedback)
Production Use
```

**Rules:**
- AI output is never automatically promoted to `approved`
- `draft` content may be previewed but must not be executed in automated CI runs
- Rejected content is discarded (or optionally archived for feedback loops)
- The `draft` status is indistinguishable from a manually created draft at the
  persistence level; origin (AI vs. manual) may be tracked in `metadata` JSONB
  if needed in a future phase

---

## Structured Output Contract

AI must return structured JSON matching domain schemas, not prose.

### Requirement generation

Input: BRD text
Output: `GeneratedRequirement[]` matching the `Requirement` domain entity fields:
```json
[
  {
    "title": "User can log in with valid credentials",
    "description": "The system must allow users to authenticate using email and password.",
    "type": "functional"
  }
]
```

**`type` values:** `"functional"` · `"non-functional"` · `"constraint"`
These map directly to the `Requirement.type` field in the domain model.

All generated requirements are created with `status: draft`.
AI generation is the event; `draft` is the initial stored status.
```

### Test case generation

Input: `Requirement`
Output: `GeneratedTestCase[]` with structured `TestStepTarget` on every step:
```json
[
  {
    "name": "Login with valid credentials",
    "description": "Verify that a user with valid credentials can log in.",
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
        "target": { "type": "label", "value": "Email" },
        "value": "{{email}}"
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
]
```

All generated steps must use the action vocabulary and `TestStepTarget` format
defined in `docs/specifications/test-definition.md`.

AI must not output Playwright code, CSS selectors, or XPath.
AI must not use the `semantic` target type until Phase 10 is implemented.

---

## Navigation Modes (future — Phase 10)

### Explicit
User provides the full navigation path. AI is not involved.

```json
{
  "steps": [
    { "order": 1, "action": "navigate", "target": { "type": "url", "value": "/login" } }
  ]
}
```

### Assisted
User provides a goal. `NavigationPlanner` generates the navigation steps.

```json
{ "goal": "Navigate to the login page and submit the login form" }
```
→ `NavigationPlanner` uses `AIProvider` and returns structured `TestStep[]`

### Autonomous
`NavigationPlanner` infers navigation from the test objective and the
application knowledge base (built by the Application Explorer in Phase 8).

```json
{ "objective": "Verify the login flow" }
```
→ `NavigationPlanner` uses `ApplicationKnowledge` to determine navigation steps

In all modes, output is structured `TestStep[]` — never executable code.
In all modes, the `semantic` target type is available only after Phase 10 is implemented.

---

## Application Knowledge Contract (future — Phase 8+)

When the Application Explorer crawls the SUT, it produces:

```typescript
interface ApplicationKnowledge {
  applicationId: string;
  pages: PageKnowledge[];
  capturedAt: string;
}

interface PageKnowledge {
  url: string;
  title: string;
  elements: ElementSummary[];
  screenshot?: string;
  accessibilityTree?: string;
}

interface ElementSummary {
  role: string;      // button, input, link, etc.
  label: string;     // accessible name
  type?: string;     // input type
  href?: string;     // for links
}
```

The AI receives `ApplicationKnowledge` to reason about navigation.
It must not receive raw HTML or DOM trees — only the structured summary.

---

## Security

- AI API keys are stored in environment variables only (`OPENAI_API_KEY`, `GEMINI_API_KEY`)
- Keys are never logged, returned in API responses, or committed to source control
- All AI responses are treated as untrusted until validated against the domain schema
- AI-generated `TestStep` actions are validated against the known action vocabulary before storage
- Unknown action values are rejected — they are not executed or stored

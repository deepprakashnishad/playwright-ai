/**
 * src/types/domain.ts
 *
 * Core domain interfaces for the AI Testing Platform.
 *
 * These are plain TypeScript interfaces — no ORM decorators, no framework
 * coupling. They represent the canonical shape of domain entities.
 *
 * Persistence (Knex), transport (REST), and execution (Runners) map to/from
 * these interfaces. The domain is the source of truth.
 *
 * DOMAIN INDEPENDENCE RULE: These types must not reference Playwright, OpenAI,
 * RAGAS, CSS selectors, XPath, or any infrastructure concern.
 */

// ── Shared ───────────────────────────────────────────────────────────────────

export type UUID = string;
export type ISODateString = string;

// ── Project ──────────────────────────────────────────────────────────────────

export interface Project {
  id: UUID;
  name: string;
  description?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ── Application ───────────────────────────────────────────────────────────────

/**
 * Represents a system under test (SUT) within a project.
 * TestCase is application-agnostic; the application is resolved at run time
 * via TestRun.applicationId.
 */
export interface Application {
  id: UUID;
  projectId: UUID;
  name: string;
  /** Base URL used by the PlaywrightRunner and ManualRunner for navigation. */
  baseUrl: string;
  description?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ── Requirement ──────────────────────────────────────────────────────────────

export type RequirementType = 'functional' | 'non-functional' | 'constraint';
export type RequirementStatus = 'draft' | 'approved' | 'deprecated';

/**
 * A functional or non-functional requirement that test cases must cover.
 * AI generation creates requirements with status 'draft'; human review is
 * required before promotion to 'approved'.
 */
export interface Requirement {
  id: UUID;
  projectId: UUID;
  title: string;
  description?: string;
  type: RequirementType;
  status: RequirementStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ── TestSuite ─────────────────────────────────────────────────────────────────

export interface TestSuite {
  id: UUID;
  projectId: UUID;
  name: string;
  description?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ── TestCase ──────────────────────────────────────────────────────────────────

export type TestCaseType = 'ui' | 'api' | 'evaluation';
export type TestCaseStatus = 'draft' | 'approved' | 'deprecated';

/**
 * A TestCase represents TEST INTENT — what should be tested and how to verify
 * it — completely independent of execution technology.
 *
 * PROHIBITED inside a TestCase or TestStep:
 *   - CSS selectors, XPath, Playwright API calls
 *   - Browser-specific implementation details
 *   - Arbitrary executable JavaScript
 *   - Any runner-specific syntax
 *
 * AI generation creates test cases with status 'draft'; human review is
 * required before promotion to 'approved'.
 */
export interface TestCase {
  id: UUID;
  suiteId: UUID;
  name: string;
  description?: string;
  type: TestCaseType;
  /**
   * Free-text preconditions (documentation only).
   * Automated runners assume preconditions are satisfied.
   * MVP persistence: JSONB string array.
   */
  preconditions?: string[];
  /** Canonical step definitions. Runner-agnostic, semantic targets only. */
  steps: TestStep[];
  status: TestCaseStatus;
  /**
   * Requirement UUIDs this test case covers.
   * MVP persistence: JSONB UUID array.
   * A relational join table may be introduced in Phase 15 if needed.
   */
  requirementIds: UUID[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ── TestStep ──────────────────────────────────────────────────────────────────

export type TestStepAction =
  | 'navigate'    // Go to a URL or route
  | 'click'       // Click an element
  | 'input'       // Type into an input
  | 'select'      // Select a dropdown option
  | 'assert'      // Assert a condition about an element
  | 'wait'        // Wait for a duration OR wait for an element condition
  | 'screenshot'; // Capture a screenshot

export type TestStepTargetType = 'url' | 'text' | 'label' | 'role' | 'semantic';

/**
 * Structured semantic target — never a CSS selector, XPath, or locator.
 *
 * type: 'url'      — URL path or absolute URL (used with 'navigate')
 * type: 'text'     — Visible element text
 * type: 'label'    — Accessible label of a form field
 * type: 'role'     — ARIA role + accessible name; value format: "ariaRole:accessibleName"
 *                    e.g. "button:Login", "link:Home", "combobox:Country"
 * type: 'semantic' — Natural-language description; RESERVED for Phase 10 (AI Navigation).
 *                    Must not be used before the AI navigation layer is implemented.
 */
export interface TestStepTarget {
  type: TestStepTargetType;
  value: string;
}

/**
 * A single runner-agnostic action within a TestCase.
 * Stored as JSONB inside test_cases.steps.
 *
 * target is present only when the action requires one.
 * Duration 'wait' (value = ms string) and 'screenshot' may omit target.
 *
 * condition: used by 'assert' and condition-'wait'.
 *   Vocabulary (authoritative): docs/specifications/test-definition.md
 *   Values: 'visible' | 'hidden' | 'contains' | 'equals' | 'enabled' | 'disabled' | 'checked'
 *
 * expectedResult: optional human-readable outcome description.
 *   Used for manual testing documentation and AI analysis.
 *   Does NOT drive automated assertion logic.
 */
export interface TestStep {
  order: number;
  action: TestStepAction;
  target?: TestStepTarget;
  /** Input value or wait duration in ms (as string); supports {{placeholder}} syntax. */
  value?: string;
  /** Machine-executable assertion/wait condition. */
  condition?: string;
  /** Human-readable expected outcome. Never used by automated runners for assertion. */
  expectedResult?: string;
}

// ── TestRun ───────────────────────────────────────────────────────────────────

/**
 * runner_type values:
 *   'manual'     — human tester via ManualRunner (Phase 5)
 *   'playwright' — automated browser execution via PlaywrightRunner (Phase 7)
 *   'api'        — HTTP API execution via ApiRunner (future)
 *
 * Note: evaluation execution model is TBD in Phase 11. No 'evaluation'
 * runner type is introduced until the model is determined.
 */
export type RunnerType = 'manual' | 'playwright' | 'api';

/**
 * TestRun status lifecycle:
 *   'pending'  — created by orchestrator before execution begins
 *   'running'  — execution in progress
 *   'passed'   — all steps passed
 *   'failed'   — one or more steps failed
 *   'error'    — unexpected execution error
 */
export type TestRunStatus = 'pending' | 'running' | 'passed' | 'failed' | 'error';

/**
 * A single execution of a TestCase against a specific Application.
 *
 * applicationId is REQUIRED — records which SUT was executed against.
 * This keeps TestCase reusable across applications and environments.
 *
 * The TestRunOrchestrator creates this record with status 'pending'
 * BEFORE invoking the runner.
 */
export interface TestRun {
  id: UUID;
  testCaseId: UUID;
  /** FK → applications.id — resolved to Application.baseUrl at execution time. */
  applicationId: UUID;
  runnerType: RunnerType;
  status: TestRunStatus;
  startedAt?: ISODateString;
  completedAt?: ISODateString;
  /** Runner-specific context: browser, viewport, parameters, etc. */
  metadata?: Record<string, unknown>;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ── TestResult ────────────────────────────────────────────────────────────────

export type StepResultStatus = 'passed' | 'failed' | 'skipped' | 'error';

/**
 * Evidence captured during step execution.
 * Stored as JSONB in test_results.evidence.
 */
export interface Evidence {
  screenshotPath?: string;
  videoPath?: string;
  /** Browser console logs or tester notes. */
  logs?: string[];
}

/**
 * Step-level result within a TestRun.
 * Created by the TestRunOrchestrator from ExecutionResult.stepResults.
 * Runners do not write TestResult records directly.
 */
export interface TestResult {
  id: UUID;
  testRunId: UUID;
  stepOrder: number;
  status: StepResultStatus;
  /** Failure message, tester notes, or error description. */
  message?: string;
  evidence?: Evidence;
  createdAt: ISODateString;
}


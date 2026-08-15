import type { Knex } from 'knex';

/**
 * Migration: create test_runs table
 *
 * A single execution of a TestCase against a specific Application.
 *
 * application_id is REQUIRED — it records which SUT the run executed against.
 * This keeps TestCase reusable across environments.
 *
 * The TestRunOrchestrator creates the TestRun record with status 'pending'
 * BEFORE execution begins.
 *
 * runner_type values: 'manual' | 'playwright' | 'api'
 * Note: evaluation execution model is TBD in Phase 11; no 'evaluation' runner
 *   type is introduced here.
 *
 * status values: 'pending' | 'running' | 'passed' | 'failed' | 'error'
 *
 * metadata — JSONB for runner-specific context (browser, viewport, etc.)
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('test_runs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('test_case_id')
      .notNullable()
      .references('id')
      .inTable('test_cases')
      .onDelete('CASCADE');
    table
      .uuid('application_id')
      .notNullable()
      .references('id')
      .inTable('applications')
      .onDelete('RESTRICT');
    table
      .enum('runner_type', ['manual', 'playwright', 'api'])
      .notNullable();
    table
      .enum('status', ['pending', 'running', 'passed', 'failed', 'error'])
      .notNullable()
      .defaultTo('pending');
    table.timestamp('started_at').nullable();
    table.timestamp('completed_at').nullable();
    // Runner-specific context: browser, viewport, parameters, etc.
    table.jsonb('metadata').nullable();
    table.timestamps(true, true);

    // Query paths: runs for a test case; runs for an application; filter by status
    table.index(['test_case_id'], 'idx_test_runs_test_case_id');
    table.index(['application_id'], 'idx_test_runs_application_id');
    table.index(['status'], 'idx_test_runs_status');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('test_runs');
}

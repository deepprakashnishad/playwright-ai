import type { Knex } from 'knex';

/**
 * Migration: create test_results table
 *
 * The step-level result of a single TestStep within a TestRun.
 * Created by the TestRunOrchestrator after translating ExecutionResult.stepResults.
 *
 * status values: 'passed' | 'failed' | 'skipped' | 'error'
 *
 * evidence — JSONB containing screenshots, video paths, console logs.
 *   Structure: { screenshotPath?, videoPath?, logs?: string[] }
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('test_results', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('test_run_id')
      .notNullable()
      .references('id')
      .inTable('test_runs')
      .onDelete('CASCADE');
    // Identifies which step this result corresponds to
    table.integer('step_order').notNullable();
    table
      .enum('status', ['passed', 'failed', 'skipped', 'error'])
      .notNullable();
    // Human-readable failure message, tester notes, or error description
    table.text('message').nullable();
    // Screenshots, video path, browser logs
    table.jsonb('evidence').nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());

    // Query path: all results for a test run
    table.index(['test_run_id'], 'idx_test_results_test_run_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('test_results');
}

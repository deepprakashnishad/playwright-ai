import type { Knex } from 'knex';

/**
 * Migration: create test_cases table
 *
 * The canonical TestCase represents TEST INTENT only.
 * It must not contain runner-specific code, CSS selectors, or XPath.
 *
 * steps — JSONB array of TestStep objects.
 *   Each TestStep has: order, action, target?, value?, condition?, expectedResult?
 *   target (when present) is { type: 'url'|'text'|'label'|'role'|'semantic', value: string }
 *   'semantic' target type is reserved for Phase 10 (AI Navigation).
 *   'role' value format is "ariaRole:accessibleName" e.g. "button:Login"
 *
 * preconditions — JSONB array of free-text strings (documentation only;
 *   automated runners assume preconditions are satisfied).
 *
 * requirement_ids — JSONB array of requirement UUIDs (MVP persistence decision;
 *   a relational join table may be introduced in Phase 15 if needed).
 *
 * type values: 'ui' | 'api' | 'evaluation'
 * status values: 'draft' | 'approved' | 'deprecated'
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('test_cases', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('suite_id')
      .notNullable()
      .references('id')
      .inTable('test_suites')
      .onDelete('CASCADE');
    table.string('name').notNullable();
    table.text('description').nullable();
    table
      .enum('type', ['ui', 'api', 'evaluation'])
      .notNullable()
      .defaultTo('ui');
    // Canonical step definitions — runner-agnostic, semantic targets only
    table.jsonb('steps').notNullable().defaultTo('[]');
    // Free-text preconditions; documentation only
    table.jsonb('preconditions').nullable();
    // MVP traceability: JSONB array of requirement UUIDs
    table.jsonb('requirement_ids').notNullable().defaultTo('[]');
    table
      .enum('status', ['draft', 'approved', 'deprecated'])
      .notNullable()
      .defaultTo('draft');
    table.timestamps(true, true);

    // Query paths: list cases for a suite; filter by status
    table.index(['suite_id'], 'idx_test_cases_suite_id');
    table.index(['status'], 'idx_test_cases_status');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('test_cases');
}

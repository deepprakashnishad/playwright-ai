import type { Knex } from 'knex';

/**
 * Migration: create applications table
 *
 * Represents a system under test (SUT) within a project.
 * A project may have multiple applications.
 *
 * application_id is referenced by test_runs to record which SUT was
 * executed against — keeping TestCase reusable across environments.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('applications', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('project_id')
      .notNullable()
      .references('id')
      .inTable('projects')
      .onDelete('CASCADE');
    table.string('name').notNullable();
    table.string('base_url').notNullable();
    table.text('description').nullable();
    table.timestamps(true, true);

    // Query path: list applications for a project
    table.index(['project_id'], 'idx_applications_project_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('applications');
}

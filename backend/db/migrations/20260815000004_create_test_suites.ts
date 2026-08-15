import type { Knex } from 'knex';

/**
 * Migration: create test_suites table
 *
 * A logical grouping of test cases within a project.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('test_suites', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('project_id')
      .notNullable()
      .references('id')
      .inTable('projects')
      .onDelete('CASCADE');
    table.string('name').notNullable();
    table.text('description').nullable();
    table.timestamps(true, true);

    // Query path: list suites for a project
    table.index(['project_id'], 'idx_test_suites_project_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('test_suites');
}

import type { Knex } from 'knex';

/**
 * Migration: create requirements table
 *
 * A functional requirement that test cases must cover.
 * AI-generated requirements start as 'draft' until human-reviewed.
 *
 * type values: 'functional' | 'non-functional' | 'constraint'
 * status values: 'draft' | 'approved' | 'deprecated'
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('requirements', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('project_id')
      .notNullable()
      .references('id')
      .inTable('projects')
      .onDelete('CASCADE');
    table.string('title').notNullable();
    table.text('description').nullable();
    table
      .enum('type', ['functional', 'non-functional', 'constraint'])
      .notNullable();
    table
      .enum('status', ['draft', 'approved', 'deprecated'])
      .notNullable()
      .defaultTo('draft');
    table.timestamps(true, true);

    // Query paths: list requirements for a project; filter by status
    table.index(['project_id'], 'idx_requirements_project_id');
    table.index(['status'], 'idx_requirements_status');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('requirements');
}

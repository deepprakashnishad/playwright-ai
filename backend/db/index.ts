/**
 * db/index.ts — Singleton Knex instance.
 *
 * Import this wherever database access is needed in services/controllers.
 * All queries run through Knex; schema changes go through migrations.
 */

import Knex from 'knex';
import knexConfig from '../knexfile';

const env = process.env.NODE_ENV ?? 'development';

if (!knexConfig[env]) {
  throw new Error(
    `No Knex config found for environment "${env}". ` +
      `Check knexfile.ts and ensure NODE_ENV is set correctly.`
  );
}

const db = Knex(knexConfig[env]);

export default db;

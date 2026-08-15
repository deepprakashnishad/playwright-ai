/**
 * knexfile.ts — Knex.js configuration for database access and migrations.
 *
 * All schema changes must go through migrations.
 * Run via: npm run migrate:latest / migrate:rollback / migrate:make <name>
 */

import type { Knex } from 'knex';
import 'dotenv/config';

const config: { [env: string]: Knex.Config } = {
  development: {
    client: 'postgresql',
    connection: {
      connectionString: process.env.DATABASE_URL,
    },
    pool: { min: 2, max: 10 },
    migrations: {
      directory: './db/migrations',
      extension: 'ts',
      loadExtensions: ['.ts'],
    },
    seeds: {
      directory: './db/seeds',
      extension: 'ts',
      loadExtensions: ['.ts'],
    },
  },

  test: {
    client: 'postgresql',
    connection: {
      connectionString:
        process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL,
    },
    pool: { min: 1, max: 5 },
    migrations: {
      directory: './db/migrations',
      extension: 'ts',
      loadExtensions: ['.ts'],
    },
    seeds: {
      directory: './db/seeds',
    },
  },

  production: {
    client: 'postgresql',
    connection: {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    },
    pool: { min: 2, max: 20 },
    migrations: {
      directory: './db/migrations',
    },
  },
};

export default config;

/**
 * app.ts — Sails.js application entry point.
 *
 * Registers ts-node (already active since we're run by ts-node),
 * loads environment variables, and lifts the Sails application.
 */

import 'dotenv/config';
import path from 'path';

// ts-node is already active (this file is executed by ts-node).
// When Sails loads controllers/services via require(), ts-node's
// require hook is active, so .ts files compile transparently.

// eslint-disable-next-line @typescript-eslint/no-require-imports
const Sails = require('sails');

Sails.lift(
  {
    // Ensure TypeScript files are discovered by Sails' module loader.
    moduleFileExtensions: ['js', 'ts', 'json'],

    // Override the port from environment if set.
    port: parseInt(process.env.PORT ?? '1337', 10),

    // Explicitly set the appPath so Sails can find config/ and api/.
    appPath: path.resolve(__dirname),
  },
  (err: Error | null) => {
    if (err) {
      console.error('[sails] Could not lift application:', err);
      process.exit(1);
    }
  }
);

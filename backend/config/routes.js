/**
 * config/routes.js — Sails.js explicit route bindings.
 *
 * All routes are versioned under /api/v1/.
 * See: https://sailsjs.com/documentation/concepts/routes
 */

module.exports.routes = {
  // ── Health ──────────────────────────────────────────────────────────────
  'GET /api/v1/health': 'HealthController.status',

  // ── Projects ─────────────────────────────────────────────────────────────
  // (Routes will be added in step 3 — Sails API foundation)

  // ── Requirements ─────────────────────────────────────────────────────────

  // ── Test Suites ──────────────────────────────────────────────────────────

  // ── Test Cases ───────────────────────────────────────────────────────────

  // ── Test Runs ────────────────────────────────────────────────────────────

  // ── Applications ─────────────────────────────────────────────────────────
};

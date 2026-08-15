/**
 * config/security.js — CORS and other security settings.
 *
 * See: https://sailsjs.com/documentation/reference/configuration/sails-config-security
 */

const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS
  ? process.env.CORS_ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : ['http://localhost:5173'];

module.exports.security = {
  cors: {
    allRoutes: true,
    allowOrigins: allowedOrigins,
    allowCredentials: false,
    allowRequestHeaders:
      'content-type, authorization, accept, x-requested-with',
  },
};

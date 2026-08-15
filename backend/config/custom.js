/**
 * config/custom.js — Application-level custom configuration.
 *
 * Values here are accessible via sails.config.custom.*
 * Environment-specific secrets should come from .env, not this file.
 */

module.exports.custom = {
  /**
   * URL of the Python evaluation service (FastAPI).
   * Sails calls this service for RAGAS / LLM evaluation tasks.
   */
  evaluationServiceUrl:
    process.env.EVALUATION_SERVICE_URL || 'http://localhost:8000',

  /**
   * AI provider to use for generation tasks.
   * Supported values: 'openai' | 'gemini'
   * The actual API key is read from OPENAI_API_KEY or GEMINI_API_KEY.
   */
  aiProvider: process.env.AI_PROVIDER || 'openai',
};

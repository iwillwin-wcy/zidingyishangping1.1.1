'use strict';

function parseList(envVal) {
  if (!envVal || typeof envVal !== 'string') return [];
  return envVal.split(',').map((s) => s.trim()).filter(Boolean);
}

module.exports = {
  extraOrigins: parseList(process.env.CORS_ORIGINS),
  isAllowedOrigin(origin) {
    // Local pure Express default: allow any origin unless CORS_ORIGINS is configured.
    if (!origin) return true;
    if (!this.extraOrigins.length) return true;
    return this.extraOrigins.includes(origin);
  }
};

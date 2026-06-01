'use strict';

const corsCfg = require('../config/cors');

function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;
  const allow = !origin || corsCfg.isAllowedOrigin(origin);

  if (allow && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (allow) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Yaoxing-Token',
      'Accept',
      'Accept-Encoding'
    ].join(', ')
  );
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
}

module.exports = { corsMiddleware };

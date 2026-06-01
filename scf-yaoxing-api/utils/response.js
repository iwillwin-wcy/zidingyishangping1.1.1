'use strict';

function ok(res, data, code = 0, message = 'ok') {
  res.status(200).json({ code, msg: message, data });
}

function fail(res, status, message, code = -1, data = null) {
  res.status(status).json({ code, msg: message, data });
}

module.exports = { ok, fail };

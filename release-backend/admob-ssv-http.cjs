'use strict';

// Server-only transport. Mount behind an HTTPS proxy that preserves req.url,
// disables query logging and rate-limits requests. Never bundle into Android.
function createAdMobSsvHandler(authority) {
  if (typeof authority?.grant !== 'function') throw new TypeError('reward authority required');
  return async function handleAdMobSsv(req, res) {
    function send(status, extra = {}) {
      res.writeHead(status, {
        'Cache-Control': 'no-store',
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        ...extra
      });
      res.end(status === 200 ? 'OK' : '');
    }
    const target = req.url;
    const separator = typeof target === 'string' ? target.indexOf('?') : -1;
    const path = separator < 0 ? target : target.slice(0, separator);
    if (path !== '/admob/ssv') return send(404);
    if (req.method !== 'GET') return send(405, { Allow: 'GET' });
    // Do not URI-decode, sort or rebuild the query: order and escape spelling
    // are part of the byte sequence Google signs.
    const raw = separator < 0 ? '' : target.slice(separator + 1);
    if (raw.length < 1 || raw.length > 4096 || !/^[\x21-\x7e]+$/.test(raw) || /[?#]/.test(raw)) {
      return send(400);
    }
    try {
      const grant = await authority.grant(raw);
      // Await the durable transaction. A legitimate repeat is successful too.
      return send(grant?.ok === true ? 200 : 400);
    } catch {
      // Never return exception details or echo the signed URL or ticket.
      return send(503, { 'Retry-After': '10' });
    }
  };
}

module.exports = { createAdMobSsvHandler };


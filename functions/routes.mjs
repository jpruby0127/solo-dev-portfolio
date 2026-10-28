// Business routes for the site's message inbox.
// Dependencies are injected so the same routes run against local fixtures.
const MAX_BODY_BYTES = 16384;
const WINDOW_MS = 10 * 60 * 1000;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function application({ db, BackendError, getAdminPasscode }) {
  const fail = (code, status) => { throw new BackendError(code, status); };
  const json = (body, status = 200) => Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store' },
  });

  const query = async operation => {
    try {
      const result = await operation();
      if (result?.error) fail('database_unavailable', 503);
      return result?.data;
    } catch (error) {
      if (error instanceof BackendError) throw error;
      fail('database_unavailable', 503);
    }
  };

  async function input(request) {
    if (!request.headers.get('content-type')?.startsWith('application/json')) fail('invalid_input', 400);
    const reader = request.body?.getReader();
    if (!reader) fail('invalid_input', 400);
    let size = 0;
    const chunks = [];
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_BODY_BYTES) { await reader.cancel(); fail('payload_too_large', 413); }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    let body;
    try {
      body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch {
      fail('invalid_input', 400);
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('invalid_input', 400);
    return body;
  }

  function cleanLine(value, max, required = true) {
    if (typeof value !== 'string') return required ? null : '';
    const text = value.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim();
    if (!text) return required ? null : '';
    return text.length > max ? null : text;
  }

  function cleanBlock(value, max) {
    if (typeof value !== 'string') return null;
    const text = value
      .replace(/\r\n?/g, '\n')
      .replace(CONTROL_CHARS, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!text) return null;
    return text.length > max ? null : text;
  }

  function clientKey(request) {
    const forwarded = request.headers.get('x-forwarded-for') || '';
    const ip = forwarded.split(',')[0].trim();
    return /^[0-9a-fA-F:.]{3,64}$/.test(ip) ? ip : '';
  }

  function prune(store, now) {
    if (store.size <= 500) return;
    for (const [key, list] of store) {
      if (!list.some(time => now - time < WINDOW_MS)) store.delete(key);
    }
    if (store.size > 500) store.clear();
  }

  function consume(store, key, limit, now) {
    const list = (store.get(key) || []).filter(time => now - time < WINDOW_MS);
    if (list.length >= limit) { store.set(key, list); return true; }
    list.push(now);
    store.set(key, list);
    prune(store, now);
    return false;
  }

  function hit(store, key, now) {
    const list = (store.get(key) || []).filter(time => now - time < WINDOW_MS);
    list.push(now);
    store.set(key, list);
    prune(store, now);
  }

  function blocked(store, key, limit, now) {
    const list = (store.get(key) || []).filter(time => now - time < WINDOW_MS);
    if (list.length) store.set(key, list); else store.delete(key);
    return list.length >= limit;
  }

  async function safeEqual(left, right) {
    const encoder = new TextEncoder();
    const [a, b] = await Promise.all([
      crypto.subtle.digest('SHA-256', encoder.encode(left)),
      crypto.subtle.digest('SHA-256', encoder.encode(right)),
    ]);
    const va = new Uint8Array(a);
    const vb = new Uint8Array(b);
    let diff = 0;
    for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
    return diff === 0;
  }

  async function requireAdmin(request) {
    const expected = getAdminPasscode();
    if (typeof expected !== 'string' || !expected.trim()) fail('service_not_configured', 503);
    const provided = request.headers.get('x-admin-passcode');
    if (typeof provided !== 'string' || !provided || provided.length > 200) fail('unauthorized', 401);
    const now = Date.now();
    const key = `ip:${clientKey(request) || 'unknown'}`;
    if (blocked(authMisses, key, 12, now) || blocked(authMisses, 'all', 40, now)) fail('rate_limited', 429);
    if (!(await safeEqual(provided, expected))) {
      hit(authMisses, key, now);
      hit(authMisses, 'all', now);
      fail('unauthorized', 401);
    }
  }

  const submitHits = new Map();
  const authMisses = new Map();

  async function submit(request) {
    const now = Date.now();
    const ip = clientKey(request);
    if (ip && consume(submitHits, `ip:${ip}`, 5, now)) fail('rate_limited', 429);
    if (consume(submitHits, 'all', 40, now)) fail('rate_limited', 429);

    const body = await input(request);
    if (typeof body.website === 'string' && body.website.trim()) return json({ ok: true }, 201);

    const name = cleanLine(body.name, 60);
    const contact = cleanLine(body.contact, 120);
    const message = cleanBlock(body.message, 2000);
    if (!name || !contact || !message) fail('invalid_input', 400);

    let projectType = '';
    if (body.project_type !== undefined && body.project_type !== null && body.project_type !== '') {
      if (typeof body.project_type !== 'string') fail('invalid_input', 400);
      const cleaned = cleanLine(body.project_type, 40, false);
      if (cleaned === null) fail('invalid_input', 400);
      projectType = cleaned;
    }

    await query(() => db.from('contact_messages').insert({
      id: crypto.randomUUID(),
      name,
      contact,
      project_type: projectType,
      message,
      created_at: new Date().toISOString(),
    }));
    return json({ ok: true }, 201);
  }

  async function list(request) {
    await requireAdmin(request);
    const rawLimit = new URL(request.url).searchParams.get('limit') ?? '100';
    if (!/^[1-9][0-9]{0,2}$/.test(rawLimit) || Number(rawLimit) > 200) fail('invalid_input', 400);
    const items = await query(() => db.from('contact_messages')
      .select('id,name,contact,project_type,message,created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(Number(rawLimit)));
    return json({ items: Array.isArray(items) ? items : [] });
  }

  return async ctx => {
    const request = ctx.request;
    const pathname = new URL(request.url).pathname;
    const match = pathname.match(/^\/(?:functions\/v1\/)?(?:app|app-d[0-9a-f]{32})(\/.*)?$/);
    if (!match) fail('not_found', 404);
    const path = match[1] || '/';

    if (path === '/api/health') {
      if (request.method !== 'GET') fail('method_not_allowed', 405);
      return json({ ok: true });
    }
    if (path === '/api/messages') {
      if (request.method === 'POST') return submit(request);
      if (request.method === 'GET') return list(request);
      fail('method_not_allowed', 405);
    }
    const one = path.match(/^\/api\/messages\/([0-9a-f-]{36})$/);
    if (one) {
      if (request.method !== 'DELETE') fail('method_not_allowed', 405);
      await requireAdmin(request);
      await query(() => db.from('contact_messages').delete().eq('id', one[1]));
      return json({ ok: true, id: one[1] });
    }
    fail('not_found', 404);
  };
}

// Credential-free checks of the real message routes with a fake database.
import assert from 'node:assert/strict';
import { application } from '../functions/routes.mjs';
import { createFakeDatabase } from './fake-db.mjs';

class BackendError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

const PASSCODE = 'local-check-pass';
const db = createFakeDatabase();
const app = application({ db, BackendError, getAdminPasscode: () => PASSCODE });
const noSecretApp = application({ db, BackendError, getAdminPasscode: () => undefined });

// Mirrors the deployed entry point's stable error boundary.
const withErrors = handler => async ctx => {
  try {
    return await handler(ctx);
  } catch (error) {
    if (error instanceof BackendError) {
      return Response.json({ error: error.code }, { status: error.status, headers: { 'cache-control': 'no-store' } });
    }
    return Response.json({ error: 'internal_error' }, { status: 500 });
  }
};

const call = (handler, pathname, init = {}) => withErrors(handler)({
  request: new Request(`https://example.test/functions/v1/app${pathname}`, init),
});

const post = (body, headers = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

const valid = { name: '张三', contact: 'wx: zhangsan', project_type: '小程序', message: '想做一个点单小程序，大概多久？' };

{
  const response = await call(app, '/api/health');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
}

{
  const response = await call(app, '/api/messages', post(valid));
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(db.snapshot().length, 1);
}

{
  const response = await call(app, '/api/messages', post({ ...valid, name: '   ' }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'invalid_input');
  assert.equal(db.snapshot().length, 1);
}

{
  const response = await call(app, '/api/messages', post({ ...valid, website: 'https://spam.example' }));
  assert.equal(response.status, 201);
  assert.equal(db.snapshot().length, 1);
}

{
  const response = await call(app, '/api/messages', post(valid, { 'content-type': 'text/plain' }));
  assert.equal(response.status, 400);
}

{
  const response = await call(app, '/api/messages', post('x'.repeat(17000)));
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error, 'payload_too_large');
}

{
  const response = await call(app, '/api/messages');
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error, 'unauthorized');
}

{
  const response = await call(app, '/api/messages?limit=abc', { headers: { 'x-admin-passcode': PASSCODE } });
  assert.equal(response.status, 400);
}

const listed = await call(app, '/api/messages?limit=100', { headers: { 'x-admin-passcode': PASSCODE } });
assert.equal(listed.status, 200);
const { items } = await listed.json();
assert.equal(items.length, 1);
assert.equal(items[0].name, '张三');
assert.equal(typeof items[0].message, 'string');

{
  const response = await call(app, '/api/messages', { method: 'PUT' });
  assert.equal(response.status, 405);
}

{
  const id = items[0].id;
  const denied = await call(app, `/api/messages/${id}`, { method: 'DELETE', headers: { 'x-admin-passcode': 'wrong' } });
  assert.equal(denied.status, 401);

  const removed = await call(app, `/api/messages/${id}`, { method: 'DELETE', headers: { 'x-admin-passcode': PASSCODE } });
  assert.equal(removed.status, 200);
  assert.deepEqual(await removed.json(), { ok: true, id });
  assert.equal(db.snapshot().length, 0);
}

{
  const response = await call(app, '/api/messages', post({ ...valid, message: '第二条' }));
  assert.equal(response.status, 201);
  const second = await call(app, '/api/messages', { headers: { 'x-admin-passcode': PASSCODE } });
  const body = await second.json();
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].message, '第二条');
}

{
  const response = await call(noSecretApp, '/api/messages', { headers: { 'x-admin-passcode': PASSCODE } });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'service_not_configured');
}

console.log('messages routes: all checks passed');

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  apply, routeDefinitions, createTokenReader, name, inject, ROUTE_PREFIX, CLIENT_HEADER, CREDENTIAL_KEY,
} from '../lib/index.js';
import { GitHubClient, GitHubError } from '../lib/github.js';

function makeResponse() {
  return {
    writableEnded: false, statusCode: 0, headers: {}, body: '',
    setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
    writeHead(status, headers) {
      this.statusCode = status;
      for (const [key, value] of Object.entries(headers || {})) this.headers[key.toLowerCase()] = value;
    },
    end(chunk = '') { this.body = this.body ? this.body + chunk : String(chunk); this.writableEnded = true; },
  };
}

async function invoke(route, options = {}) {
  const req = {
    method: options.method || 'GET',
    url: options.url || '/',
    headers: options.noClientHeader ? {} : { [CLIENT_HEADER]: '1', ...(options.headers || {}) },
  };
  const res = makeResponse();
  await route.handler(req, res);
  return { res, json: res.body ? JSON.parse(res.body) : null };
}

function fakeClient(options = {}) {
  const calls = [];
  const handlers = {
    async status() { calls.push(['status']); return { marker: 'status' }; },
    async mine(fresh) { calls.push(['mine', fresh]); return { marker: 'mine' }; },
    async discover(fresh) { calls.push(['discover', fresh]); return { marker: 'discover' }; },
    async search(params, fresh) { calls.push(['search', params, fresh]); return { marker: 'search' }; },
    async repo(repo, fresh) { calls.push(['repo', repo, fresh]); return { marker: 'repo' }; },
    async readme(repo, fresh) { calls.push(['readme', repo, fresh]); return { marker: 'readme' }; },
    async issues(params, fresh) { calls.push(['issues', params, fresh]); return { marker: 'issues' }; },
  };
  return { calls, client: Object.assign(handlers, options.override || {}) };
}

test('模块元数据与七条精确路由声明', () => {
  const { client } = fakeClient();
  const routes = routeDefinitions(client);
  assert.equal(name, 'github-console-left');
  assert.deepEqual(inject, ['webServer']);
  assert.equal(ROUTE_PREFIX, '/github-console-left/api');
  assert.deepEqual(routes.map((route) => route.path), [
    `${ROUTE_PREFIX}/status`, `${ROUTE_PREFIX}/mine`, `${ROUTE_PREFIX}/discover`, `${ROUTE_PREFIX}/search`,
    `${ROUTE_PREFIX}/repo`, `${ROUTE_PREFIX}/readme`, `${ROUTE_PREFIX}/issues`,
  ]);
  for (const route of routes) {
    assert.equal(route.kind, 'exact');
    assert.equal(route.auth, 'required');
    assert.equal(typeof route.handler, 'function');
  }
});

test('七个只读接口正确转发参数并包装 ok 信封', async () => {
  const { calls, client } = fakeClient();
  const routes = routeDefinitions(client);
  const byPath = Object.fromEntries(routes.map((route) => [route.path.split('/').pop(), route]));
  for (const [key, url] of [
    ['status', '/'], ['mine', '/?fresh=1'], ['discover', '/?fresh=1'], ['search', '/?q=react&sort=stars&page=2&fresh=1'],
    ['repo', '/?repo=octo%2Fhello&fresh=1'], ['readme', '/?repo=octo%2Fhello'], ['issues', '/?repo=octo%2Fhello&kind=pulls&state=closed&page=3'],
  ]) {
    const { res, json } = await invoke(byPath[key], { url });
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['content-type'], 'application/json; charset=utf-8');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.deepEqual(json, { ok: true, marker: key });
  }
  assert.deepEqual(calls, [
    ['status'],
    ['mine', true],
    ['discover', true],
    ['search', { q: 'react', page: '2', sort: 'stars' }, true],
    ['repo', 'octo/hello', true],
    ['readme', 'octo/hello', false],
    ['issues', { repo: 'octo/hello', kind: 'pulls', state: 'closed', page: '3' }, false],
  ]);
});

test('未提供客户端请求头会被拒绝，方法限制只接受 GET', async () => {
  const { calls, client } = fakeClient();
  const [statusRoute] = routeDefinitions(client);
  const missing = await invoke(statusRoute, { noClientHeader: true });
  assert.equal(missing.res.statusCode, 403);
  assert.equal(missing.json.ok, false);
  assert.equal(missing.json.error.code, 'CLIENT_REQUIRED');
  const wrong = await invoke(statusRoute, { headers: { [CLIENT_HEADER]: '0' } });
  assert.equal(wrong.res.statusCode, 403);
  assert.equal(calls.length, 0);

  const post = await invoke(statusRoute, { method: 'POST' });
  assert.equal(post.res.statusCode, 405);
  assert.equal(post.res.headers.allow, 'GET');
  assert.equal(post.json.error.code, 'METHOD_NOT_ALLOWED');
  assert.equal(calls.length, 0);
});

test('GitHubError 被映射为对应状态与字段，未知错误不泄漏细节', async () => {
  const { client } = fakeClient({
    override: {
      async repo() {
        throw new GitHubError('NOT_FOUND', '没有找到这个 GitHub 仓库。', 404, { extra: 'safe-detail' });
      },
      async status() { throw new Error('boom token=super-secret upstream body'); },
      async search() { throw Object.assign(new Error('rate'), { code: 'RATE_LIMITED' }); },
    },
  });
  const routes = routeDefinitions(client);
  const byPath = Object.fromEntries(routes.map((route) => [route.path.split('/').pop(), route]));
  const mapped = await invoke(byPath.repo, { url: '/?repo=octo%2Fmissing' });
  assert.equal(mapped.res.statusCode, 404);
  assert.deepEqual(mapped.json, { ok: false, error: { code: 'NOT_FOUND', message: '没有找到这个 GitHub 仓库。', extra: 'safe-detail' } });

  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };
  try {
    const hidden = await invoke(byPath.status);
    assert.equal(hidden.res.statusCode, 500);
    assert.equal(hidden.json.ok, false);
    assert.equal(hidden.json.error.code, 'INTERNAL');
    assert.equal(hidden.json.error.message.includes('super-secret'), false);
    assert.equal(JSON.stringify(hidden.json).includes('super-secret'), false);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].includes('super-secret'), false);
    assert.match(warnings[0], /^\[github-console-left\] unexpected route error: Error$/);

    const unexpectedButTyped = await invoke(byPath.search);
    assert.equal(unexpectedButTyped.res.statusCode, 500);
    assert.equal(unexpectedButTyped.json.error.code, 'INTERNAL');
  } finally {
    console.warn = originalWarn;
  }
});

test('createTokenReader 仅读取 DSH 凭据库中的 api-key 记录，任何失败均按匿名处理', async () => {
  const records = new Map([[CREDENTIAL_KEY, { kind: 'api-key', key: 'ghp_example' }], ['other', { kind: 'api-key', key: 'never-used' }]]);
  const read = createTokenReader({ get(name) { assert.equal(name, 'credentials'); return { async readRecord(key) { return records.get(key); } }; } });
  assert.equal(await read(), 'ghp_example');

  records.set('dsh-github/token', { kind: 'oauth', key: 'do-not-use' });
  assert.equal(await read(), '');
  records.set('dsh-github/token', { kind: 'api-key', key: 42 });
  assert.equal(await read(), '');
  records.delete('dsh-github/token');
  assert.equal(await read(), '');

  const missing = createTokenReader({});
  assert.equal(await missing(), '');
  const throwing = createTokenReader({ get() { throw new Error('locked'); } });
  assert.equal(await throwing(), '');
  const failingRead = createTokenReader({ get: () => ({ readRecord: async () => { throw new Error('io'); } }) });
  assert.equal(await failingRead(), '');
});

test('apply 注册七条路由并返回使用真实客户端和令牌读取器的实例', async () => {
  const registered = [];
  const effects = [];
  const ctx = {
    get(key) {
      assert.equal(key, 'credentials');
      return { readRecord: async () => ({ kind: 'api-key', key: 'token-from-dsh' }) };
    },
    effect(fn, label) {
      effects.push(label);
      const dispose = fn();
      return () => { if (typeof dispose === 'function') dispose(); };
    },
    webServer: { register(route) { registered.push(route); return () => {}; } },
  };
  const originalFetch = globalThis.fetch;
  const seenAuth = [];
  globalThis.fetch = async (url, init) => {
    seenAuth.push({ url, authorization: init.headers.authorization });
    return new Response(JSON.stringify({ login: 'octocat', html_url: 'https://github.com/octocat' }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '4998', 'x-ratelimit-reset': '1700000000' },
    });
  };
  try {
    const client = apply(ctx, { timeoutMs: 25 });
    assert.ok(client instanceof GitHubClient);
    assert.equal(client.timeoutMs, 25);
    assert.equal(registered.length, 7);
    assert.equal(effects.length, 7);
    assert.equal(effects[0], 'github-console-left: /github-console-left/api/status');
    const statusRoute = registered[0];
    const { res, json } = await invoke(statusRoute);
    assert.equal(res.statusCode, 200);
    assert.equal(json.ok, true);
    assert.equal(json.mode, 'authenticated');
    assert.equal(json.viewer.login, 'octocat');
    assert.equal(json.tokenConfigured, true);
    assert.equal(seenAuth.length, 1);
    assert.equal(seenAuth[0].url, 'https://api.github.com/user');
    assert.equal(seenAuth[0].authorization, 'Bearer token-from-dsh');
    assert.equal(JSON.stringify(res.body).includes('token-from-dsh'), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GitHubClient, GitHubError, parseRepo, mapRate, mapRepo, mapIssue,
  normalizeSearchQuery, normalizePage, README_LIMIT, SEARCH_PAGE_SIZE, ISSUE_PAGE_SIZE,
  MINE_REPO_LIMIT, MINE_ISSUE_PREVIEW,
} from '../lib/github.js';

const NOW = Date.UTC(2026, 0, 15, 8, 0, 0);

function reply(status, body, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(headers),
    async text() { return typeof body === 'string' ? body : JSON.stringify(body); },
  };
}

function rawRepo(overrides = {}) {
  return {
    full_name: 'octo/hello-world', name: 'hello-world',
    owner: { login: 'octo', html_url: 'https://github.com/octo' },
    html_url: 'https://github.com/octo/hello-world', homepage: 'https://example.com',
    description: 'A friendly test repository', stargazers_count: 12345, forks_count: 678,
    subscribers_count: 90, watchers_count: 91, open_issues_count: 12, language: 'JavaScript',
    topics: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'],
    license: { spdx_id: 'MIT', name: 'MIT License' }, default_branch: 'main', archived: false, fork: false, private: false,
    created_at: '2020-01-01T00:00:00Z', updated_at: '2026-01-10T00:00:00Z', pushed_at: '2026-01-09T00:00:00Z', size: 2048,
    ...overrides,
  };
}

test('parseRepo 接受 owner/name 并拒绝路径注入与不完整名称', () => {
  assert.deepEqual(parseRepo('  octo/hello-world  '), { owner: 'octo', repo: 'hello-world', fullName: 'octo/hello-world' });
  for (const value of ['octo', 'octo/hello/world', '/hello', 'octo/', '../etc', 'octo/..', 'octo/hello world', 'octo/hello?x=1', 'x'.repeat(141) + '/repo', null, 7, '']) {
    assert.throws(() => parseRepo(value), (error) => error instanceof GitHubError && error.code === 'INVALID_REPO' && error.status === 400);
  }
});

test('查询与分页输入会被规范化', () => {
  assert.equal(normalizeSearchQuery('  language:rust stars:>5000  '), 'language:rust stars:>5000');
  assert.throws(() => normalizeSearchQuery('   '), (error) => error.code === 'INVALID_QUERY');
  assert.throws(() => normalizeSearchQuery('x'.repeat(201)), (error) => error.code === 'INVALID_QUERY');
  assert.equal(normalizePage('3'), 3);
  assert.equal(normalizePage('0', 1), 1);
  assert.equal(normalizePage('1.5', 1), 1);
  assert.equal(normalizePage('51', 1), 1);
  assert.equal(normalizePage(undefined, 2), 2);
});

test('mapRate 区分缺失响应头与真实的零配额', () => {
  const missing = new Headers();
  assert.equal(mapRate(missing), null);
  assert.equal(mapRate(null), null);
  const zero = mapRate(new Headers({ 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000', 'x-ratelimit-resource': 'core' }));
  assert.deepEqual(zero, { limit: 60, remaining: 0, resetAt: 1700000000000, resource: 'core' });
  const noLimit = mapRate(new Headers({ 'x-ratelimit-remaining': '5' }));
  assert.equal(noLimit.limit, null);
  assert.equal(noLimit.resetAt, null);
  assert.equal(mapRate(new Headers({ 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': 'none' })).remaining, null);
});

test('mapRepo 只输出可信的 https 链接、限制字段长度与数量', () => {
  const repo = mapRepo(rawRepo({
    homepage: 'http://insecure.example', html_url: 'javascript:alert(1)',
    owner: { login: 'octo', html_url: 'data:text/html,bad' },
    license: { spdx_id: 'NOASSERTION', name: 'Custom terms' }, description: 'd'.repeat(900),
    stargazers_count: -4, forks_count: 'oops', size: -20,
  }));
  assert.equal(repo.fullName, 'octo/hello-world');
  assert.equal(repo.ownerUrl, '');
  assert.equal(repo.htmlUrl, '');
  assert.equal(repo.homepage, '');
  assert.equal(repo.topics.length, 12);
  assert.equal(repo.license, 'Custom terms');
  assert.equal(repo.description.length, 600);
  assert.equal(repo.stars, 0);
  assert.equal(repo.forks, 0);
  assert.equal(repo.sizeKB, 0);
  assert.equal(repo.watchers, 90);
  assert.equal(mapRepo(null), null);
});

test('mapIssue 规范化 issue / pull 的标题、颜色与合并状态', () => {
  const issue = mapIssue({
    number: 42, title: 'A bug', state: 'closed', user: { login: 'alice', html_url: 'https://github.com/alice' },
    labels: [{ name: 'bug', color: 'd73a4a' }, { name: 'bad', color: 'red; background:url(x)' }, { name: '', color: 'ffffff' }],
    comments: 3, updated_at: '2026-01-10T00:00:00Z', html_url: 'https://github.com/octo/hello/issues/42',
    pull_request: { url: 'https://api.github.com/x' },
  }, 'issues');
  assert.equal(issue.kind, 'issue');
  assert.equal(issue.number, 42);
  assert.equal(issue.state, 'closed');
  assert.equal(issue.user.login, 'alice');
  assert.deepEqual(issue.labels, [{ name: 'bug', color: '#d73a4a' }, { name: 'bad', color: '' }]);
  assert.equal(issue.merged, false);
  assert.equal(issue.draft, false);

  const pull = mapIssue({
    number: 7, title: 'Improve things', state: 'open', draft: true,
    pull_request: { merged_at: null }, head: { ref: 'feature/ui' }, base: { ref: 'main' },
    user: { login: 'bob' }, html_url: 'http://insecure.test/pr/7',
  }, 'pulls');
  assert.equal(pull.kind, 'pull');
  assert.equal(pull.draft, true);
  assert.equal(pull.merged, false);
  assert.equal(pull.head, 'feature/ui');
  assert.equal(pull.base, 'main');
  assert.equal(pull.htmlUrl, '');

  const merged = mapIssue({ number: 8, title: 'Merged', state: 'closed', pull_request: { merged_at: '2025-01-01T00:00:00Z' } }, 'pulls');
  assert.equal(merged.merged, true);
});

test('getJson 带令牌请求、401 后匿名重试一次，并正确复用与绕过缓存', async () => {
  const calls = [];
  let clock = NOW;
  const fetchImpl = async (url, init) => {
    calls.push({ url, headers: init.headers });
    if (init.headers.authorization) return reply(401, { message: 'Bad credentials' });
    return reply(200, { full_name: 'octo/cached' }, { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '59', 'x-ratelimit-reset': '1768464060' });
  };
  const client = new GitHubClient({ fetchImpl, tokenReader: async () => 'secret-token', now: () => clock });
  const url = new URL('https://api.github.com/repos/octo/cached');
  const first = await client.getJson(url, { ttl: 1000 });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers.authorization, 'Bearer secret-token');
  assert.equal(calls[1].headers.authorization, undefined);
  assert.equal(first.tokenUsed, false);
  assert.equal(first.cached, false);
  assert.equal(first.payload.full_name, 'octo/cached');
  assert.equal(first.rate.remaining, 59);
  assert.equal(JSON.stringify(first).includes('secret-token'), false);

  const hit = await client.getJson(url, { ttl: 1000 });
  assert.equal(calls.length, 2);
  assert.equal(hit.cached, true);
  assert.equal(hit.tokenUsed, false);
  const fresh = await client.getJson(url, { ttl: 1000, fresh: true });
  assert.equal(calls.length, 4);
  assert.equal(fresh.cached, false);
  assert.equal(fresh.tokenUsed, false);

  clock += 1001;
  await client.getJson(url, { ttl: 1000 });
  assert.equal(calls.length, 6);
  client.invalidate();
  await client.getJson(url, { ttl: 1000 });
  assert.equal(calls.length, 8);
});

test('getJson 在匿名请求失败时映射 GitHub 错误，不泄漏内部信息', async () => {
  const cases = [
    [403, { message: 'API rate limit exceeded for 1.2.3.4' }, { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' }, 'RATE_LIMITED', 429],
    [429, { message: 'rate limited' }, {}, 'RATE_LIMITED', 429],
    [404, { message: 'Not Found' }, {}, 'NOT_FOUND', 404],
    [422, { message: 'Validation Failed' }, {}, 'INVALID_QUERY', 422],
    [401, { message: 'Requires authentication' }, {}, 'UNAUTHORIZED', 401],
    [500, { message: 'sensitive upstream stack' }, {}, 'UPSTREAM_ERROR', 502],
  ];
  for (const [status, payload, headers, code, mappedStatus] of cases) {
    const client = new GitHubClient({ fetchImpl: async () => reply(status, payload, headers), tokenReader: async () => null });
    await assert.rejects(client.getJson(new URL('https://api.github.com/x')), (error) => {
      assert.ok(error instanceof GitHubError);
      assert.equal(error.code, code);
      assert.equal(error.status, mappedStatus);
      assert.equal(error.message.includes('1.2.3.4'), false);
      return true;
    });
  }
  const limited = new GitHubClient({
    fetchImpl: async () => reply(403, { message: 'rate limit' }, { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' }),
  });
  await assert.rejects(limited.getJson(new URL('https://api.github.com/x')), (error) => error.code === 'RATE_LIMITED' && error.details.resetAt === 1700000000000);
});

test('getJson 识别无效 JSON、网络错误与超时', async () => {
  const invalid = new GitHubClient({ fetchImpl: async () => reply(200, '{broken', { 'content-type': 'application/json' }) });
  await assert.rejects(invalid.getJson(new URL('https://api.github.com/x')), (error) => error.code === 'INVALID_RESPONSE');
  const offline = new GitHubClient({ fetchImpl: async () => { throw new TypeError('fetch failed'); } });
  await assert.rejects(offline.getJson(new URL('https://api.github.com/x')), (error) => error.code === 'NETWORK_ERROR' && error.status === 502);
  const timeout = new GitHubClient({
    timeoutMs: 15,
    fetchImpl: async (_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    }),
  });
  await assert.rejects(timeout.getJson(new URL('https://api.github.com/x')), (error) => error.code === 'TIMEOUT' && error.status === 504);
});

test('tokenReader 抛错时静默降级为匿名访问', async () => {
  const calls = [];
  const client = new GitHubClient({
    fetchImpl: async (_url, init) => { calls.push(init.headers); return reply(200, { ok: true }); },
    tokenReader: async () => { throw new Error('credential store locked'); },
  });
  const result = await client.getJson(new URL('https://api.github.com/x'));
  assert.equal(result.tokenUsed, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].authorization, undefined);
});

test('getText 同样在 401 时匿名重试，并清理 BOM 与 CRLF', async () => {
  const calls = [];
  const client = new GitHubClient({
    tokenReader: async () => 'expired',
    fetchImpl: async (_url, init) => {
      calls.push(init);
      return init.headers.authorization ? reply(401, '{"message":"Bad credentials"}') : reply(200, '\uFEFF# Hello\r\n\r\nWorld');
    },
  });
  const url = new URL('https://api.github.com/repos/octo/hello/readme');
  const result = await client.getText(url);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers.authorization, 'Bearer expired');
  assert.equal(calls[1].headers.authorization, undefined);
  assert.equal(result.text, '# Hello\n\nWorld');
  assert.equal(result.tokenUsed, false);
  const cached = await client.getText(url);
  assert.equal(cached.cached, true);
  assert.equal(calls.length, 2);
});

test('status：匿名、已认证、坏令牌降级与限流透传', async () => {
  const anon = new GitHubClient({ fetchImpl: async () => { throw new Error('must not fetch'); } });
  assert.deepEqual(await anon.status(), { mode: 'anonymous', viewer: null, tokenConfigured: false, rate: null, cached: false });

  const calls = [];
  const authed = new GitHubClient({
    tokenReader: async () => 'fine-token',
    fetchImpl: async (url, init) => {
      calls.push({ url, auth: init.headers.authorization });
      return reply(200, { login: 'octocat', html_url: 'https://github.com/octocat' }, { 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '4999', 'x-ratelimit-reset': '1700000000' });
    },
  });
  const result = await authed.status();
  assert.equal(result.mode, 'authenticated');
  assert.equal(result.viewer.login, 'octocat');
  assert.equal(result.tokenConfigured, true);
  assert.equal(result.rate.limit, 5000);
  assert.equal(calls[0].url, 'https://api.github.com/user');

  let attempt = 0;
  const stale = new GitHubClient({
    tokenReader: async () => 'stale-token',
    fetchImpl: async () => { attempt += 1; return reply(401, { message: 'Bad credentials' }); },
  });
  const fallback = await stale.status();
  assert.equal(attempt, 2);
  assert.equal(fallback.mode, 'anonymous');
  assert.equal(fallback.tokenConfigured, true);
  assert.equal(fallback.viewer, null);

  const limited = new GitHubClient({
    tokenReader: async () => 'fine-token',
    fetchImpl: async () => reply(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' }),
  });
  await assert.rejects(limited.status(), (error) => error.code === 'RATE_LIMITED');
});

test('discover 同时加载热门与新兴仓库，并遵循缓存与 fresh', async () => {
  const urls = [];
  const client = new GitHubClient({
    now: () => NOW,
    fetchImpl: async (url) => {
      urls.push(url);
      const query = new URL(url).searchParams.get('q');
      return reply(200, { total_count: query.startsWith('created:') ? 3 : 100, items: [rawRepo({ full_name: query.startsWith('created:') ? 'new/project' : 'old/project' })] });
    },
  });
  const first = await client.discover();
  assert.equal(urls.length, 2);
  assert.match(urls[0], /search\/repositories\?q=stars%3A%3E25000/);
  assert.equal(new URL(urls[0]).searchParams.get('sort'), 'stars');
  assert.equal(new URL(urls[0]).searchParams.get('per_page'), '6');
  assert.equal(new URL(urls[1]).searchParams.get('q'), 'created:>2025-12-01 stars:>30 archived:false fork:false');
  assert.equal(first.popular.items[0].fullName, 'old/project');
  assert.equal(first.rising.items[0].fullName, 'new/project');
  assert.equal(first.popular.cached, false);
  assert.equal(first.generatedAt, '2026-01-15T08:00:00.000Z');

  const second = await client.discover();
  assert.equal(urls.length, 2);
  assert.equal(second.popular.cached, true);
  assert.equal(second.rising.cached, true);
  await client.discover(true);
  assert.equal(urls.length, 4);
});

test('search 构造查询参数、排序与分页并给出 hasNext', async () => {
  const seen = [];
  const client = new GitHubClient({
    fetchImpl: async (url) => {
      seen.push(new URL(url));
      return reply(200, { total_count: 627, items: [rawRepo()] });
    },
  });
  const result = await client.search({ q: 'language:rust stars:>5000', sort: 'stars', page: '2' });
  const url = seen[0];
  assert.equal(url.pathname, '/search/repositories');
  assert.equal(url.searchParams.get('q'), 'language:rust stars:>5000');
  assert.equal(url.searchParams.get('sort'), 'stars');
  assert.equal(url.searchParams.get('order'), 'desc');
  assert.equal(url.searchParams.get('per_page'), String(SEARCH_PAGE_SIZE));
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(result.page, 2);
  assert.equal(result.sort, 'stars');
  assert.equal(result.totalCount, 627);
  assert.equal(result.hasNext, true);
  assert.equal(result.items.length, 1);

  await client.search({ q: 'rust', sort: 'drop-table', page: '999' });
  assert.equal(seen[1].searchParams.get('sort'), null);
  assert.equal(seen[1].searchParams.get('page'), '1');

  let empty;
  const noMore = new GitHubClient({
    fetchImpl: async () => { empty = reply(200, { total_count: 100, items: [] }); return empty; },
  });
  assert.equal((await noMore.search({ q: 'nothing here' })).hasNext, false);
  assert.equal((await noMore.search({ q: 'nothing here', page: 2, sort: 'forks' })).hasNext, false);
  await assert.rejects(client.search({ q: '   ' }), (error) => error.code === 'INVALID_QUERY');
});

test('repo / readme / issues 的数据整形与边界', async () => {
  const requested = [];
  const client = new GitHubClient({
    fetchImpl: async (url) => {
      requested.push(new URL(url));
      const path = new URL(url).pathname;
      if (path === '/repos/octo/hello') return reply(200, rawRepo());
      if (path === '/repos/octo/hello/readme') return reply(200, 'x'.repeat(README_LIMIT + 37));
      if (path === '/repos/octo/missing/readme') return reply(404, { message: 'Not Found' });
      if (path === '/repos/octo/hello/issues') {
        const list = Array.from({ length: ISSUE_PAGE_SIZE }, (_, index) => ({
          number: index + 1, title: `Entry ${index + 1}`, state: 'open',
          pull_request: index < 5 ? { url: 'https://api.github.com/pull' } : undefined,
        }));
        return reply(200, list);
      }
      if (path === '/repos/octo/hello/pulls') return reply(200, [{ number: 3, title: 'PR', head: { ref: 'fix' }, base: { ref: 'main' } }]);
      return reply(404, { message: 'Not Found' });
    },
  });
  const repo = await client.repo('octo/hello');
  assert.equal(repo.repo.fullName, 'octo/hello-world');
  assert.equal(repo.cached, false);
  assert.equal((await client.repo('octo/hello')).cached, true);
  assert.equal(requested.length, 1);

  const readme = await client.readme('octo/hello');
  assert.equal(readme.available, true);
  assert.equal(readme.truncated, true);
  assert.equal(readme.length, README_LIMIT + 37);
  assert.equal(readme.text.length, README_LIMIT);
  const missingReadme = await client.readme('octo/missing');
  assert.equal(missingReadme.available, false);
  assert.equal(missingReadme.text, '');
  await assert.rejects(client.readme('../secret'), (error) => error.code === 'INVALID_REPO');

  const issues = await client.issues({ repo: 'octo/hello', kind: 'issues', state: 'open', page: 3 });
  const issueUrl = requested.find((url) => url.pathname === '/repos/octo/hello/issues');
  assert.equal(issueUrl.searchParams.get('state'), 'open');
  assert.equal(issueUrl.searchParams.get('per_page'), String(ISSUE_PAGE_SIZE));
  assert.equal(issueUrl.searchParams.get('page'), '3');
  assert.equal(issues.items.length, 15);
  assert.equal(issues.items.every((item) => item.kind === 'issue'), true);
  assert.equal(issues.hasNext, true);

  const pulls = await client.issues({ repo: 'octo/hello', kind: 'pulls', state: 'closed' });
  assert.equal(pulls.kind, 'pulls');
  assert.equal(pulls.state, 'closed');
  assert.equal(pulls.items.length, 1);
  assert.equal(pulls.items[0].kind, 'pull');
  assert.equal(pulls.hasNext, false);
  assert.equal(requested.some((url) => url.pathname === '/search/issues'), false);
});

test('mine 需要登录，只读取自己的仓库并汇总开放的 Issue', async () => {
  const anon = new GitHubClient({ fetchImpl: async () => { throw new Error('must not fetch'); } });
  await assert.rejects(anon.mine(), (error) => error instanceof GitHubError && error.code === 'AUTH_REQUIRED' && error.status === 401);

  const calls = [];
  const rawIssues = [
    { number: 11, title: 'Crash on launch', state: 'open', user: { login: 'alice' }, labels: [], comments: 2, html_url: 'https://github.com/Zirsn/alpha/issues/11' },
    { number: 12, title: 'A pull request', state: 'open', pull_request: { url: 'https://api.github.com/x' } },
  ];
  const client = new GitHubClient({
    tokenReader: async () => 'fine-token',
    now: () => NOW,
    fetchImpl: async (url, init) => {
      const parsed = new URL(url);
      calls.push({ url: parsed, auth: init.headers.authorization });
      if (parsed.pathname === '/user') return reply(200, { login: 'Zirsn', html_url: 'https://github.com/Zirsn' });
      if (parsed.pathname === '/user/repos') {
        return reply(200, [
          rawRepo({ full_name: 'Zirsn/alpha', name: 'alpha', owner: { login: 'Zirsn' }, open_issues_count: 2, pushed_at: '2026-01-14T00:00:00Z' }),
          rawRepo({ full_name: 'Zirsn/quiet', name: 'quiet', owner: { login: 'Zirsn' }, open_issues_count: 0, private: true, pushed_at: '2026-01-12T00:00:00Z' }),
          rawRepo({ full_name: 'Zirsn/broken', name: 'broken', owner: { login: 'Zirsn' }, open_issues_count: 5, pushed_at: '2026-01-11T00:00:00Z' }),
          rawRepo({ full_name: 'Zirsn/empty-count', name: 'empty-count', owner: { login: 'Zirsn' }, open_issues_count: 4 }),
        ]);
      }
      if (parsed.pathname === '/search/issues') {
        const q = parsed.searchParams.get('q');
        if (q === 'repo:Zirsn/alpha is:issue is:open') return reply(200, { total_count: 2, items: rawIssues });
        if (q === 'repo:Zirsn/broken is:issue is:open') {
          return reply(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' });
        }
        if (q === 'repo:Zirsn/empty-count is:issue is:open') return reply(200, { total_count: 0, items: [] });
      }
      return reply(404, { message: 'Not Found' });
    },
  });

  const first = await client.mine();
  assert.equal(first.owner, 'Zirsn');
  assert.equal(first.generatedAt, '2026-01-15T08:00:00.000Z');
  assert.equal(first.cached, false);
  assert.equal(first.limitReached, false);
  assert.deepEqual(first.items.map((item) => item.fullName), ['Zirsn/alpha', 'Zirsn/quiet', 'Zirsn/broken', 'Zirsn/empty-count']);
  assert.equal(first.items[1].isPrivate, true);

  const listCall = calls.find((call) => call.url.pathname === '/user/repos');
  assert.equal(listCall.url.searchParams.get('affiliation'), 'owner');
  assert.equal(listCall.url.searchParams.get('visibility'), 'all');
  assert.equal(listCall.url.searchParams.get('sort'), 'pushed');
  assert.equal(listCall.url.searchParams.get('direction'), 'desc');
  assert.equal(listCall.url.searchParams.get('per_page'), String(MINE_REPO_LIMIT));
  assert.equal(listCall.auth, 'Bearer fine-token');

  const [alpha, quiet, broken, emptyCount] = first.items;
  assert.equal(alpha.issues.state, 'ok');
  assert.equal(alpha.issues.count, 2);
  assert.equal(alpha.issues.items.length, 1);
  assert.equal(alpha.issues.items[0].number, 11);
  assert.equal(alpha.issues.truncated, true);
  assert.deepEqual(quiet.issues, { state: 'ok', count: 0, items: [], truncated: false });
  assert.equal(broken.issues.state, 'unavailable');
  assert.equal(broken.issues.count, null);
  assert.equal(broken.issues.code, 'RATE_LIMITED');
  assert.equal(broken.description, 'A friendly test repository');
  assert.equal(emptyCount.issues.state, 'ok');
  assert.equal(emptyCount.issues.count, 0);

  const searchCalls = calls.filter((call) => call.url.pathname === '/search/issues');
  assert.equal(searchCalls.some((call) => call.url.searchParams.get('q').includes('quiet')), false);
  assert.equal(searchCalls.every((call) => call.url.searchParams.get('per_page') === String(MINE_ISSUE_PREVIEW)), true);
  assert.equal(searchCalls.every((call) => call.url.searchParams.get('sort') === 'updated'), true);

  const before = calls.length;
  const second = await client.mine();
  assert.equal(second.cached, true);
  // 失败的单仓 Issue 查询不会被负缓存，列表本身仍来自缓存。
  assert.equal(calls.length, before + 1);
  assert.equal(calls.at(-1).url.pathname, '/search/issues');
  assert.equal(calls.at(-1).url.searchParams.get('q'), 'repo:Zirsn/broken is:issue is:open');
  const freshStart = calls.length;
  const fresh = await client.mine(true);
  assert.equal(fresh.cached, false);
  const freshPaths = calls.slice(freshStart).map((call) => call.url.pathname);
  assert.equal(freshPaths.filter((path) => path === '/user/repos').length, 1);
  assert.equal(freshPaths.filter((path) => path === '/search/issues').length, 3);
});

test('mine 最多返回 100 个仓库，且没有开放 Issue 时无需额外搜索', async () => {
  let searches = 0;
  const raw = Array.from({ length: MINE_REPO_LIMIT + 1 }, (_, index) => rawRepo({
    full_name: `Zirsn/repo-${index}`, name: `repo-${index}`, owner: { login: 'Zirsn' }, open_issues_count: 0,
  }));
  const client = new GitHubClient({
    tokenReader: async () => 'fine-token',
    now: () => NOW,
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      if (path === '/user') return reply(200, { login: 'Zirsn' });
      if (path === '/user/repos') return reply(200, raw);
      if (path === '/search/issues') { searches += 1; return reply(200, { total_count: 0, items: [] }); }
      return reply(404, { message: 'Not Found' });
    },
  });
  const result = await client.mine();
  assert.equal(result.items.length, MINE_REPO_LIMIT);
  assert.equal(result.limitReached, true);
  assert.equal(result.items.every((item) => item.issues.state === 'ok' && item.issues.count === 0), true);
  assert.equal(searches, 0);
});

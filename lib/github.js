/**
 * Read-only GitHub REST client.
 *
 * This module has no DSH or Electron dependency. `lib/index.js` injects the
 * token reader and fetch implementation, which also makes every rule here
 * straightforward to exercise with a fake upstream in the test suite.
 */

export const API_ORIGIN = 'https://api.github.com';
export const USER_AGENT = 'dsh-github-console-left/0.1.0';
export const README_LIMIT = 16_000;
export const SEARCH_PAGE_SIZE = 18;
export const ISSUE_PAGE_SIZE = 20;
export const MINE_REPO_LIMIT = 100;
export const MINE_ISSUE_PREVIEW = 3;
export const MINE_ISSUE_CONCURRENCY = 4;

const REPO_SEGMENT = /^[A-Za-z0-9_.-]+$/;
const ACCEPT_JSON = 'application/vnd.github+json';
const ACCEPT_README = 'application/vnd.github.raw+json';
const DEFAULT_TIMEOUT_MS = 15_000;

export class GitHubError extends Error {
  constructor(code, message, status = 502, details = {}) {
    super(message);
    this.name = 'GitHubError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function parseRepo(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  const parts = text.split('/');
  if (parts.length !== 2) {
    throw new GitHubError('INVALID_REPO', '请输入 owner/repository 格式的仓库名。', 400);
  }
  const [owner, repo] = parts;
  if (
    !REPO_SEGMENT.test(owner) ||
    !REPO_SEGMENT.test(repo) ||
    owner === '.' || owner === '..' || repo === '.' || repo === '..' ||
    text.length > 140
  ) {
    throw new GitHubError('INVALID_REPO', '仓库名里含有不支持的字符，请检查后重试。', 400);
  }
  return { owner, repo, fullName: `${owner}/${repo}` };
}

function githubUrl(path, query) {
  const url = new URL(path, API_ORIGIN);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    }
  }
  return url;
}

function safeExternalUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function nonNegativeInt(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
}

function text(value, max = 1_000) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

export function mapRate(headers) {
  if (!headers || typeof headers.get !== 'function') return null;
  const numberHeader = (name) => {
    const raw = headers.get(name);
    if (raw === null || raw === undefined || raw === '') return null;
    const number = Number(raw);
    return Number.isFinite(number) ? number : null;
  };
  const limit = numberHeader('x-ratelimit-limit');
  const remaining = numberHeader('x-ratelimit-remaining');
  const reset = numberHeader('x-ratelimit-reset');
  if (limit === null && remaining === null) return null;
  return {
    limit,
    remaining,
    resetAt: reset === null ? null : reset * 1000,
    resource: text(headers.get('x-ratelimit-resource'), 32) || null,
  };
}

export function mapRepo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const fullName = text(raw.full_name, 140);
  return {
    fullName,
    name: text(raw.name, 100) || fullName.split('/').pop() || '',
    owner: text(raw.owner?.login, 80) || fullName.split('/')[0] || '',
    ownerUrl: safeExternalUrl(raw.owner?.html_url),
    description: text(raw.description, 600),
    htmlUrl: safeExternalUrl(raw.html_url),
    homepage: safeExternalUrl(raw.homepage),
    stars: nonNegativeInt(raw.stargazers_count),
    forks: nonNegativeInt(raw.forks_count),
    watchers: nonNegativeInt(raw.subscribers_count ?? raw.watchers_count),
    openIssues: nonNegativeInt(raw.open_issues_count),
    language: text(raw.language, 40),
    topics: Array.isArray(raw.topics) ? raw.topics.slice(0, 12).map((topic) => text(topic, 40)).filter(Boolean) : [],
    license: text(raw.license?.spdx_id === 'NOASSERTION' ? raw.license?.name : raw.license?.spdx_id || raw.license?.name, 80),
    defaultBranch: text(raw.default_branch, 100),
    archived: Boolean(raw.archived),
    fork: Boolean(raw.fork),
    isPrivate: Boolean(raw.private),
    createdAt: raw.created_at || null,
    updatedAt: raw.updated_at || null,
    pushedAt: raw.pushed_at || null,
    sizeKB: nonNegativeInt(raw.size),
  };
}

function mapUser(raw) {
  return {
    login: text(raw?.login, 80) || 'ghost',
    htmlUrl: safeExternalUrl(raw?.html_url),
  };
}

function mapLabels(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 6).map((label) => ({
    name: text(label?.name, 60),
    color: /^[0-9a-fA-F]{6}$/.test(label?.color || '') ? `#${label.color}` : '',
  })).filter((label) => label.name);
}

export function mapIssue(raw, kind) {
  const isPull = kind === 'pulls';
  return {
    kind: isPull ? 'pull' : 'issue',
    number: nonNegativeInt(raw.number),
    title: text(raw.title, 300),
    state: text(raw.state, 20) || 'open',
    draft: Boolean(raw.draft),
    merged: Boolean(raw.pull_request?.merged_at || raw.merged_at),
    user: mapUser(raw.user),
    labels: mapLabels(raw.labels),
    comments: nonNegativeInt(raw.comments),
    reviewComments: nonNegativeInt(raw.review_comments),
    updatedAt: raw.updated_at || null,
    createdAt: raw.created_at || null,
    htmlUrl: safeExternalUrl(raw.html_url),
    head: isPull ? text(raw.head?.ref, 120) : '',
    base: isPull ? text(raw.base?.ref, 120) : '',
  };
}

export function normalizeSearchQuery(value) {
  const query = typeof value === 'string' ? value.trim() : '';
  if (!query) throw new GitHubError('INVALID_QUERY', '请输入要搜索的关键词。', 400);
  if (query.length > 200) throw new GitHubError('INVALID_QUERY', '搜索条件太长了，请控制在 200 个字符以内。', 400);
  return query;
}

export function normalizePage(value, fallback = 1, max = 50) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= max ? page : fallback;
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

export class GitHubClient {
  constructor(options = {}) {
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    this.tokenReader = options.tokenReader || (async () => null);
    this.now = options.now || (() => Date.now());
    this.timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
    this.maxCacheEntries = options.maxCacheEntries || 120;
    this.cache = new Map();
    if (typeof this.fetchImpl !== 'function') throw new TypeError('A fetch implementation is required');
  }

  invalidate() {
    this.cache.clear();
  }

  cacheGet(url, accept, fresh) {
    if (fresh) return null;
    const key = `${accept}|${url}`;
    const hit = this.cache.get(key);
    if (!hit) return null;
    if (hit.expires <= this.now()) {
      this.cache.delete(key);
      return null;
    }
    return hit.value;
  }

  cacheSet(url, accept, value, ttl) {
    if (!(ttl > 0)) return;
    const key = `${accept}|${url}`;
    this.cache.delete(key);
    this.cache.set(key, { expires: this.now() + ttl, value });
    while (this.cache.size > this.maxCacheEntries) {
      this.cache.delete(this.cache.keys().next().value);
    }
  }

  async request(url, accept, token) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const headers = {
      accept,
      'x-github-api-version': '2022-11-28',
      'user-agent': USER_AGENT,
    };
    if (token) headers.authorization = `Bearer ${token}`;
    try {
      return await this.fetchImpl(url, { method: 'GET', headers, signal: controller.signal, redirect: 'follow' });
    } catch (error) {
      const aborted = error?.name === 'AbortError' || controller.signal.aborted;
      throw new GitHubError(
        aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
        aborted ? '连接 GitHub 超时，请稍后重试。' : '无法连接 GitHub，请检查网络后重试。',
        aborted ? 504 : 502,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  errorForResponse(response, payload) {
    const status = response.status;
    const rate = mapRate(response.headers);
    const upstream = text(payload?.message, 220);
    if ((status === 403 || status === 429) && (rate?.remaining === 0 || /rate limit/i.test(upstream))) {
      return new GitHubError('RATE_LIMITED', 'GitHub 请求配额暂时用尽，请稍后重试。', 429, {
        resetAt: rate?.resetAt ?? null,
        rateLimit: rate?.limit ?? null,
        upstreamMessage: upstream,
      });
    }
    if (status === 404) {
      return new GitHubError('NOT_FOUND', '没有找到这个 GitHub 仓库，它可能是私有的、已改名或被删除。', 404);
    }
    if (status === 422) {
      return new GitHubError('INVALID_QUERY', 'GitHub 无法解析这个搜索条件，请检查关键词后重试。', 422, {
        upstreamMessage: upstream,
      });
    }
    if (status === 401) {
      return new GitHubError('UNAUTHORIZED', 'GitHub 登录凭据无效，且匿名访问也未获允许。', 401);
    }
    return new GitHubError('UPSTREAM_ERROR', `GitHub 暂时不可用（HTTP ${status}），请稍后重试。`, 502, {
      upstreamStatus: status,
    });
  }

  /**
   * Fetch JSON with optional caching and a single anonymous retry after 401.
   * Never includes the token in errors or cached values.
   */
  async getJson(url, { accept = ACCEPT_JSON, ttl = 30_000, fresh = false } = {}) {
    const cacheKeyUrl = url.toString();
    const cached = this.cacheGet(cacheKeyUrl, accept, fresh);
    if (cached) return { ...cached, cached: true };

    let token = '';
    try {
      const value = await this.tokenReader();
      token = typeof value === 'string' ? value.trim() : '';
    } catch {
      token = '';
    }

    let tokenUsed = Boolean(token);
    let lastResponse = null;
    let lastPayload = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await this.request(cacheKeyUrl, accept, token);
      const responseText = await response.text();
      let payload = null;
      try {
        payload = responseText ? JSON.parse(responseText) : null;
      } catch {
        payload = null;
      }
      lastResponse = response;
      lastPayload = payload;
      if (response.status === 401 && tokenUsed) {
        token = '';
        tokenUsed = false;
        continue;
      }
      break;
    }

    const response = lastResponse;
    const payload = lastPayload;
    const rate = mapRate(response.headers);
    if (!response.ok) {
      const error = this.errorForResponse(response, payload);
      error.details.rate = rate;
      throw error;
    }
    if (payload === null && /json/i.test(response.headers.get('content-type') || accept) && ![204, 304].includes(response.status)) {
      throw new GitHubError('INVALID_RESPONSE', 'GitHub 返回了无法解析的内容，请稍后重试。', 502);
    }
    const value = { payload, rate, tokenUsed };
    this.cacheSet(cacheKeyUrl, accept, value, ttl);
    return { ...value, cached: false };
  }

  async getText(url, { accept = ACCEPT_README, ttl = 120_000, fresh = false } = {}) {
    const cached = this.cacheGet(url.toString(), accept, fresh);
    if (cached) return { ...cached, cached: true };
    let token = '';
    try {
      const value = await this.tokenReader();
      token = typeof value === 'string' ? value.trim() : '';
    } catch {
      token = '';
    }
    let tokenUsed = Boolean(token);
    let response = null;
    let body = '';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      response = await this.request(url, accept, token);
      body = await response.text();
      if (response.status === 401 && tokenUsed) {
        token = '';
        tokenUsed = false;
        continue;
      }
      break;
    }
    let payload = null;
    try {
      payload = body.startsWith('{') ? JSON.parse(body) : null;
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const error = this.errorForResponse(response, payload);
      error.details.rate = mapRate(response.headers);
      throw error;
    }
    const value = { text: body.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'), rate: mapRate(response.headers), tokenUsed };
    this.cacheSet(url.toString(), accept, value, ttl);
    return { ...value, cached: false };
  }

  async status() {
    let hasToken = false;
    let viewer = null;
    try {
      const token = await this.tokenReader();
      hasToken = typeof token === 'string' && Boolean(token.trim());
    } catch {
      hasToken = false;
    }
    if (hasToken) {
      try {
        const result = await this.getJson(githubUrl('/user'), { ttl: 300_000 });
        viewer = mapUser(result.payload);
        return {
          mode: 'authenticated',
          viewer,
          tokenConfigured: true,
          rate: result.rate,
          cached: Boolean(result.cached),
        };
      } catch (error) {
        // A stale or under-scoped token should not stop public browsing.
        if (error.code === 'RATE_LIMITED' || error.code === 'TIMEOUT' || error.code === 'NETWORK_ERROR') {
          throw error;
        }
      }
    }
    return { mode: 'anonymous', viewer, tokenConfigured: hasToken, rate: null, cached: false };
  }

  async discover(fresh = false) {
    const now = this.now();
    const since = new Date(now - 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const popularUrl = githubUrl('/search/repositories', {
      q: 'stars:>25000 archived:false',
      sort: 'stars',
      order: 'desc',
      per_page: 6,
      page: 1,
    });
    const freshUrl = githubUrl('/search/repositories', {
      q: `created:>${since} stars:>30 archived:false fork:false`,
      sort: 'stars',
      order: 'desc',
      per_page: 6,
      page: 1,
    });
    const [popular, rising] = await Promise.all([
      this.getJson(popularUrl, { ttl: 180_000, fresh }),
      this.getJson(freshUrl, { ttl: 180_000, fresh }),
    ]);
    const section = (result) => ({
      items: Array.isArray(result.payload?.items) ? result.payload.items.map(mapRepo).filter(Boolean) : [],
      totalCount: nonNegativeInt(result.payload?.total_count),
      cached: Boolean(result.cached),
      rate: result.rate,
    });
    return { popular: section(popular), rising: section(rising), generatedAt: new Date(now).toISOString() };
  }

  async search(params, fresh = false) {
    const q = normalizeSearchQuery(params.q);
    const page = normalizePage(params.page, 1, 50);
    const sort = ['stars', 'forks', 'updated'].includes(params.sort) ? params.sort : '';
    const query = { q, per_page: SEARCH_PAGE_SIZE, page };
    if (sort) {
      query.sort = sort;
      query.order = 'desc';
    }
    const url = githubUrl('/search/repositories', query);
    const result = await this.getJson(url, { ttl: 45_000, fresh });
    const totalCount = nonNegativeInt(result.payload?.total_count);
    const items = Array.isArray(result.payload?.items) ? result.payload.items.map(mapRepo).filter(Boolean) : [];
    return {
      query: q,
      sort: sort || 'best',
      page,
      totalCount,
      items,
      hasNext: page * SEARCH_PAGE_SIZE < Math.min(totalCount, 1000) && items.length > 0,
      rate: result.rate,
      cached: Boolean(result.cached),
    };
  }

  /**
   * The signed-in user's own repositories (including private ones), most
   * recently pushed first. Each repository gets a separate issue summary so
   * the list immediately answers "does this repository have open issues?".
   * Search API `total_count` is used because `open_issues_count` on a
   * repository also counts pull requests. A per-repository lookup failure is
   * reported as `issues.state = 'unavailable'` without hiding the repository.
   */
  async mine(fresh = false) {
    const identity = await this.status();
    if (identity.mode !== 'authenticated' || !identity.viewer?.login) {
      throw new GitHubError('AUTH_REQUIRED', '需要连接 GitHub 账号才能查看自己的仓库。', 401);
    }
    const owner = identity.viewer.login;
    const url = githubUrl('/user/repos', {
      affiliation: 'owner',
      visibility: 'all',
      sort: 'pushed',
      direction: 'desc',
      per_page: MINE_REPO_LIMIT,
      page: 1,
    });
    const result = await this.getJson(url, { ttl: 30_000, fresh });
    const raw = Array.isArray(result.payload) ? result.payload : [];
    const repos = raw.slice(0, MINE_REPO_LIMIT).map(mapRepo).filter(Boolean);

    const issueSummary = async (repo) => {
      if (repo.openIssues === 0) {
        return { state: 'ok', count: 0, items: [], truncated: false };
      }
      try {
        const searchResult = await this.getJson(githubUrl('/search/issues', {
          q: `repo:${repo.fullName} is:issue is:open`,
          sort: 'updated',
          order: 'desc',
          per_page: MINE_ISSUE_PREVIEW,
        }), { ttl: 45_000, fresh });
        const count = nonNegativeInt(searchResult.payload?.total_count);
        const found = Array.isArray(searchResult.payload?.items) ? searchResult.payload.items : [];
        const items = found
          .filter((entry) => !entry?.pull_request)
          .map((entry) => mapIssue(entry, 'issues'))
          .filter(Boolean);
        return { state: 'ok', count, items, truncated: count > items.length };
      } catch (error) {
        return {
          state: 'unavailable',
          count: null,
          items: [],
          truncated: false,
          code: error?.code || 'UNKNOWN',
        };
      }
    };
    const reposWithIssues = await mapWithConcurrency(
      repos, MINE_ISSUE_CONCURRENCY, async (repo) => ({ ...repo, issues: await issueSummary(repo) }),
    );
    return {
      owner,
      items: reposWithIssues,
      limitReached: raw.length >= MINE_REPO_LIMIT,
      generatedAt: new Date(this.now()).toISOString(),
      rate: result.rate,
      cached: Boolean(result.cached),
    };
  }

  async repo(ref, fresh = false) {
    const { fullName } = parseRepo(ref);
    const result = await this.getJson(githubUrl(`/repos/${fullName}`), { ttl: 30_000, fresh });
    const repo = mapRepo(result.payload);
    if (!repo) throw new GitHubError('INVALID_RESPONSE', 'GitHub 返回了无法识别的仓库信息。', 502);
    return { repo, rate: result.rate, cached: Boolean(result.cached) };
  }

  async readme(ref, fresh = false) {
    const { fullName } = parseRepo(ref);
    try {
      const result = await this.getText(githubUrl(`/repos/${fullName}/readme`), { fresh });
      const source = result.text || '';
      return {
        available: Boolean(source.trim()),
        text: source.slice(0, README_LIMIT),
        truncated: source.length > README_LIMIT,
        length: source.length,
        rate: result.rate,
        cached: Boolean(result.cached),
      };
    } catch (error) {
      if (error.code === 'NOT_FOUND') {
        return { available: false, text: '', truncated: false, length: 0, rate: null, cached: false };
      }
      throw error;
    }
  }

  async issues(params, fresh = false) {
    const { fullName } = parseRepo(params.repo);
    const kind = params.kind === 'pulls' ? 'pulls' : 'issues';
    const state = params.state === 'closed' ? 'closed' : 'open';
    const page = normalizePage(params.page, 1, 50);
    const query = {
      state,
      per_page: ISSUE_PAGE_SIZE,
      page,
      sort: 'updated',
      direction: 'desc',
    };
    const url = githubUrl(`/repos/${fullName}/${kind}`, query);
    const result = await this.getJson(url, { ttl: 30_000, fresh });
    const raw = Array.isArray(result.payload) ? result.payload : [];
    const items = raw
      .filter((entry) => kind === 'pulls' || !entry.pull_request)
      .map((entry) => mapIssue(entry, kind))
      .filter(Boolean);
    return {
      repo: fullName,
      kind,
      state,
      page,
      items,
      hasNext: raw.length === ISSUE_PAGE_SIZE,
      rate: result.rate,
      cached: Boolean(result.cached),
    };
  }
}

export { ACCEPT_JSON, ACCEPT_README };

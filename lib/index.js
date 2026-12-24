import { GitHubClient, GitHubError } from './github.js';

export const name = 'github-console-left';
export const inject = ['webServer'];

export const ROUTE_PREFIX = '/github-console-left/api';
export const CLIENT_HEADER = 'x-ghl-client';
export const CREDENTIAL_KEY = 'dsh-github/token';

/**
 * Read the GitHub token already stored for the DSH GitHub tools. Missing or
 * unreadable credentials simply mean public, anonymous access.
 */
export function createTokenReader(ctx) {
  return async () => {
    try {
      const store = typeof ctx.get === 'function' ? ctx.get('credentials') : null;
      if (!store || typeof store.readRecord !== 'function') return '';
      const record = await store.readRecord(CREDENTIAL_KEY);
      return record?.kind === 'api-key' && typeof record.key === 'string' ? record.key : '';
    } catch {
      return '';
    }
  };
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(payload));
}

function flag(params, key) {
  return params.get(key) === '1';
}

/**
 * Build the seven exact webServer routes. Exported separately so the complete
 * request/response boundary can be tested against a fake upstream.
 */
export function routeDefinitions(client) {
  const routes = {
    status: () => client.status(),
    mine: (params) => client.mine(flag(params, 'fresh')),
    discover: (params) => client.discover(flag(params, 'fresh')),
    search: (params) => client.search({
      q: params.get('q') || '',
      page: params.get('page') || '1',
      sort: params.get('sort') || '',
    }, flag(params, 'fresh')),
    repo: (params) => client.repo(params.get('repo') || '', flag(params, 'fresh')),
    readme: (params) => client.readme(params.get('repo') || '', flag(params, 'fresh')),
    issues: (params) => client.issues({
      repo: params.get('repo') || '',
      kind: params.get('kind') || 'issues',
      state: params.get('state') || 'open',
      page: params.get('page') || '1',
    }, flag(params, 'fresh')),
  };

  return Object.entries(routes).map(([key, run]) => ({
    kind: 'exact',
    path: `${ROUTE_PREFIX}/${key}`,
    auth: 'required',
    handler: async (req, res) => {
      try {
        if (req.method !== 'GET') {
          res.setHeader?.('allow', 'GET');
          throw new GitHubError('METHOD_NOT_ALLOWED', '此接口只支持 GET 请求。', 405);
        }
        if (String(req.headers?.[CLIENT_HEADER] || '') !== '1') {
          throw new GitHubError('CLIENT_REQUIRED', '仅接受来自 GitHub 控制台界面的请求。', 403);
        }
        const url = new URL(req.url || '/', 'http://localhost');
        const data = await run(url.searchParams);
        sendJson(res, 200, { ok: true, ...data });
      } catch (error) {
        if (error instanceof GitHubError) {
          sendJson(res, error.status, {
            ok: false,
            error: {
              code: error.code,
              message: error.message,
              ...(error.details || {}),
            },
          });
          return;
        }
        // Avoid logging request headers or any credential-bearing object.
        console.warn?.(`[github-console-left] unexpected route error: ${error?.name || 'Error'}`);
        sendJson(res, 500, {
          ok: false,
          error: { code: 'INTERNAL', message: 'GitHub 控制台暂时无法完成这个请求，请稍后重试。' },
        });
      }
    },
  }));
}

export function apply(ctx, config = {}) {
  const tokenReader = createTokenReader(ctx);
  const client = new GitHubClient({
    tokenReader,
    ...(Number.isFinite(config.timeoutMs) && config.timeoutMs > 0 ? { timeoutMs: config.timeoutMs } : {}),
  });
  for (const route of routeDefinitions(client)) {
    ctx.effect(() => ctx.webServer.register(route), `github-console-left: ${route.path}`);
  }
  return client;
}

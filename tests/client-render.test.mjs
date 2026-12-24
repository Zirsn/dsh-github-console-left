import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const source = readFileSync(new URL('../client/client.js', import.meta.url), 'utf8');
let registered;
const sandbox = {
  window: { __ModuleLoader__: { load(definition) { registered = definition; } } },
  console, URL, Intl, Date, JSON, Promise, setTimeout, clearTimeout, AbortController,
};
vm.runInNewContext(source, sandbox, { filename: 'client/client.js' });
assert.equal(registered.id, 'dsh-github-console-left');
const service = registered.factory((name) => {
  if (name === 'react') return React;
  throw new Error(`Unexpected client dependency: ${name}`);
});
const GH = service.__test.GH;
const T = service.__test;
const h = React.createElement;

function translator(dictionary = GH.ZH) {
  return (key, params = {}) => {
    const template = dictionary[key] ?? GH.EN[key] ?? key;
    return String(template).replace(/\{(\w+)\}/g, (match, name) => (params && Object.hasOwn(params, name) ? String(params[name]) : match));
  };
}
const t = translator();
const tEn = translator(GH.EN);
const render = (element) => renderToStaticMarkup(element);

function repo(overrides = {}) {
  return {
    fullName: 'octo/hello', name: 'hello', owner: 'octo', ownerUrl: 'https://github.com/octo',
    description: 'A friendly repository for rendering', htmlUrl: 'https://github.com/octo/hello',
    homepage: 'https://example.com', stars: 12345, forks: 678, watchers: 90, openIssues: 12,
    language: 'JavaScript', topics: ['ui', 'tools'], license: 'MIT', defaultBranch: 'main',
    archived: false, fork: false, isPrivate: false, createdAt: '2020-01-01T00:00:00Z',
    updatedAt: '2026-01-10T00:00:00Z', pushedAt: '2026-01-09T00:00:00Z', sizeKB: 2048,
    ...overrides,
  };
}

function issue(overrides = {}) {
  return {
    kind: 'issue', number: 42, title: 'A useful issue', state: 'open', draft: false, merged: false,
    user: { login: 'alice', htmlUrl: 'https://github.com/alice' }, labels: [{ name: 'bug', color: '#d73a4a' }],
    comments: 3, updatedAt: '2026-01-10T00:00:00Z', htmlUrl: 'https://github.com/octo/hello/issues/42',
    ...overrides,
  };
}

test('客户端模块通过 __ModuleLoader__ 注册，只注入 slots 并携带中英文文案', () => {
  assert.equal(registered.id, 'dsh-github-console-left');
  assert.deepEqual([...service.inject], ['slots', 'locale']);
  assert.equal(typeof service.apply, 'function');
  assert.deepEqual(Object.keys(GH.ZH).sort(), Object.keys(GH.EN).sort());
  assert.ok(GH.CSS.includes('.ghl-root'));
  assert.ok(GH.CSS.includes('@container ghl'));
  assert.ok(GH.CSS.includes('prefers-reduced-motion'));
  assert.equal(T.localeTagOf('zh-CN'), 'zh-CN');
  assert.equal(T.localeTagOf('en-US'), 'en');
  assert.equal(T.localeTagOf(null), 'en');
});

test('基础格式化与安全 URL 白名单', () => {
  assert.equal(T.safeHref('https://github.com/octo/hello'), 'https://github.com/octo/hello');
  assert.equal(T.safeHref('http://example.com/a b'), 'http://example.com/a%20b');
  for (const value of ['javascript:alert(1)', 'data:text/html,bad', 'file:///C:/Windows/win.ini', 'vbscript:msgbox', '', 'not a url']) {
    assert.equal(T.safeHref(value), '');
  }
  assert.equal(T.formatSize(512), '512 KB');
  assert.equal(T.formatSize(2048), '2 MB');
  assert.equal(T.formatSize('bad'), '0 KB');
  assert.equal(T.relativeTime('not-a-date', t), '时间未知');
  assert.equal(T.relativeTime(new Date().toISOString(), t), '刚刚');
  assert.equal(T.relativeTime(new Date().toISOString(), tEn), 'just now');
  assert.equal(T.compactNumber(999, 'en-US'), '999');
});

test('README Markdown：标题、强调、代码、删除线、列表、引用、表格、链接与代码围栏', () => {
  const markdown = [
    '# Heading one', '', 'Hello **world** with `inline code`, ~~old~~ and https://example.com/path.', '',
    '## Links', '[Safe](https://example.com/docs) and [unsafe](javascript:alert(1)).', '',
    '> A quoted line', '',
    '- first item', '- second item', '', '1. ordered one', '2. ordered two', '',
    '| Name | Score |', '| :--- | ---: |', '| **alpha** | 10 |', '',
    '```js', 'const x = "<img src=x onerror=alert(1)>";', '```',
  ].join('\n');
  const html = render(h(T.MiniMarkdown, { source: markdown }));
  assert.match(html, /<h1[^>]*>Heading one<\/h1>/);
  assert.match(html, /<h2[^>]*>Links<\/h2>/);
  assert.match(html, /<strong[^>]*>world<\/strong>/);
  assert.match(html, /<code[^>]*>inline code<\/code>/);
  assert.match(html, /<del[^>]*>old<\/del>/);
  assert.match(html, /<a[^>]+href="https:\/\/example\.com\/path"/);
  assert.match(html, /<a[^>]+href="https:\/\/example\.com\/docs"[^>]*>Safe/);
  assert.match(html, /<blockquote/);
  assert.match(html, /<ul/);
  assert.match(html, /<ol/);
  assert.match(html, /<table/);
  assert.match(html, /<th>Name<\/th>/);
  assert.match(html, /<th>Score<\/th>/);
  assert.match(html, /<td><strong[^>]*>alpha<\/strong><\/td>/);
  assert.match(html, /data-lang="js"/);
  assert.match(html, /const x = &quot;&lt;img src=x onerror=alert\(1\)&gt;&quot;;/);
  assert.equal(html.includes('<img'), false);
  assert.equal(/href="javascript:/i.test(html), false);
});

test('README Markdown 对 script、事件属性、iframe、svg 与各类危险链接做白名单净化', () => {
  const attacks = [
    '<script>alert(1)</script>',
    '<img src=x onerror="alert(1)">',
    '<iframe src="https://evil.example"></iframe>',
    '<svg onload=alert(1)><a href="javascript:alert(1)">x</a></svg>',
    '[click](javascript:alert(1))',
    '[data](data:text/html;base64,PHNjcmlwdD4=)',
    '[file](file:///C:/Windows/win.ini)',
    '![remote tracking pixel](https://evil.example/pixel.png)',
    '[![badge](https://evil.example/badge.svg)](https://evil.example/target)',
    'https://example.com/ok?x=1&y=<script>alert(1)</script>',
  ];
  const html = render(h(T.MiniMarkdown, { source: attacks.join('\n\n') }));
  for (const forbidden of ['<script', '<iframe', '<svg', '<img', 'onerror=', 'onload=', 'javascript:', 'data:text', 'file://', 'evil.example']) {
    assert.equal(html.toLowerCase().includes(forbidden.toLowerCase()), false, `unexpected ${forbidden}`);
  }
});

test('Markdown 支持嵌套强调、自动链接去除尾部标点与空源码', () => {
  const inline = render(h('div', null, T.renderInline('**bold and `code` inside** then https://example.com/a.', 'k')));
  assert.match(inline, /<strong[^>]*>bold and <code[^>]*>code<\/code> inside<\/strong>/);
  assert.match(inline, /href="https:\/\/example\.com\/a"/);
  assert.equal(render(h(T.MiniMarkdown, { source: '' })), '<div class="ghl-md"><p class="ghl-md-p"></p></div>');
  assert.equal(render(h(T.MiniMarkdown, { source: '\u0000\u0001plain & < > 中文' })).includes('中文'), true);
});

test('发现页：加载态、数据态、错误态与语言切换', () => {
  const reload = () => {};
  const loading = render(h(T.DiscoverView, { resource: { loading: true, data: null, error: null, reload }, t, locale: 'zh-CN', onOpen() {}, onSearch() {} }));
  assert.match(loading, /ghl-grid--skeleton/);
  assert.match(loading, /role="status"/);
  assert.match(loading, /正在加载/);
  assert.match(loading, /去开源世界里/);
  const data = {
    popular: { items: [repo()] },
    rising: { items: [repo({ fullName: 'new/project', name: 'project', owner: 'new', description: '' })] },
  };
  const ready = render(h(T.DiscoverView, { resource: { loading: false, data, error: null, reload }, t, locale: 'zh-CN', onOpen() {}, onSearch() {} }));
  assert.match(ready, /人气项目/);
  assert.match(ready, /新星正在升起/);
  assert.match(ready, /hello/);
  assert.match(ready, /new\/project/);
  assert.match(ready, /这个仓库还没有填写简介/);
  assert.equal((ready.match(/<article class="ghl-repo-card"/g) || []).length, 2);
  assert.match(ready, /<button[^>]*class="ghl-chip"[^>]*>AI 智能体<\/button>/);
  const failed = render(h(T.DiscoverView, {
    resource: { loading: false, data: null, error: Object.assign(new Error('offline'), { code: 'NETWORK_ERROR' }), reload },
    t, locale: 'zh-CN', onOpen() {}, onSearch() {},
  }));
  assert.match(failed, /这一页没有加载成功/);
  assert.match(failed, /role="alert"/);
  assert.match(failed, /无法连接工作台服务/);
  assert.match(failed, /重试/);
  const en = render(h(T.DiscoverView, { resource: { loading: false, data, error: null, reload }, t: tEn, locale: 'en', onOpen() {}, onSearch() {} }));
  assert.match(en, /Popular right now/);
  assert.match(en, /Rising stars/);
});

test('搜索页：结果、空态、排序与分页控件的服务端输出', () => {
  const data = { items: [repo()], totalCount: 627, hasNext: true };
  const html = render(h(T.SearchView, {
    view: { name: 'search', query: 'language:rust stars:>5000', sort: 'stars', page: 1 },
    resource: { loading: false, data, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onSort() {}, onPage() {}, onDiscover() {},
  }));
  assert.match(html, /“language:rust stars:&gt;5000” 的搜索结果/);
  assert.match(html, /找到约 627 个仓库/);
  assert.match(html, /<option value="best">最佳匹配<\/option>/);
  assert.match(html, /<option value="stars" selected="">Star 最多<\/option>/);
  assert.match(html, /aria-label="pagination"/);
  assert.equal(/<button[^>]*disabled=""[^>]*>.*?上一页/.test(html), true);
  assert.match(html, /下一张|下一页/);
  const empty = render(h(T.SearchView, {
    view: { name: 'search', query: 'none', sort: 'best', page: 1 },
    resource: { loading: false, data: { items: [], totalCount: 0, hasNext: false }, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onSort() {}, onPage() {}, onDiscover() {},
  }));
  assert.match(empty, /没有找到合适的仓库/);
  assert.equal(empty.includes('aria-label="pagination"'), false);
});

test('仓库详情：加载骨架、概览 README、Issues / Pulls 与错误分支', () => {
  const baseProps = {
    view: { name: 'repo', repo: 'octo/hello', key: 2 },
    repoRes: { loading: true, data: null, error: null, reload() {} },
    readmeRes: { loading: true, data: null, error: null, reload() {} },
    listRes: { loading: false, data: null, error: null, reload() {} },
    tab: 'overview', controls: { state: 'open', page: 1 }, t, locale: 'zh-CN',
    onBack() {}, onTab() {}, onListState() {}, onListPage() {}, onOpen() {},
  };
  const loading = render(h(T.RepoView, baseProps));
  assert.match(loading, /正在打开仓库/);
  assert.match(loading, /ghl-skel-card/);

  const readyProps = {
    ...baseProps,
    repoRes: { loading: false, data: { repo: repo() }, error: null, reload() {} },
    readmeRes: { loading: false, data: { available: true, text: '# Hello README\n\nRead [docs](https://example.com/docs).', truncated: false }, error: null, reload() {} },
  };
  const overview = render(h(T.RepoView, readyProps));
  assert.match(overview, /octo/);
  assert.match(overview, /hello/);
  assert.match(overview, /A friendly repository for rendering/);
  assert.match(overview, /role="tablist"/);
  assert.match(overview, /aria-selected="true"[^>]*>.*?概览/);
  assert.match(overview, /<h1[^>]*>Hello README<\/h1>/);
  assert.match(overview, /href="https:\/\/example\.com\/docs"/);
  assert.match(overview, /仓库信息/);
  assert.match(overview, /MIT/);
  assert.match(overview, /main/);
  assert.match(overview, /2 MB/);
  assert.equal(overview.includes('rel="noopener noreferrer"'), true);

  const noReadme = render(h(T.RepoView, { ...readyProps, readmeRes: { loading: false, data: { available: false, text: '', truncated: false }, error: null, reload() {} } }));
  assert.match(noReadme, /这个仓库还没有 README/);
  const shortReadme = render(h(T.RepoView, { ...readyProps, readmeRes: { loading: false, data: { available: true, text: 'abc', truncated: true }, error: null, reload() {} } }));
  assert.match(shortReadme, /前 16,000 个字符/);

  const issuesProps = {
    ...readyProps,
    tab: 'issues', controls: { state: 'open', page: 1 },
    listRes: { loading: false, data: { items: [issue(), issue({ kind: 'pull', number: 7, title: 'Merged fix', merged: true, labels: [] })], hasNext: false }, error: null, reload() {} },
  };
  const issues = render(h(T.RepoView, issuesProps));
  assert.match(issues, /A useful issue/);
  assert.match(issues, /Merged fix/);
  assert.match(issues, /已合并/);
  assert.match(issues, /#42/);
  assert.match(issues, /@alice/);
  assert.match(issues, /ghl-label/);

  const pullsEmpty = render(h(T.IssuesPanel, {
    repo: repo(), tab: 'pulls', controls: { state: 'closed', page: 1 },
    resource: { loading: false, data: { items: [], hasNext: false }, error: null, reload() {} },
    t, locale: 'zh-CN', onState() {}, onPage() {},
  }));
  assert.match(pullsEmpty, /这里很安静/);
  assert.match(pullsEmpty, /没有已关闭的 Pull request/);

  const failed = render(h(T.RepoView, { ...baseProps, repoRes: { loading: false, data: null, error: Object.assign(new Error('missing'), { code: 'NOT_FOUND' }), reload() {} } }));
  assert.match(failed, /这一页没有加载成功/);
  assert.match(failed, /没有找到这个 GitHub 仓库/);
  assert.equal(failed.includes('A friendly repository'), false);
});

test('GitHubConsole 默认打开「我的仓库」，首屏给出清晰的加载反馈', () => {
  const html = render(h(T.GitHubConsole, { t, getLocale: () => ({ active: 'zh-CN' }) }));
  assert.match(html, /<style>/);
  assert.match(html, /class="ghl-root"/);
  assert.match(html, /data-ghl-view="mine"/);
  assert.match(html, /我的仓库/);
  assert.match(html, /一眼看清。/);
  assert.match(html, /正在整理你的仓库…/);
  assert.match(html, /role="search"/);
  assert.match(html, /aria-label="搜索 GitHub 仓库"/);
  assert.match(html, /placeholder="搜索仓库，例如 rust-lang\/rust 或 topic:cli"/);
  assert.match(html, /role="status"/);
  assert.match(html, /正在确认访问方式/);
  assert.match(html, /ghl-grid--skeleton/);
  assert.equal(/undefined|\[object Object\]|NaN/.test(html), false);
  const en = render(h(T.GitHubConsole, { t: tEn, getLocale: () => ({ active: 'en-US' }) }));
  assert.match(en, /Search repositories/);
  assert.match(en, /Gathering your repositories/);
  assert.match(en, /Your repositories/);
  assert.match(en, /data-ghl-view="mine"/);
});

test('我的仓库卡片：公开/私有、最近推送与开放 Issue 状态一目了然', () => {
  const open = repo({
    fullName: 'Zirsn/qimu-workbench', name: 'qimu-workbench', owner: 'Zirsn', isPrivate: true,
    ownerUrl: 'https://github.com/Zirsn', htmlUrl: 'https://github.com/Zirsn/qimu-workbench',
    issues: {
      state: 'ok', count: 3, truncated: true,
      items: [
        issue({ number: 12, title: 'Window loses state', htmlUrl: 'https://github.com/Zirsn/qimu-workbench/issues/12' }),
        issue({ number: 9, title: 'Theme request', htmlUrl: 'https://github.com/Zirsn/qimu-workbench/issues/9' }),
        issue({ number: 8, title: 'Hidden third', htmlUrl: 'https://github.com/Zirsn/qimu-workbench/issues/8' }),
      ],
    },
  });
  const html = render(h(T.MineRepoCard, { repo: open, t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {} }));
  assert.match(html, /ghl-mine-card is-attention/);
  assert.match(html, /data-issue-state="attention"/);
  assert.match(html, /qimu-workbench/);
  assert.match(html, /私有/);
  assert.match(html, /3 个开放 Issue/);
  assert.match(html, /#12 Window loses state/);
  assert.match(html, /#9 Theme request/);
  assert.equal(html.includes('Hidden third'), false);
  assert.match(html, /查看 Issues/);
  assert.match(html, /href="https:\/\/github\.com\/Zirsn\/qimu-workbench\/issues\/12"/);
  assert.equal(html.includes('github.com/octo/hello'), false);
  assert.match(html, /推送于/);
  assert.equal(/undefined|\[object Object\]|NaN/.test(html), false);

  const clear = render(h(T.MineRepoCard, {
    repo: repo({ issues: { state: 'ok', count: 0, items: [], truncated: false } }),
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {},
  }));
  assert.match(clear, /ghl-mine-card is-clear/);
  assert.match(clear, /没有开放 Issue/);
  assert.equal(clear.includes('查看 Issues'), false);
  assert.match(clear, /公开/);

  const unreadable = render(h(T.MineRepoCard, {
    repo: repo({ issues: { state: 'unavailable', count: null, items: [], truncated: false, code: 'RATE_LIMITED' } }),
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {},
  }));
  assert.match(unreadable, /ghl-mine-card is-unavailable/);
  assert.match(unreadable, /Issue 状态暂不可用/);
  assert.match(unreadable, /仓库仍可正常查看/);
  assert.match(unreadable, /A friendly repository for rendering/);
  assert.equal(unreadable.includes('查看 Issues'), false);

  const english = render(h(T.MineRepoCard, {
    repo: repo({ issues: { state: 'ok', count: 1, items: [issue()], truncated: false } }),
    t: tEn, locale: 'en-US', onOpen() {}, onOpenIssues() {},
  }));
  assert.match(english, /1 open issue/);
  assert.match(english, /View issues/);
});

test('我的仓库视图：未登录引导、已登录加载、汇总统计、空态与错误态', () => {
  const loadingStatus = render(h(T.MineView, {
    statusRes: { loading: true, data: null, error: null, reload() {} },
    resource: { loading: false, data: null, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(loadingStatus, /正在整理你的仓库…/);
  assert.match(loadingStatus, /ghl-grid--skeleton/);

  const anonymous = render(h(T.MineView, {
    statusRes: { loading: false, data: { mode: 'anonymous', viewer: null, tokenConfigured: false }, error: null, reload() {} },
    resource: { loading: false, data: null, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(anonymous, /连接 GitHub 后查看自己的仓库/);
  assert.match(anonymous, /去开源发现看看/);
  assert.equal(anonymous.includes('ghl-grid--skeleton'), false);

  const readyStatus = { loading: false, data: { mode: 'authenticated', viewer: { login: 'Zirsn' } }, error: null, reload() {} };
  const awaitingRepos = render(h(T.MineView, {
    statusRes: readyStatus,
    resource: { loading: true, data: null, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(awaitingRepos, /@Zirsn/);
  assert.match(awaitingRepos, /ghl-grid--skeleton/);

  const items = [
    repo({ fullName: 'Zirsn/has-issues', owner: 'Zirsn', isPrivate: true, issues: { state: 'ok', count: 4, items: [issue()], truncated: false } }),
    repo({ fullName: 'Zirsn/unavailable', owner: 'Zirsn', issues: { state: 'unavailable', count: null, items: [], truncated: false, code: 'NETWORK_ERROR' } }),
    repo({ fullName: 'Zirsn/clean', owner: 'Zirsn', issues: { state: 'ok', count: 0, items: [], truncated: false } }),
  ];
  const ready = render(h(T.MineView, {
    statusRes: readyStatus,
    resource: { loading: false, data: { owner: 'Zirsn', items, limitReached: true }, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(ready, /我的仓库/);
  assert.match(ready, /<strong>3\+<\/strong><span>个仓库<\/span>/);
  assert.match(ready, /<strong>4\+<\/strong><span>个开放 Issue<\/span>/);
  assert.match(ready, /<strong>1<\/strong><span>个私有仓库<\/span>/);
  assert.match(ready, /最近推送/);
  assert.match(ready, /has-issues/);
  assert.match(ready, /unavailable/);
  assert.match(ready, /clean/);
  assert.match(ready, /最多显示最近推送的 100 个仓库/);
  assert.equal(/undefined|\[object Object\]|NaN/.test(ready), false);

  const empty = render(h(T.MineView, {
    statusRes: readyStatus,
    resource: { loading: false, data: { owner: 'Zirsn', items: [], limitReached: false }, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(empty, /还没有自己的仓库/);
  assert.match(empty, /<strong>0<\/strong><span>个仓库<\/span>/);

  const failed = render(h(T.MineView, {
    statusRes: readyStatus,
    resource: { loading: false, data: null, error: Object.assign(new Error('rate'), { code: 'RATE_LIMITED' }), reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(failed, /这一页没有加载成功/);
  assert.match(failed, /请求配额暂时用尽/);

  const statusFailed = render(h(T.MineView, {
    statusRes: { loading: false, data: null, error: Object.assign(new Error('offline'), { code: 'NETWORK_ERROR' }), reload() {} },
    resource: { loading: false, data: null, error: null, reload() {} },
    t, locale: 'zh-CN', onOpen() {}, onOpenIssues() {}, onDiscover() {},
  }));
  assert.match(statusFailed, /这一页没有加载成功/);
  assert.match(statusFailed, /无法连接工作台服务/);
});

test('apply 注册语言、左侧入口与主面板，并复用 DSH locale 与 slots 服务', () => {
  const localeRegistrations = [];
  const slotRegistrations = [];
  const effects = [];
  const ctx = {
    effect(fn, label) { effects.push(label); return fn(); },
    locale: {
      bind(namespace) { assert.equal(namespace, 'github-console-left'); return t; },
      register(namespace, values) { localeRegistrations.push([namespace, values]); return () => {}; },
      getLocale() { return { active: 'zh-CN' }; },
    },
    slots: {
      inject(name, callback) { effects.push(`inject:${name}`); return callback(); },
      register(definition, component) { slotRegistrations.push([definition, component]); return () => {}; },
    },
  };
  service.apply(ctx);
  assert.equal(localeRegistrations.length, 1);
  assert.equal(localeRegistrations[0][0], 'github-console-left');
  assert.equal(localeRegistrations[0][1].zh['entry.label'], 'GitHub 控制台');
  assert.equal(slotRegistrations.length, 2);
  const [sidebarDef, sidebarComponent] = slotRegistrations[0];
  assert.deepEqual({ name: sidebarDef.name, id: sidebarDef.id, order: sidebarDef.order, locale: sidebarDef.locale }, {
    name: 'sidebar.panellist', id: 'github-console-left', order: 31, locale: 'github-console-left',
  });
  assert.equal(sidebarDef.label(), 'GitHub 控制台');
  const glyph = render(h(sidebarComponent));
  assert.match(glyph, /<svg/);
  assert.equal(/undefined/.test(glyph), false);
  const [mainDef, mainComponent] = slotRegistrations[1];
  assert.equal(mainDef.name, 'main');
  assert.equal(mainDef.key, 'github-console-left');
  assert.equal(typeof mainDef.inject, 'function');
  assert.deepEqual({ ...mainDef.inject() }, {});
  assert.match(render(h(mainComponent)), /class="ghl-root"/);
  assert.ok(effects.includes('inject:sidebar.panellist'));
  assert.equal(effects.length, 5);
});

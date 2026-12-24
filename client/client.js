/*
 * GitHub 控制台 · DSH client half.
 *
 * Plain browser module (no JSX, no imports): DSH's web module loader hands the
 * factory a scoped `require`, from which we take only React. Every style rule
 * below is namespaced under `.ghl-root`; translation keys live in the plugin's
 * own locale namespace.
 */
window.__ModuleLoader__.load({
  id: 'dsh-github-console-left',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

    const NS = 'github-console-left';
    const API_ROOT = '/github-console-left/api';
    const CLIENT_HEADER = 'x-ghl-client';

    /* ------------------------------- i18n ------------------------------- */

    const ZH = {
      'entry.label': 'GitHub 控制台',
      'header.readonly': '只读浏览',
      'actions.refresh': '刷新',
      'actions.search': '搜索',
      'actions.clear': '清空',
      'actions.retry': '重试',
      'actions.back': '返回',
      'actions.viewAll': '查看全部',
      'actions.openGithub': '在 GitHub 打开',
      'status.loading': '正在确认访问方式',
      'status.anonymous': '公开浏览',
      'status.auth': '已连接 @{user}',
      'status.anonymousTitle': '未读取到 GitHub 登录信息，以匿名方式访问公共 API。',
      'status.authTitle': '正在使用 DSH 中保存的 GitHub 登录信息，仅执行只读请求。',
      'status.rateTitle': 'GitHub API 配额：剩余 {remaining} / {limit}',
      'status.unavailable': '状态未知',
      'status.unavailableTitle': '无法确认 GitHub 访问状态，请稍后刷新。',
      'search.placeholder': '搜索仓库，例如 rust-lang/rust 或 topic:cli',
      'search.label': '搜索 GitHub 仓库',
      'discover.eyebrow': 'OPEN SOURCE · AT A GLANCE',
      'discover.titleA': '去开源世界里，',
      'discover.titleB': '找点灵感。',
      'discover.subtitle': '浏览真实的 GitHub 仓库，看看正在被许多人使用的项目，也看看刚刚出现的新想法。读一读它们的故事、议题与讨论。',
      'discover.quickLabel': '试试这些方向',
      'chip.agents': 'AI 智能体',
      'chip.rust': 'Rust 工具',
      'chip.frontend': '前端框架',
      'chip.python': 'Python',
      'chip.tools': '开发工具',
      'discover.popularTitle': '人气项目',
      'discover.popularHint': '此刻最受关注的仓库',
      'discover.popularAction': '按 Star 继续探索',
      'discover.risingTitle': '新星正在升起',
      'discover.risingHint': '最近六周创建、正在被看见的项目',
      'discover.risingAction': '看看这批新项目',
      'discover.footnote': '数据来自 GitHub 公共 API · 只读访问 · 不在本机保存浏览记录',
      'discover.emptySection': '暂时没有可展示的项目，稍后再来看看。',
      'mine.eyebrow': 'MY REPOSITORIES · 个人仓库',
      'mine.title': '我的仓库，',
      'mine.titleAccent': '一眼看清。',
      'mine.subtitle': '最近推送的仓库、访问权限，以及每个仓库的开放 Issue，都安静地收在这一页。',
      'mine.explore': '去开源发现看看',
      'mine.statRepos': '个仓库',
      'mine.statIssues': '个开放 Issue',
      'mine.statPrivate': '个私有仓库',
      'mine.listTitle': '最近推送',
      'mine.listHint': '按最近推送排序 · 每张卡片直接显示开放 Issue',
      'mine.loading': '正在整理你的仓库…',
      'mine.emptyTitle': '还没有自己的仓库',
      'mine.emptyHint': '在 GitHub 创建或导入仓库后，回到这里刷新就能看到。',
      'mine.limit': '最多显示最近推送的 100 个仓库。',
      'mine.private': '私有',
      'mine.public': '公开',
      'mine.pushed': '推送于 {time}',
      'mine.issueNone': '没有开放 Issue',
      'mine.issueOne': '1 个开放 Issue',
      'mine.issueMany': '{count} 个开放 Issue',
      'mine.issueUnavailable': 'Issue 状态暂不可用',
      'mine.issueUnavailableHint': '仓库仍可正常查看，稍后刷新即可重试。',
      'mine.viewIssues': '查看 Issues',
      'mine.anonymousTitle': '连接 GitHub 后查看自己的仓库',
      'mine.anonymousMessage': '还读不到 GitHub 登录信息。请在 DSH 中配置 GitHub 凭据后刷新；匿名模式下仍可搜索仓库和浏览开源发现。',
      'mine.anonymousAction': '先去开源发现看看',
      'mine.authPendingTitle': '正在连接 GitHub',
      'mine.authPendingMessage': '正在确认登录状态与仓库权限，请稍候。',
      'repo.noDescription': '这个仓库还没有填写简介。',
      'repo.view': '查看',
      'repo.openGithub': '在 GitHub 打开',
      'repo.externalTitle': '在新标签页打开 GitHub',
      'repo.back': '返回',
      'repo.eyebrow': 'REPOSITORY · 开源项目',
      'repo.tabOverview': '概览',
      'repo.tabIssues': 'Issues',
      'repo.tabPulls': 'Pull requests',
      'repo.aboutTitle': '仓库信息',
      'repo.infoLicense': '许可证',
      'repo.infoBranch': '默认分支',
      'repo.infoUpdated': '最近更新',
      'repo.infoPushed': '最近推送',
      'repo.infoCreated': '创建于',
      'repo.infoSize': '仓库大小',
      'repo.infoTopics': '主题',
      'repo.infoHomepage': '项目主页',
      'repo.licenseNone': '未声明',
      'repo.archived': '已归档',
      'repo.fork': 'Fork 仓库',
      'repo.private': '私有仓库',
      'repo.readmeTitle': 'README',
      'repo.readmeOpen': '在 GitHub 阅读全文',
      'repo.readmeLoading': '正在展开 README…',
      'repo.readmeUnavailable': '这个仓库还没有 README。',
      'repo.readmeUnavailableHint': '有些项目把说明放在 Wiki 或项目主页里。',
      'repo.readmeErrorTitle': 'README 暂时无法读取',
      'repo.readmeTruncated': '内容较长，此处只展示前 16,000 个字符。',
      'repo.readmeImagesNote': '预览已省略远程图片。',
      'repo.homepage': '项目主页',
      'repo.notAvailable': '—',
      'repo.loading': '正在打开仓库…',
      'stats.stars': 'Stars',
      'stats.forks': 'Forks',
      'stats.watching': 'Watching',
      'stats.issues': 'Open issues',
      'search.eyebrow': 'SEARCH · REPOSITORIES',
      'search.resultsFor': '“{query}” 的搜索结果',
      'search.sortLabel': '排序',
      'sort.best': '最佳匹配',
      'sort.stars': 'Star 最多',
      'sort.forks': 'Fork 最多',
      'sort.updated': '最近更新',
      'search.count': '找到约 {count} 个仓库',
      'search.emptyTitle': '没有找到合适的仓库',
      'search.emptyHint': '试试更短的关键词，或检查 GitHub 搜索条件，例如 language:python 或 topic:cli。',
      'search.backDiscover': '回到发现',
      'search.loading': '正在寻找仓库…',
      'time.justNow': '刚刚',
      'common.loading': '正在加载…',
      'common.prev': '上一页',
      'common.next': '下一页',
      'common.somethingWrong': '暂时没能完成',
      'common.retry': '重试',
      'common.unknownTime': '时间未知',
      'error.NETWORK_ERROR': '无法连接工作台服务，请确认 DSH 正在运行，然后重试。',
      'error.TIMEOUT': '连接 GitHub 超时，请稍后重试。',
      'error.RATE_LIMITED': 'GitHub 请求配额暂时用尽，请稍后重试。',
      'error.rateReset': '配额将于 {time} 重置。',
      'error.INVALID_QUERY': 'GitHub 无法解析这个搜索条件，请检查关键词后重试。',
      'error.NOT_FOUND': '没有找到这个 GitHub 仓库，它可能是私有的、已改名或被删除。',
      'error.UPSTREAM_ERROR': 'GitHub 暂时不可用，请稍后重试。',
      'error.UNAUTHORIZED': 'GitHub 登录凭据无效，且匿名访问也未获允许。',
      'error.AUTH_REQUIRED': '需要连接 GitHub 账号才能查看自己的仓库。请在 DSH 中配置 GitHub 凭据后刷新。',
      'error.INVALID_REPO': '仓库名格式不正确，请使用 owner/repository。',
      'error.CLIENT_REQUIRED': '这个请求没有来自 GitHub 控制台界面。',
      'error.INVALID_RESPONSE': 'GitHub 返回了无法识别的内容，请稍后重试。',
      'error.INTERNAL': 'GitHub 控制台暂时无法完成这个请求，请稍后重试。',
      'error.UNKNOWN': '操作没有完成，请稍后重试。',
      'error.pageFailed': '这一页没有加载成功',
      'issues.title': 'Issues',
      'issues.subtitle': '正在讨论的问题与待办。',
      'pulls.title': 'Pull requests',
      'pulls.subtitle': '正在等待审阅，或已经合并的代码变更。',
      'issues.open': '开放中',
      'issues.closed': '已关闭',
      'issues.filterLabel': '按状态筛选',
      'issues.emptyTitle': '这里很安静',
      'issues.emptyHintOpen': '目前没有开放的 Issue。',
      'issues.emptyHintClosed': '目前没有已关闭的 Issue。',
      'pulls.emptyHintOpen': '目前没有开放的 Pull request。',
      'pulls.emptyHintClosed': '目前没有已关闭的 Pull request。',
      'issues.draft': '草稿',
      'issues.merged': '已合并',
      'issues.comments': '{count} 条评论',
      'issues.reviews': '{count} 条评审',
      'issues.openOnGithub': '在 GitHub 上查看这个讨论',
      'issues.loading': '正在读取讨论…',
      'issues.updated': '更新于 {time}',
      'issues.empty': '暂无讨论',
      'readme.toc': '文档章节',
    };

    const EN = {
      'entry.label': 'GitHub Console',
      'header.readonly': 'Read only',
      'actions.refresh': 'Refresh',
      'actions.search': 'Search',
      'actions.clear': 'Clear',
      'actions.retry': 'Try again',
      'actions.back': 'Back',
      'actions.viewAll': 'View all',
      'actions.openGithub': 'Open on GitHub',
      'status.loading': 'Checking access',
      'status.anonymous': 'Public browsing',
      'status.auth': 'Connected @{user}',
      'status.anonymousTitle': 'No saved GitHub login was found. Browsing uses the public API anonymously.',
      'status.authTitle': 'Using the GitHub login saved in DSH for read-only requests.',
      'status.rateTitle': 'GitHub API quota: {remaining} / {limit} remaining',
      'status.unavailable': 'Status unknown',
      'status.unavailableTitle': 'Could not confirm GitHub access. Try refreshing in a moment.',
      'search.placeholder': 'Search repositories, e.g. rust-lang/rust or topic:cli',
      'search.label': 'Search GitHub repositories',
      'discover.eyebrow': 'OPEN SOURCE · AT A GLANCE',
      'discover.titleA': 'Wander open source.',
      'discover.titleB': 'Find a spark.',
      'discover.subtitle': 'Explore real repositories on GitHub: projects many people rely on, and new ideas that have only just appeared. Read their stories, issues and conversations.',
      'discover.quickLabel': 'Try a direction',
      'chip.agents': 'AI agents',
      'chip.rust': 'Rust tools',
      'chip.frontend': 'Frontend',
      'chip.python': 'Python',
      'chip.tools': 'Developer tools',
      'discover.popularTitle': 'Popular right now',
      'discover.popularHint': 'Repositories gathering the most attention',
      'discover.popularAction': 'Explore by stars',
      'discover.risingTitle': 'Rising stars',
      'discover.risingHint': 'Created in the last six weeks and already being noticed',
      'discover.risingAction': 'Meet the newcomers',
      'discover.footnote': 'Data from the public GitHub API · read-only · no browsing history kept on this device',
      'discover.emptySection': 'Nothing to show here just yet. Check back soon.',
      'mine.eyebrow': 'MY REPOSITORIES · PRIVATE WORKSPACE',
      'mine.title': 'Your repositories,',
      'mine.titleAccent': 'at a glance.',
      'mine.subtitle': 'Recently pushed repositories, their visibility and the open issues waiting in each one — in a single calm view.',
      'mine.explore': 'Explore open source',
      'mine.statRepos': 'repositories',
      'mine.statIssues': 'open issues',
      'mine.statPrivate': 'private repositories',
      'mine.listTitle': 'Recently pushed',
      'mine.listHint': 'Sorted by last push · open issue status on every card',
      'mine.loading': 'Gathering your repositories…',
      'mine.emptyTitle': 'No repositories of your own yet',
      'mine.emptyHint': 'Create or import a repository on GitHub, then refresh to see it here.',
      'mine.limit': 'Showing up to the 100 most recently pushed repositories.',
      'mine.private': 'Private',
      'mine.public': 'Public',
      'mine.pushed': 'pushed {time}',
      'mine.issueNone': 'No open issues',
      'mine.issueOne': '1 open issue',
      'mine.issueMany': '{count} open issues',
      'mine.issueUnavailable': 'Issue status unavailable',
      'mine.issueUnavailableHint': 'The repository is still available. Refresh later to retry.',
      'mine.viewIssues': 'View issues',
      'mine.anonymousTitle': 'Connect GitHub to see your own repositories',
      'mine.anonymousMessage': 'No GitHub login is available yet. Add GitHub credentials in DSH and refresh; search and public discovery still work anonymously.',
      'mine.anonymousAction': 'Explore open source instead',
      'mine.authPendingTitle': 'Connecting to GitHub',
      'mine.authPendingMessage': 'Checking your sign-in and repository access…',
      'repo.noDescription': 'This repository has no description yet.',
      'repo.view': 'View',
      'repo.openGithub': 'Open on GitHub',
      'repo.externalTitle': 'Open GitHub in a new tab',
      'repo.back': 'Back',
      'repo.eyebrow': 'REPOSITORY · OPEN SOURCE',
      'repo.tabOverview': 'Overview',
      'repo.tabIssues': 'Issues',
      'repo.tabPulls': 'Pull requests',
      'repo.aboutTitle': 'Repository details',
      'repo.infoLicense': 'License',
      'repo.infoBranch': 'Default branch',
      'repo.infoUpdated': 'Last updated',
      'repo.infoPushed': 'Last push',
      'repo.infoCreated': 'Created',
      'repo.infoSize': 'Repository size',
      'repo.infoTopics': 'Topics',
      'repo.infoHomepage': 'Homepage',
      'repo.licenseNone': 'Not declared',
      'repo.archived': 'Archived',
      'repo.fork': 'Fork',
      'repo.private': 'Private',
      'repo.readmeTitle': 'README',
      'repo.readmeOpen': 'Read the full README on GitHub',
      'repo.readmeLoading': 'Unfolding the README…',
      'repo.readmeUnavailable': 'This repository does not have a README yet.',
      'repo.readmeUnavailableHint': 'Some projects keep their notes in a wiki or on a homepage instead.',
      'repo.readmeErrorTitle': 'The README could not be loaded',
      'repo.readmeTruncated': 'This document is long; only the first 16,000 characters are shown.',
      'repo.readmeImagesNote': 'Remote images are omitted in this preview.',
      'repo.homepage': 'Homepage',
      'repo.notAvailable': '—',
      'repo.loading': 'Opening repository…',
      'stats.stars': 'Stars',
      'stats.forks': 'Forks',
      'stats.watching': 'Watching',
      'stats.issues': 'Open issues',
      'search.eyebrow': 'SEARCH · REPOSITORIES',
      'search.resultsFor': 'Results for “{query}”',
      'search.sortLabel': 'Sort',
      'sort.best': 'Best match',
      'sort.stars': 'Most stars',
      'sort.forks': 'Most forks',
      'sort.updated': 'Recently updated',
      'search.count': 'About {count} repositories found',
      'search.emptyTitle': 'No repositories found',
      'search.emptyHint': 'Try a shorter phrase, or check your GitHub search qualifiers, such as language:python or topic:cli.',
      'search.backDiscover': 'Back to Discover',
      'search.loading': 'Looking for repositories…',
      'time.justNow': 'just now',
      'common.loading': 'Loading…',
      'common.prev': 'Previous',
      'common.next': 'Next',
      'common.somethingWrong': 'Something went wrong',
      'common.retry': 'Try again',
      'common.unknownTime': 'Time unavailable',
      'error.NETWORK_ERROR': 'Could not reach the workspace service. Check that DSH is running, then try again.',
      'error.TIMEOUT': 'The request to GitHub timed out. Please try again.',
      'error.RATE_LIMITED': 'The GitHub request quota is temporarily exhausted. Please try again later.',
      'error.rateReset': 'The quota resets at {time}.',
      'error.INVALID_QUERY': 'GitHub could not parse that search. Check the keywords and try again.',
      'error.NOT_FOUND': 'This GitHub repository was not found. It may be private, renamed or deleted.',
      'error.UPSTREAM_ERROR': 'GitHub is temporarily unavailable. Please try again shortly.',
      'error.UNAUTHORIZED': 'The GitHub login is not valid, and anonymous access was not allowed either.',
      'error.AUTH_REQUIRED': 'Connect your GitHub account to see your own repositories. Add GitHub credentials in DSH, then refresh.',
      'error.INVALID_REPO': 'That repository name is not valid. Use owner/repository.',
      'error.CLIENT_REQUIRED': 'That request did not come from the GitHub Console interface.',
      'error.INVALID_RESPONSE': 'GitHub returned something we could not understand. Please try again.',
      'error.INTERNAL': 'The GitHub Console could not complete that request. Please try again.',
      'error.UNKNOWN': 'That did not work. Please try again.',
      'error.pageFailed': 'This page could not be loaded',
      'issues.title': 'Issues',
      'issues.subtitle': 'Questions, bugs and work in progress.',
      'pulls.title': 'Pull requests',
      'pulls.subtitle': 'Proposed code changes awaiting review, or already merged.',
      'issues.open': 'Open',
      'issues.closed': 'Closed',
      'issues.filterLabel': 'Filter by state',
      'issues.emptyTitle': 'Quiet in here',
      'issues.emptyHintOpen': 'There are no open issues right now.',
      'issues.emptyHintClosed': 'There are no closed issues right now.',
      'pulls.emptyHintOpen': 'There are no open pull requests right now.',
      'pulls.emptyHintClosed': 'There are no closed pull requests right now.',
      'issues.draft': 'Draft',
      'issues.merged': 'Merged',
      'issues.comments': '{count} comments',
      'issues.reviews': '{count} reviews',
      'issues.openOnGithub': 'View this discussion on GitHub',
      'issues.loading': 'Reading the conversation…',
      'issues.updated': 'updated {time}',
      'issues.empty': 'No discussions yet',
      'readme.toc': 'In this document',
    };

    /* ------------------------------- icons ------------------------------ */

    const P = (d, extra) => ({ tag: 'path', attrs: Object.assign({ d }, extra || {}) });
    const C = (cx, cy, r, extra) => ({ tag: 'circle', attrs: Object.assign({ cx, cy, r }, extra || {}) });

    const ICONS = {
      search: [P('M10.8 4.2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2'), P('m15.7 15.7 4.5 4.5')],
      refresh: [P('M20 4v5h-5'), P('M4 20v-5h5'), P('M6.3 8.2A7.4 7.4 0 0 1 19.6 9'), P('M17.7 15.8A7.4 7.4 0 0 1 4.4 15')],
      external: [P('M14 4h6v6'), P('m20 4-9 9'), P('M18 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H10')],
      arrowRight: [P('M5 12h14'), P('m13 6 6 6-6 6')],
      chevronLeft: [P('m14.5 6-6 6 6 6')],
      chevronRight: [P('m9.5 6 6 6-6 6')],
      chevronDown: [P('m6 9.5 6 6 6-6')],
      close: [P('m6 6 12 12'), P('m18 6-12 12')],
      star: [P('m12 3.5 2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.88l-5.24 2.75 1-5.84-4.24-4.13 5.86-.85Z')],
      fork: [C(6, 5, 2.1), C(18, 5, 2.1), C(12, 19, 2.1), P('M6 7.1v1.4a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7.1'), P('M12 11.5v5.4')],
      issue: [C(12, 12, 8.8), C(12, 12, 1.3, { fill: 'currentColor', stroke: 'none' })],
      pull: [C(6, 5, 2), C(6, 19, 2), C(18, 19, 2), P('M6 7v10'), P('M18 17V9.5a3.5 3.5 0 0 0-3.5-3.5H10'), P('m13 3.5-3 2.5 3 2.5')],
      comment: [P('M20.5 11.5a8 8 0 0 1-8 8H5.2L3 21.3v-9.8a8 8 0 0 1 8-8h1.5a8 8 0 0 1 8 8Z')],
      book: [P('M4 5.3A2.3 2.3 0 0 1 6.3 3H20v16H6.3A2.3 2.3 0 0 0 4 21.3Z'), P('M4 5.3v16'), P('M8.5 7.5h7.5')],
      scale: [P('M12 3v18'), P('M5 7h14'), P('M5 7 2.5 13h5Z'), P('M19 7l-2.5 6h5Z'), P('M8.5 21h7')],
      branch: [C(6, 5, 2), C(6, 19, 2), C(18, 8, 2), P('M6 7v10'), P('M18 10v1a4 4 0 0 1-4 4H6')],
      clock: [C(12, 12, 8.8), P('M12 7v5.3l3.4 2')],
      inbox: [P('M4 13.5 6.3 5.6A1.8 1.8 0 0 1 8 4.2h8a1.8 1.8 0 0 1 1.7 1.4l2.3 7.9v4.8a1.7 1.7 0 0 1-1.7 1.7H5.7A1.7 1.7 0 0 1 4 18.3Z'), P('M4 13.5h4.8l1.2 2.3h4l1.2-2.3H20')],
      wifiOff: [P('m3 4 18 16'), P('M5.5 11.5a12 12 0 0 1 4-2.3'), P('M2.5 8.3A16 16 0 0 1 7 5.7'), P('M12.5 5.1a16 16 0 0 1 9 3.2'), P('M8.7 15.1a5.4 5.4 0 0 1 6.6 0'), P('M2.5 15.1a10 10 0 0 1 3.4-2.2'), P('M14.8 11.7a10 10 0 0 1 6.7 3.4'), C(12, 19, 1.1, { fill: 'currentColor', stroke: 'none' })],
      alert: [P('M12 4 2.8 19.5h18.4Z'), P('M12 9.5v5'), C(12, 17.2, 1, { fill: 'currentColor', stroke: 'none' })],
      trend: [P('M3 17l6-6 4 4 8-8'), P('M15 7h6v6')],
      globe: [C(12, 12, 8.8), P('M3.3 12h17.4'), P('M12 3.2c2.4 2.5 3.7 5.5 3.7 8.8S14.4 18.3 12 20.8C9.6 18.3 8.3 15.3 8.3 12S9.6 5.7 12 3.2Z')],
      code: [P('m8 8-4 4 4 4'), P('m16 8 4 4-4 4'), P('m13.8 4.5-3.6 15')],
      folder: [P('M3.5 8.2V6.8a1.8 1.8 0 0 1 1.8-1.8h4.1l2.1 2.4h7.2a1.8 1.8 0 0 1 1.8 1.8v8.8a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8Z')],
      lock: [P('M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5Z'), P('M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7')],
      check: [P('m4.8 12.5 4.4 4.4L19.2 6.8')],
    };

    function Icon(props) {
      const { name, size = 16, className = '' } = props;
      const shapes = ICONS[name] || [];
      return h(
        'svg',
        {
          className: `ghl-icon ${className}`.trim(),
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        shapes.map((shape, index) => h(shape.tag, Object.assign({ key: index }, shape.attrs))),
      );
    }

    function BrandMark({ size = 28 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M10.2 10.4 25.6 8.8M10.2 10.4l7.1 14.9M25.6 8.8l-8.3 16.5M17.3 25.3l8.3-16.5',
          stroke: '#5B72E8',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('circle', { cx: 9.6, cy: 10.2, r: 3.5, fill: '#5B72E8' }),
        h('circle', { cx: 26.1, cy: 8.2, r: 3.1, fill: '#F0A24A' }),
        h('circle', { cx: 17.5, cy: 25.9, r: 3.5, fill: '#5B72E8' }),
        h('circle', { cx: 17.5, cy: 25.9, r: 1.35, fill: '#FFFFFF' }),
      );
    }

    function SidebarGlyph({ size = 20 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M6.5 7.2 17.5 5.7M6.5 7.2l5.8 11M17.5 5.7 12.3 18.2', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('circle', { cx: 6.5, cy: 7.2, r: 2.3, fill: 'currentColor' }),
        h('circle', { cx: 17.5, cy: 5.7, r: 2.0, fill: 'currentColor' }),
        h('circle', { cx: 12.3, cy: 18.2, r: 2.4, fill: 'currentColor' }),
      );
    }

    function HeroConstellation() {
      return h(
        'svg',
        { viewBox: '0 0 330 230', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('circle', { cx: 173, cy: 112, r: 94, stroke: 'var(--ghl-accent)', strokeOpacity: 0.11 }),
        h('circle', { cx: 173, cy: 112, r: 63, stroke: 'var(--ghl-accent)', strokeOpacity: 0.12, strokeDasharray: '3 7' }),
        h('path', { d: 'M50 162C91 143 103 75 199 45', stroke: 'var(--ghl-accent)', strokeOpacity: 0.3, strokeWidth: 1.3 }),
        h('path', { d: 'M50 162c47-16 87 23 133 10 32-9 39-56 83-62', stroke: 'var(--ghl-accent)', strokeOpacity: 0.27, strokeWidth: 1.3 }),
        h('path', { d: 'M50 162c42-28 62-87 149-117', stroke: 'var(--ghl-accent)', strokeOpacity: 0.16, strokeWidth: 1.1, strokeDasharray: '2 6' }),
        h('path', { d: 'M119 127c33-12 71-54 98-58', stroke: 'var(--ghl-accent)', strokeOpacity: 0.15, strokeWidth: 1 }),
        h('circle', { cx: 50, cy: 162, r: 27, fill: 'var(--ghl-accent-soft)', stroke: 'var(--ghl-accent)', strokeOpacity: 0.3 }),
        h('circle', { cx: 118, cy: 127, r: 15, fill: 'var(--ghl-layer1)', stroke: 'var(--ghl-accent)', strokeOpacity: 0.28 }),
        h('circle', { cx: 199, cy: 45, r: 20, fill: 'var(--ghl-layer1)', stroke: 'var(--ghl-accent)', strokeOpacity: 0.26 }),
        h('circle', { cx: 272, cy: 108, r: 11, fill: 'var(--ghl-accent)', fillOpacity: 0.78 }),
        h('circle', { cx: 272, cy: 108, r: 19, stroke: 'var(--ghl-accent)', strokeOpacity: 0.16 }),
        h('circle', { cx: 183, cy: 172, r: 6, fill: 'var(--ghl-layer1)', stroke: 'var(--ghl-accent)', strokeOpacity: 0.35 }),
        h('circle', { cx: 292, cy: 47, r: 3.5, fill: 'var(--ghl-accent)', fillOpacity: 0.4 }),
        h('circle', { cx: 231, cy: 193, r: 2.5, fill: 'var(--ghl-accent)', fillOpacity: 0.35 }),
        h('circle', { cx: 88, cy: 44, r: 2.5, fill: 'var(--ghl-accent)', fillOpacity: 0.3 }),
        h('text', { x: 50, y: 166, textAnchor: 'middle', fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', fontSize: 9.5, fontWeight: 700, fill: 'var(--ghl-accent)' }, 'git'),
        h('text', { x: 199, y: 49, textAnchor: 'middle', fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', fontSize: 9.5, fontWeight: 700, fill: 'var(--ghl-accent)' }, 'pr'),
        h('path', { d: 'M113 123h10M118 118v10', stroke: 'var(--ghl-accent)', strokeOpacity: 0.62, strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M177 168.8h12M183 163v11.6', stroke: 'var(--ghl-accent)', strokeOpacity: 0.62, strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M264.2 111.5 272 104l7.8 7.5M264.2 104.5 272 112l7.8-7.5', stroke: 'var(--ghl-layer1)', strokeOpacity: 0.8, strokeWidth: 1.2, strokeLinecap: 'round' }),
      );
    }

    /* ------------------------------ helpers ----------------------------- */

    function localeTagOf(active) {
      const value = String(active || 'en');
      if (/^zh/i.test(value)) return 'zh-CN';
      if (/^en/i.test(value)) return 'en';
      return value || 'en';
    }

    function safeHref(value) {
      try {
        const url = new URL(String(value || ''));
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
      } catch {
        return '';
      }
    }

    const LANGUAGE_COLORS = {
      JavaScript: '#d6a636', TypeScript: '#4b7bd6', Python: '#4f88d8', Rust: '#d7824d',
      Go: '#46aec3', Java: '#d1794e', 'C++': '#b06ac5', C: '#7d8ca3', 'C#': '#5a9d73',
      Shell: '#76a65c', HTML: '#e06c4e', CSS: '#7c6fd4', Vue: '#5ca47f', Ruby: '#d65b5b',
      Swift: '#e28b4b', Kotlin: '#a078d4', PHP: '#6678b8', Lua: '#4f7cb4', Zig: '#d69a4b',
      Dockerfile: '#4f90d8', SCSS: '#cf6f9c', Dart: '#4ab1c7', Elixir: '#9a78c7', Haskell: '#8874c9',
    };

    function LanguageDot({ language }) {
      return h('i', {
        className: 'ghl-lang-dot',
        'aria-hidden': 'true',
        style: { backgroundColor: LANGUAGE_COLORS[language] || 'var(--ghl-accent)' },
      });
    }

    function compactNumber(value, locale) {
      const number = Number(value);
      if (!Number.isFinite(number)) return '0';
      if (Math.abs(number) < 1000) return new Intl.NumberFormat(locale).format(number);
      return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(number);
    }

    function fullNumber(value, locale) {
      const number = Number(value);
      return new Intl.NumberFormat(locale).format(Number.isFinite(number) ? number : 0);
    }

    function fullDate(iso, locale) {
      const date = Date.parse(iso || '');
      if (!Number.isFinite(date)) return '';
      try {
        return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
      } catch {
        return '';
      }
    }

    function relativeTime(iso, t, locale) {
      const time = Date.parse(iso || '');
      if (!Number.isFinite(time)) return t('common.unknownTime');
      const elapsed = time - Date.now();
      const abs = Math.abs(elapsed);
      if (abs < 60 * 1000) return t('time.justNow');
      const units = [['year', 31536000000], ['month', 2592000000], ['day', 86400000], ['hour', 3600000], ['minute', 60000]];
      let unit = 'minute';
      let amount = 60000;
      for (const entry of units) {
        if (abs >= entry[1]) {
          unit = entry[0];
          amount = entry[1];
          break;
        }
      }
      try {
        return new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'narrow' }).format(Math.round(elapsed / amount), unit);
      } catch {
        return fullDate(iso, locale) || t('common.unknownTime');
      }
    }

    function formatSize(sizeKB) {
      const value = Number(sizeKB) || 0;
      if (value < 1024) return `${value} KB`;
      return `${new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(value / 1024)} MB`;
    }

    function monogramText(owner, name) {
      return String(owner || name || '?').trim().charAt(0).toUpperCase() || '?';
    }

    function Monogram({ owner, name, large = false }) {
      return h('span', { className: `ghl-mono${large ? ' ghl-mono--lg' : ''}`, 'aria-hidden': 'true' }, monogramText(owner, name));
    }

    function External({ href, children, className = '', title = '' }) {
      const safe = safeHref(href);
      if (!safe) return null;
      return h('a', {
        className,
        href: safe,
        target: '_blank',
        rel: 'noopener noreferrer',
        title: title || undefined,
      }, children);
    }

    /* ------------------------- read-only HTTP bridge -------------------- */

    class ApiError extends Error {
      constructor(code, message, status, detail) {
        super(message);
        this.name = 'ApiError';
        this.code = code || 'UNKNOWN';
        this.status = status || 0;
        this.detail = detail || {};
        this.resetAt = detail && detail.resetAt;
      }
    }

    async function apiRequest(endpoint, params, signal) {
      const query = new URLSearchParams();
      Object.keys(params || {}).forEach((key) => {
        const value = params[key];
        if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
      });
      const url = `${API_ROOT}/${endpoint}${query.toString() ? `?${query.toString()}` : ''}`;
      let response;
      try {
        response = await fetch(url, {
          method: 'GET',
          headers: { [CLIENT_HEADER]: '1', accept: 'application/json' },
          credentials: 'same-origin',
          signal,
        });
      } catch (error) {
        if (error && error.name === 'AbortError') throw error;
        throw new ApiError('NETWORK_ERROR', 'Could not reach the workspace service.', 0);
      }
      let payload = null;
      try {
        payload = await response.json();
      } catch (error) {
        if (error && error.name === 'AbortError') throw error;
        throw new ApiError('INVALID_RESPONSE', 'GitHub returned an unreadable response.', response.status);
      }
      if (!payload || payload.ok !== true) {
        const detail = payload && payload.error ? payload.error : {};
        throw new ApiError(detail.code || 'UNKNOWN', detail.message || 'Request failed', response.status, detail);
      }
      return payload;
    }

    const api = {
      status(signal) { return apiRequest('status', {}, signal); },
      mine(signal, fresh) { return apiRequest('mine', { fresh: fresh ? '1' : '' }, signal); },
      discover(signal, fresh) { return apiRequest('discover', { fresh: fresh ? '1' : '' }, signal); },
      search(options, signal) {
        return apiRequest('search', { q: options.query, sort: options.sort === 'best' ? '' : options.sort, page: options.page, fresh: options.fresh ? '1' : '' }, signal);
      },
      repo(repo, signal, fresh) { return apiRequest('repo', { repo, fresh: fresh ? '1' : '' }, signal); },
      readme(repo, signal, fresh) { return apiRequest('readme', { repo, fresh: fresh ? '1' : '' }, signal); },
      issues(options, signal) {
        return apiRequest('issues', { repo: options.repo, kind: options.kind, state: options.state, page: options.page, fresh: options.fresh ? '1' : '' }, signal);
      },
    };

    function useResource(loader, identity, deps, enabled = true) {
      const [nonce, setNonce] = useState(0);
      const [state, setState] = useState({ identity: null, loading: enabled, data: null, error: null });
      useEffect(() => {
        if (!enabled) return undefined;
        const controller = new AbortController();
        let alive = true;
        setState((previous) => ({
          identity,
          loading: true,
          data: previous.identity === identity ? previous.data : null,
          error: null,
        }));
        Promise.resolve()
          .then(() => loader(controller.signal))
          .then((data) => {
            if (alive) setState({ identity, loading: false, data, error: null });
          })
          .catch((error) => {
            if (!alive || (error && error.name === 'AbortError')) return;
            setState({ identity, loading: false, data: null, error });
          });
        return () => {
          alive = false;
          controller.abort();
        };
      }, [identity, nonce, enabled].concat(deps));
      const reload = useCallback(() => setNonce((value) => value + 1), []);
      if (!enabled) return { loading: false, data: null, error: null, reload };
      if (state.identity !== identity) return { loading: true, data: null, error: null, reload };
      return Object.assign({}, state, { reload });
    }

    function describeError(error, t, locale) {
      const code = error && error.code ? error.code : 'UNKNOWN';
      const key = `error.${code}`;
      let message = t(key);
      if (!message || message === key) message = (error && error.message) || t('error.UNKNOWN');
      if (code === 'RATE_LIMITED' && error && error.resetAt) {
        const reset = new Date(error.resetAt);
        if (Number.isFinite(reset.getTime())) {
          let clock = '';
          try {
            clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(reset);
          } catch {
            clock = reset.toLocaleTimeString();
          }
          message = `${message} ${t('error.rateReset', { time: clock })}`;
        }
      }
      return message;
    }

    /* ------------------------- safe MiniMarkdown ------------------------ */

    const ENTITIES = {
      amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', reg: '®', trade: '™',
      hellip: '…', mdash: '—', ndash: '–', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
      middot: '·', times: '×', check: '✓', rarr: '→', larr: '←', uarr: '↑', darr: '↓',
    };

    function decodeEntities(value) {
      return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
        if (entity[0] === '#') {
          const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
          if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
            try { return String.fromCodePoint(code); } catch { return match; }
          }
          return match;
        }
        return Object.prototype.hasOwnProperty.call(ENTITIES, entity) ? ENTITIES[entity] : match;
      });
    }

    function cleanInlineSource(value) {
      return decodeEntities(
        String(value || '')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
          .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
          .replace(/<(https?:\/\/[^>\s]+)>/g, '$1')
          .replace(/<\/?(?:br|hr)\b[^>]*>/gi, ' ')
          .replace(/<\/?(?:picture|img|source|video|audio)\b[^>]*>/gi, ' ')
          .replace(/<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^<>]*)?\/?>/g, ''),
      );
    }

    function safeMarkdownUrl(raw) {
      let value = String(raw || '').trim();
      if (value.startsWith('<') && value.endsWith('>')) value = value.slice(1, -1);
      return safeHref(value);
    }

    const INLINE_PATTERN = /(`+)([^`\n]+?)\1|!\[[^\]]*\]\([^)]*\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(\*\*)([^\n]+?)\5|(~~)([^\n]+?)\7|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

    function renderInline(source, keyPrefix) {
      const input = String(source || '').replace(/\*\*\s*\*\*/g, '').replace(/``/g, '');
      const nodes = [];
      let last = 0;
      let match;
      let serial = 0;
      const pushText = (value) => {
        if (!value) return;
        const decoded = decodeEntities(value);
        if (decoded) nodes.push(decoded);
      };
      // Use a matcher local to this call. The recursive label/emphasis calls below
      // share INLINE_PATTERN's source, so reusing the global regex object here would
      // reset its lastIndex and make the outer loop match the same token forever.
      const pattern = new RegExp(INLINE_PATTERN.source, 'g');
      while ((match = pattern.exec(input)) !== null) {
        if (match.index > last) {
          const before = input.slice(last, match.index);
          const plain = before.replace(/(\*\*|~~|`)/g, '');
          pushText(plain);
        }
        serial += 1;
        const key = `${keyPrefix}-${serial}`;
        if (match[1] && match[2] !== undefined) {
          nodes.push(h('code', { key, className: 'ghl-md-code-inline' }, decodeEntities(match[2].replace(/\s+/g, ' '))));
        } else if (match[3] && match[4]) {
          const href = safeMarkdownUrl(match[4]);
          const label = renderInline(match[3], key);
          nodes.push(href
            ? h('a', { key, className: 'ghl-md-link', href, target: '_blank', rel: 'noopener noreferrer' }, label, h('span', { className: 'ghl-md-link-mark', 'aria-hidden': 'true' }, '↗'))
            : h('span', { key }, label));
        } else if (match[5] && match[6]) {
          nodes.push(h('strong', { key, className: 'ghl-md-strong' }, renderInline(match[6], key)));
        } else if (match[7] && match[8]) {
          nodes.push(h('del', { key, className: 'ghl-md-del' }, renderInline(match[8], key)));
        } else if (match[9]) {
          const href = safeMarkdownUrl(match[9]);
          if (href) nodes.push(h('a', { key, className: 'ghl-md-link', href, target: '_blank', rel: 'noopener noreferrer' }, match[9]));
          else nodes.push(match[9]);
        }
        last = pattern.lastIndex;
      }
      if (last < input.length) pushText(input.slice(last).replace(/(\*\*|~~|`)/g, ''));
      return nodes;
    }

    function splitTableRow(line) {
      return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    }

    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line || '');
    }

    function parseMarkdownBlocks(lines, keyPrefix) {
      const out = [];
      let i = 0;
      let serial = 0;
      const nextKey = (tag) => `${keyPrefix}-${tag}-${serial++}`;
      while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        if (!trimmed) { i += 1; continue; }

        const fence = /^\s*(`{3,}|~{3,})\s*([\w.+#-]*)\s*$/.exec(line);
        if (fence) {
          const marker = fence[1][0];
          const length = fence[1].length;
          const language = fence[2] || '';
          const codeLines = [];
          i += 1;
          while (i < lines.length) {
            const close = new RegExp(`^\\s*${marker === '`' ? '`' : '~'}{${length},}\\s*$`);
            if (close.test(lines[i])) { i += 1; break; }
            codeLines.push(lines[i]);
            i += 1;
          }
          out.push(h('pre', { key: nextKey('pre'), className: 'ghl-md-pre', 'data-lang': language || undefined, tabIndex: 0 }, h('code', null, codeLines.join('\n'))));
          continue;
        }

        const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
        if (heading) {
          const level = Math.min(heading[1].length, 4);
          const tag = `h${level}`;
          const slug = decodeEntities(heading[2].replace(/\s+/g, '-')).slice(0, 80);
          out.push(h(tag, { key: nextKey(tag), className: `ghl-md-heading ghl-md-h${level}`, 'data-slug': slug }, renderInline(cleanInlineSource(heading[2]), nextKey('hi'))));
          i += 1;
          continue;
        }

        if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
          out.push(h('hr', { key: nextKey('hr'), className: 'ghl-md-hr' }));
          i += 1;
          continue;
        }

        if (/^\s{0,3}>\s?/.test(line)) {
          const quoted = [];
          while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i])) {
            quoted.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
            i += 1;
          }
          out.push(h('blockquote', { key: nextKey('quote'), className: 'ghl-md-quote' }, parseMarkdownBlocks(quoted, nextKey('quote-in'))));
          continue;
        }

        if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
          const headers = splitTableRow(line);
          const rows = [];
          i += 2;
          while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
            rows.push(splitTableRow(lines[i]));
            i += 1;
          }
          out.push(
            h('div', { key: nextKey('table-wrap'), className: 'ghl-md-table-wrap', tabIndex: 0 },
              h('table', { className: 'ghl-md-table' },
                h('thead', null, h('tr', null, headers.map((cell, index) => h('th', { key: index }, renderInline(cleanInlineSource(cell), nextKey('th')))))),
                rows.length
                  ? h('tbody', null, rows.slice(0, 80).map((row, rowIndex) => h('tr', { key: rowIndex }, headers.map((_, cellIndex) => h('td', { key: cellIndex }, renderInline(cleanInlineSource(row[cellIndex] || ''), nextKey('td')))))))
                  : null,
              ),
            ),
          );
          continue;
        }

        const unordered = /^\s{0,3}[-*+]\s+(.+)$/.exec(line);
        const ordered = /^\s{0,3}\d+[.)]\s+(.+)$/.exec(line);
        if (unordered || ordered) {
          const isOrdered = Boolean(ordered);
          const items = [];
          while (i < lines.length) {
            const item = isOrdered ? /^\s{0,3}\d+[.)]\s+(.+)$/.exec(lines[i]) : /^\s{0,3}[-*+]\s+(.+)$/.exec(lines[i]);
            if (item) {
              items.push(item[1]);
              i += 1;
            } else if (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && items.length) {
              items[items.length - 1] += ` ${lines[i].trim()}`;
              i += 1;
            } else {
              break;
            }
          }
          const tag = isOrdered ? 'ol' : 'ul';
          out.push(h(tag, { key: nextKey(tag), className: isOrdered ? 'ghl-md-ol' : 'ghl-md-ul' },
            items.map((item, index) => h('li', { key: index }, renderInline(cleanInlineSource(item), nextKey('li')))),
          ));
          continue;
        }

        if (/^\s*\|?\s*:?-{3,}:?\s*\|/.test(line)) {
          // A stray table separator with no header: do not render as prose.
          i += 1;
          continue;
        }

        const paragraph = [trimmed];
        i += 1;
        while (i < lines.length) {
          const candidate = lines[i];
          if (!candidate.trim()) break;
          if (/^\s*(`{3,}|~{3,})/.test(candidate) || /^(#{1,6})\s+/.test(candidate) || /^\s{0,3}>\s?/.test(candidate) || /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(candidate) || /^\s{0,3}[-*+]\s+/.test(candidate) || /^\s{0,3}\d+[.)]\s+/.test(candidate)) break;
          if (candidate.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) break;
          paragraph.push(candidate.trim());
          i += 1;
        }
        const inline = renderInline(cleanInlineSource(paragraph.join(' ')), nextKey('pi'));
        if (inline.length) out.push(h('p', { key: nextKey('p'), className: 'ghl-md-p' }, inline));
      }
      return out;
    }

    function MiniMarkdown({ source }) {
      const nodes = parseMarkdownBlocks(String(source || '').replace(/\r\n/g, '\n').split('\n'), 'md');
      return h('div', { className: 'ghl-md' }, nodes.length ? nodes : h('p', { className: 'ghl-md-p' }, ''));
    }

    /* ----------------------------- shared UI ---------------------------- */

    function SkeletonGrid({ count = 6, label }) {
      return h('div', { className: 'ghl-grid ghl-grid--skeleton', role: 'status', 'aria-live': 'polite' },
        h('span', { className: 'ghl-sr' }, label),
        Array.from({ length: count }).map((_, index) => h('div', { key: index, className: 'ghl-skel-card', 'aria-hidden': 'true' },
          h('div', { className: 'ghl-skel-row' },
            h('span', { className: 'ghl-skel ghl-skel--avatar' }),
            h('span', { className: 'ghl-skel-stack' }, h('i', { className: 'ghl-skel ghl-skel--short' }), h('i', { className: 'ghl-skel ghl-skel--medium' })),
          ),
          h('i', { className: 'ghl-skel ghl-skel--line' }),
          h('i', { className: 'ghl-skel ghl-skel--line ghl-skel--wide' }),
          h('i', { className: 'ghl-skel ghl-skel--pill' }),
          h('span', { className: 'ghl-skel-foot' }, h('i', { className: 'ghl-skel ghl-skel--tiny' }), h('i', { className: 'ghl-skel ghl-skel--tiny2' })),
        )),
      );
    }

    function StatePanel({ icon = 'alert', tone = 'neutral', title, message, actionLabel, onAction, compact = false, children }) {
      return h('div', { className: `ghl-state ghl-state--${tone}${compact ? ' ghl-state--compact' : ''}`, role: tone === 'error' ? 'alert' : undefined },
        h('div', { className: 'ghl-state-icon' }, h(Icon, { name: icon, size: compact ? 20 : 24 })),
        h('h3', null, title),
        message ? h('p', null, message) : null,
        children || null,
        onAction ? h('button', { type: 'button', className: 'ghl-btn ghl-btn--accent', onClick: onAction }, h(Icon, { name: 'refresh', size: 14 }), actionLabel) : null,
      );
    }

    function RepoCard({ repo, t, locale, onOpen }) {
      const topics = Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : [];
      const extraTopics = Array.isArray(repo.topics) ? Math.max(0, repo.topics.length - 3) : 0;
      const repoHref = safeHref(repo.htmlUrl) || `https://github.com/${repo.fullName}`;
      return h('article', { className: 'ghl-repo-card' },
        h('div', { className: 'ghl-card-head' },
          h(Monogram, { owner: repo.owner, name: repo.name }),
          h('div', { className: 'ghl-card-identity' },
            h('span', { className: 'ghl-card-owner' }, repo.owner || '\u00a0'),
            h('button', { type: 'button', className: 'ghl-card-title', onClick: () => onOpen(repo.fullName), title: repo.fullName }, repo.name),
          ),
          h(External, { href: repoHref, className: 'ghl-card-ext', title: t('repo.externalTitle') }, h(Icon, { name: 'external', size: 14 })),
        ),
        h('p', { className: 'ghl-card-desc' }, repo.description || t('repo.noDescription')),
        h('div', { className: 'ghl-tag-row', 'aria-label': t('repo.infoTopics') },
          topics.map((topic) => h('span', { key: topic, className: 'ghl-tag' }, topic)),
          extraTopics > 0 ? h('span', { className: 'ghl-tag ghl-tag--more' }, `+${extraTopics}`) : null,
        ),
        h('footer', { className: 'ghl-card-foot' },
          h('div', { className: 'ghl-card-meta' },
            repo.language ? h('span', { className: 'ghl-meta-item' }, h(LanguageDot, { language: repo.language }), repo.language) : null,
            h('span', { className: 'ghl-meta-item', title: t('stats.stars') }, h(Icon, { name: 'star', size: 13 }), compactNumber(repo.stars, locale)),
            h('span', { className: 'ghl-meta-item', title: t('stats.forks') }, h(Icon, { name: 'fork', size: 13 }), compactNumber(repo.forks, locale)),
          ),
          h('button', { type: 'button', className: 'ghl-text-btn', onClick: () => onOpen(repo.fullName), 'aria-label': `${t('repo.view')} ${repo.fullName}` }, t('repo.view'), h(Icon, { name: 'arrowRight', size: 13 })),
        ),
      );
    }

    function SectionHead({ icon, title, hint, actionLabel, onAction }) {
      return h('div', { className: 'ghl-section-head' },
        h('div', { className: 'ghl-section-title-wrap' },
          h('span', { className: 'ghl-section-icon' }, h(Icon, { name: icon, size: 17 })),
          h('div', null,
            h('h2', { className: 'ghl-section-title' }, title),
            h('p', { className: 'ghl-section-hint' }, hint),
          ),
        ),
        actionLabel ? h('button', { type: 'button', className: 'ghl-link-btn', onClick: onAction }, actionLabel, h(Icon, { name: 'arrowRight', size: 13 })) : null,
      );
    }

    /* ----------------------------- discover ----------------------------- */

    const QUICK_CHIPS = [
      ['chip.agents', 'topic:ai-agents stars:>2000'],
      ['chip.rust', 'language:rust stars:>5000'],
      ['chip.frontend', 'language:typescript stars:>10000'],
      ['chip.python', 'language:python stars:>10000'],
      ['chip.tools', 'topic:developer-tools stars:>5000'],
    ];
    const POPULAR_QUERY = 'stars:>25000 archived:false';

    function DiscoverView({ resource, t, locale, onOpen, onSearch }) {
      const data = resource.data;
      const loading = resource.loading && !data;
      const since = new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10);
      const risingQuery = `created:>${since} stars:>30 archived:false fork:false`;
      const renderSection = (kind, icon, items) => {
        const title = t(kind === 'popular' ? 'discover.popularTitle' : 'discover.risingTitle');
        const hint = t(kind === 'popular' ? 'discover.popularHint' : 'discover.risingHint');
        const action = t(kind === 'popular' ? 'discover.popularAction' : 'discover.risingAction');
        return h('section', { key: kind, className: 'ghl-discover-section', 'aria-label': title },
          h(SectionHead, { icon, title, hint, actionLabel: action, onAction: () => onSearch(kind === 'popular' ? POPULAR_QUERY : risingQuery) }),
          items.length
            ? h('div', { className: 'ghl-grid' }, items.map((repo) => h(RepoCard, { key: repo.fullName, repo, t, locale, onOpen })))
            : h(StatePanel, { icon: 'inbox', title, message: t('discover.emptySection') }),
        );
      };
      return h('div', { className: 'ghl-page ghl-page--discover' },
        h('section', { className: 'ghl-hero' },
          h('div', { className: 'ghl-hero-copy' },
            h('p', { className: 'ghl-eyebrow' }, t('discover.eyebrow')),
            h('h1', null, h('span', null, t('discover.titleA')), h('br'), h('em', null, t('discover.titleB'))),
            h('p', { className: 'ghl-lede' }, t('discover.subtitle')),
            h('div', { className: 'ghl-chip-label' }, t('discover.quickLabel')),
            h('div', { className: 'ghl-chips' },
              QUICK_CHIPS.map(([key, query]) => h('button', { key, type: 'button', className: 'ghl-chip', onClick: () => onSearch(query) }, t(key))),
            ),
          ),
          h('div', { className: 'ghl-hero-art' }, h(HeroConstellation)),
        ),
        loading ? h(SkeletonGrid, { label: t('common.loading') }) : null,
        !loading && resource.error ? h(StatePanel, {
          tone: 'error', icon: 'wifiOff', title: t('error.pageFailed'), message: describeError(resource.error, t, locale),
          actionLabel: t('common.retry'), onAction: resource.reload,
        }) : null,
        !loading && data ? [
          renderSection('popular', 'star', data.popular.items || []),
          renderSection('rising', 'trend', data.rising.items || []),
        ] : null,
        h('div', { className: 'ghl-footnote' }, h(Icon, { name: 'globe', size: 13 }), h('span', null, t('discover.footnote'))),
      );
    }

    /* ------------------------------- mine ------------------------------- */

    function mineIssueLabel(summary, t, locale) {
      if (summary && summary.state === 'unavailable') return t('mine.issueUnavailable');
      const count = summary && summary.state === 'ok' ? Math.max(0, Number(summary.count) || 0) : 0;
      if (count === 0) return t('mine.issueNone');
      if (count === 1) return t('mine.issueOne');
      return t('mine.issueMany', { count: fullNumber(count, locale) });
    }

    function MineRepoCard({ repo, t, locale, onOpen, onOpenIssues }) {
      const issues = repo.issues || { state: 'ok', count: 0, items: [] };
      const count = issues.state === 'ok' ? Math.max(0, Number(issues.count) || 0) : null;
      const tone = issues.state === 'unavailable' ? 'unavailable' : count > 0 ? 'attention' : 'clear';
      const repoHref = safeHref(repo.htmlUrl) || `https://github.com/${repo.fullName}`;
      const pushed = repo.pushedAt ? relativeTime(repo.pushedAt, t, locale) : null;
      const items = Array.isArray(issues.items) ? issues.items.slice(0, 2) : [];
      return h('article', { className: `ghl-repo-card ghl-mine-card is-${tone}`, 'data-issue-state': tone },
        h('div', { className: 'ghl-card-head' },
          h(Monogram, { owner: repo.owner, name: repo.name }),
          h('div', { className: 'ghl-card-identity' },
            h('span', { className: 'ghl-card-owner' }, repo.owner || '\u00a0'),
            h('button', { type: 'button', className: 'ghl-card-title', onClick: () => onOpen(repo.fullName), title: repo.fullName }, repo.name),
          ),
          h(External, { href: repoHref, className: 'ghl-card-ext', title: t('repo.externalTitle') }, h(Icon, { name: 'external', size: 14 })),
        ),
        h('p', { className: 'ghl-card-desc' }, repo.description || t('repo.noDescription')),
        h('div', { className: 'ghl-mine-meta' },
          h('span', { className: `ghl-visibility ${repo.isPrivate ? 'is-private' : 'is-public'}` },
            h(Icon, { name: repo.isPrivate ? 'lock' : 'book', size: 11 }),
            t(repo.isPrivate ? 'mine.private' : 'mine.public'),
          ),
          pushed ? h('span', { className: 'ghl-mine-pushed', title: fullDate(repo.pushedAt, locale) },
            h(Icon, { name: 'clock', size: 12 }), t('mine.pushed', { time: pushed }),
          ) : null,
        ),
        h('div', { className: `ghl-issue-summary is-${tone}`, role: 'group', 'aria-label': mineIssueLabel(issues, t, locale) },
          h('span', { className: 'ghl-issue-summary-icon' },
            h(Icon, { name: tone === 'attention' ? 'issue' : tone === 'unavailable' ? 'alert' : 'check', size: 15 }),
          ),
          h('div', { className: 'ghl-issue-summary-body' },
            h('div', { className: 'ghl-issue-summary-head' },
              h('strong', null, mineIssueLabel(issues, t, locale)),
              count > 0 ? h('button', { type: 'button', className: 'ghl-issue-link', onClick: () => onOpenIssues(repo.fullName) },
                t('mine.viewIssues'), h(Icon, { name: 'arrowRight', size: 11 }),
              ) : null,
            ),
            tone === 'unavailable'
              ? h('span', { className: 'ghl-issue-hint' }, t('mine.issueUnavailableHint'))
              : items.length ? h('ul', { className: 'ghl-mine-issue-titles' },
                items.map((issue) => {
                  const label = `#${issue.number} ${issue.title}`;
                  const href = safeHref(issue.htmlUrl);
                  return h('li', { key: issue.number || issue.htmlUrl || label },
                    href ? h('a', { href, target: '_blank', rel: 'noopener noreferrer', title: label }, label) : h('span', { title: label }, label),
                  );
                }),
              ) : count > 0 ? h('span', { className: 'ghl-issue-hint' }, t('mine.viewIssues')) : null,
          ),
        ),
        h('footer', { className: 'ghl-card-foot' },
          h('div', { className: 'ghl-card-meta' },
            repo.language ? h('span', { className: 'ghl-meta-item' }, h(LanguageDot, { language: repo.language }), repo.language) : null,
            h('span', { className: 'ghl-meta-item', title: t('stats.stars') }, h(Icon, { name: 'star', size: 13 }), compactNumber(repo.stars, locale)),
            h('span', { className: 'ghl-meta-item', title: t('stats.forks') }, h(Icon, { name: 'fork', size: 13 }), compactNumber(repo.forks, locale)),
          ),
          h('button', { type: 'button', className: 'ghl-text-btn', onClick: () => onOpen(repo.fullName), 'aria-label': `${t('repo.view')} ${repo.fullName}` },
            t('repo.view'), h(Icon, { name: 'arrowRight', size: 13 }),
          ),
        ),
      );
    }

    function MineHero({ owner, items, limitReached, t, locale, onDiscover }) {
      const known = Array.isArray(items);
      const list = known ? items : [];
      const issueTotal = list.reduce((sum, repo) => sum + (repo.issues && repo.issues.state === 'ok' ? Math.max(0, Number(repo.issues.count) || 0) : 0), 0);
      const unavailable = list.filter((repo) => repo.issues && repo.issues.state === 'unavailable').length;
      const privateCount = list.filter((repo) => repo.isPrivate).length;
      const repoValue = known ? `${fullNumber(list.length, locale)}${limitReached ? '+' : ''}` : '—';
      const issueValue = known ? `${fullNumber(issueTotal, locale)}${unavailable ? '+' : ''}` : '—';
      return h('section', { className: 'ghl-mine-hero' },
        h('div', { className: 'ghl-mine-hero-copy' },
          h('p', { className: 'ghl-eyebrow' }, t('mine.eyebrow'), owner ? ` · @${owner}` : ''),
          h('h1', null, t('mine.title'), h('em', null, t('mine.titleAccent'))),
          h('p', { className: 'ghl-lede' }, t('mine.subtitle')),
          h('button', { type: 'button', className: 'ghl-link-btn ghl-mine-explore', onClick: onDiscover },
            t('mine.explore'), h(Icon, { name: 'arrowRight', size: 13 }),
          ),
        ),
        h('div', { className: 'ghl-mine-stats', role: 'group', 'aria-label': t('mine.eyebrow') },
          h('div', { className: 'ghl-mine-stat' },
            h('strong', null, repoValue),
            h('span', null, t('mine.statRepos')),
          ),
          h('div', { className: `ghl-mine-stat${issueTotal > 0 ? ' is-warm' : ''}` },
            h('strong', null, issueValue),
            h('span', null, t('mine.statIssues')),
          ),
          h('div', { className: 'ghl-mine-stat' },
            h('strong', null, known ? fullNumber(privateCount, locale) : '—'),
            h('span', null, t('mine.statPrivate')),
          ),
        ),
      );
    }

    function MineView({ resource, statusRes, t, locale, onOpen, onOpenIssues, onDiscover }) {
      const status = statusRes || {};
      const access = status.data || null;
      const checking = !access && Boolean(status.loading);
      if (!access && !checking && status.error) {
        return h('div', { className: 'ghl-page ghl-page--mine' },
          h(StatePanel, {
            tone: 'error', icon: 'wifiOff', title: t('error.pageFailed'), message: describeError(status.error, t, locale),
            actionLabel: t('common.retry'), onAction: status.reload,
          }),
        );
      }
      if (checking) {
        return h('div', { className: 'ghl-page ghl-page--mine' },
          h(MineHero, { owner: '', items: null, limitReached: false, t, locale, onDiscover }),
          h(SkeletonGrid, { count: 3, label: t('mine.loading') }),
        );
      }
      if (!access || access.mode !== 'authenticated') {
        return h('div', { className: 'ghl-page ghl-page--mine' },
          h(MineHero, { owner: '', items: null, limitReached: false, t, locale, onDiscover }),
          h(StatePanel, {
            icon: 'lock', title: t('mine.anonymousTitle'), message: t('mine.anonymousMessage'),
            actionLabel: t('mine.anonymousAction'), onAction: onDiscover,
          }),
        );
      }
      const data = resource.data;
      const items = data && Array.isArray(data.items) ? data.items : [];
      const loading = resource.loading && !data;
      const owner = data && data.owner ? data.owner : access.viewer && access.viewer.login ? access.viewer.login : '';
      return h('div', { className: 'ghl-page ghl-page--mine' },
        h(MineHero, { owner, items: data ? items : null, limitReached: Boolean(data && data.limitReached), t, locale, onDiscover }),
        loading ? h(SkeletonGrid, { count: 3, label: t('mine.loading') }) : null,
        !loading && resource.error ? h(StatePanel, {
          tone: 'error', icon: 'wifiOff', title: t('error.pageFailed'), message: describeError(resource.error, t, locale),
          actionLabel: t('common.retry'), onAction: resource.reload,
        }) : null,
        !loading && data && !items.length ? h(StatePanel, {
          icon: 'folder', title: t('mine.emptyTitle'), message: t('mine.emptyHint'),
          actionLabel: t('common.retry'), onAction: resource.reload,
        }) : null,
        !loading && data && items.length ? h('section', { 'aria-label': t('mine.listTitle') },
          h(SectionHead, { icon: 'folder', title: t('mine.listTitle'), hint: t('mine.listHint') }),
          h('div', { className: 'ghl-grid ghl-mine-grid' },
            items.map((repo) => h(MineRepoCard, { key: repo.fullName, repo, t, locale, onOpen, onOpenIssues })),
          ),
          data.limitReached ? h('div', { className: 'ghl-footnote' }, h(Icon, { name: 'globe', size: 13 }), h('span', null, t('mine.limit'))) : null,
        ) : null,
      );
    }

    /* ------------------------------ search ------------------------------ */

    const SORT_VALUES = ['best', 'stars', 'forks', 'updated'];

    function SearchView({ view, resource, t, locale, onOpen, onSort, onPage, onDiscover }) {
      const data = resource.data;
      const loading = resource.loading && !data;
      const items = data && data.items ? data.items : [];
      return h('div', { className: 'ghl-page ghl-page--search' },
        h('button', { type: 'button', className: 'ghl-back-link', onClick: onDiscover }, h(Icon, { name: 'chevronLeft', size: 14 }), t('search.backDiscover')),
        h('div', { className: 'ghl-view-head' },
          h('div', { className: 'ghl-view-heading' },
            h('p', { className: 'ghl-eyebrow' }, t('search.eyebrow')),
            h('h1', { className: 'ghl-view-title' }, t('search.resultsFor', { query: view.query })),
            h('p', { className: 'ghl-view-sub' }, data ? t('search.count', { count: fullNumber(data.totalCount, locale) }) : '\u00a0'),
          ),
          h('label', { className: 'ghl-select-wrap' },
            h('span', { className: 'ghl-select-label' }, t('search.sortLabel')),
            h('select', { className: 'ghl-select', value: view.sort, onChange: (event) => onSort(event.target.value), 'aria-label': t('search.sortLabel') },
              SORT_VALUES.map((value) => h('option', { key: value, value }, t(`sort.${value}`))),
            ),
            h(Icon, { name: 'chevronDown', size: 13, className: 'ghl-select-chevron' }),
          ),
        ),
        loading ? h(SkeletonGrid, { label: t('search.loading') }) : null,
        !loading && resource.error ? h(StatePanel, {
          tone: 'error', icon: 'wifiOff', title: t('error.pageFailed'), message: describeError(resource.error, t, locale),
          actionLabel: t('common.retry'), onAction: resource.reload,
        }) : null,
        !loading && data && !items.length ? h(StatePanel, {
          icon: 'search', title: t('search.emptyTitle'), message: t('search.emptyHint'),
          actionLabel: t('search.backDiscover'), onAction: onDiscover,
        }) : null,
        !loading && data && items.length ? h('div', { className: 'ghl-grid' }, items.map((repo) => h(RepoCard, { key: repo.fullName, repo, t, locale, onOpen }))) : null,
        !loading && data && items.length ? h('nav', { className: 'ghl-pagination', 'aria-label': 'pagination' },
          h('button', { type: 'button', className: 'ghl-btn', disabled: view.page <= 1, onClick: () => onPage(view.page - 1) }, h(Icon, { name: 'chevronLeft', size: 14 }), t('common.prev')),
          h('span', { className: 'ghl-page-count' }, `· ${view.page} ·`),
          h('button', { type: 'button', className: 'ghl-btn', disabled: !data.hasNext, onClick: () => onPage(view.page + 1) }, t('common.next'), h(Icon, { name: 'chevronRight', size: 14 })),
        ) : null,
      );
    }

    /* ------------------------------- repo ------------------------------- */

    function IssueRow({ item, t, locale }) {
      const isPull = item.kind === 'pull';
      const updated = relativeTime(item.updatedAt, t, locale);
      const badge = isPull
        ? (item.merged ? h('span', { className: 'ghl-pill ghl-pill--merged' }, t('issues.merged')) : item.draft ? h('span', { className: 'ghl-pill' }, t('issues.draft')) : null)
        : (item.state === 'closed' ? h('span', { className: 'ghl-pill' }, t('issues.closed')) : null);
      const meta = [];
      meta.push(h('span', { key: 'number', className: 'ghl-issue-number' }, `#${item.number}`));
      meta.push(h('span', { key: 'user', className: 'ghl-issue-author' }, `@${item.user?.login || 'ghost'}`));
      meta.push(h('span', { key: 'updated', className: 'ghl-issue-updated', title: fullDate(item.updatedAt, locale) }, t('issues.updated', { time: updated })));
      if (item.labels && item.labels.length) {
        meta.push(h('span', { key: 'labels', className: 'ghl-label-row' }, item.labels.map((label) => h('span', {
          key: label.name, className: 'ghl-label', style: label.color ? { '--ghl-label-color': label.color } : undefined,
        }, label.name))));
      }
      const rawUrl = safeHref(item.htmlUrl);
      return h('li', { className: 'ghl-issue' },
        h('span', { className: `ghl-issue-state ${isPull ? 'is-pull' : 'is-issue'}${item.merged ? ' is-merged' : ''}`, title: item.state },
          h(Icon, { name: isPull ? 'pull' : 'issue', size: 17 }),
        ),
        h('div', { className: 'ghl-issue-body' },
          h('div', { className: 'ghl-issue-head' },
            rawUrl ? h('a', { className: 'ghl-issue-title', href: rawUrl, target: '_blank', rel: 'noopener noreferrer' }, item.title) : h('span', { className: 'ghl-issue-title' }, item.title),
            badge,
          ),
          h('div', { className: 'ghl-issue-meta' }, meta),
        ),
        h('div', { className: 'ghl-issue-side' },
          isPull && item.head && item.base ? h('span', { className: 'ghl-branch-line', title: `${item.head} → ${item.base}` }, h(Icon, { name: 'branch', size: 12 }), `${item.head} → ${item.base}`) : null,
          h('span', { className: 'ghl-issue-comments', title: t('issues.comments', { count: item.comments }) }, h(Icon, { name: 'comment', size: 13 }), String(item.comments || 0)),
          rawUrl ? h('a', { className: 'ghl-issue-open', href: rawUrl, target: '_blank', rel: 'noopener noreferrer', 'aria-label': t('issues.openOnGithub'), title: t('issues.openOnGithub') }, h(Icon, { name: 'external', size: 14 })) : null,
        ),
      );
    }

    function IssuesPanel({ repo, tab, controls, resource, t, locale, onState, onPage }) {
      const data = resource.data;
      const loading = resource.loading && !data;
      const items = data && data.items ? data.items : [];
      const isPulls = tab === 'pulls';
      const title = t(isPulls ? 'pulls.title' : 'issues.title');
      const subtitle = t(isPulls ? 'pulls.subtitle' : 'issues.subtitle');
      const emptyKey = `${isPulls ? 'pulls' : 'issues'}.emptyHint${controls.state === 'closed' ? 'Closed' : 'Open'}`;
      const setState = (next) => { if (next !== controls.state) onState(next); };
      return h('section', { className: 'ghl-tab-panel', role: 'tabpanel', 'aria-label': title },
        h('div', { className: 'ghl-list-head' },
          h('div', null, h('h2', { className: 'ghl-list-title' }, title), h('p', { className: 'ghl-list-sub' }, subtitle)),
          h('div', { className: 'ghl-seg', role: 'group', 'aria-label': t('issues.filterLabel') },
            h('button', { type: 'button', className: `ghl-seg-btn${controls.state === 'open' ? ' is-active' : ''}`, 'aria-pressed': controls.state === 'open', onClick: () => setState('open') }, t('issues.open')),
            h('button', { type: 'button', className: `ghl-seg-btn${controls.state === 'closed' ? ' is-active' : ''}`, 'aria-pressed': controls.state === 'closed', onClick: () => setState('closed') }, t('issues.closed')),
          ),
        ),
        loading ? h('div', { className: 'ghl-list-skeleton', role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'ghl-sr' }, t('issues.loading')),
          Array.from({ length: 4 }).map((_, index) => h('div', { key: index, className: 'ghl-skel-issue', 'aria-hidden': 'true' },
            h('span', { className: 'ghl-skel ghl-skel--round' }),
            h('span', { className: 'ghl-skel-stack' }, h('i', { className: 'ghl-skel ghl-skel--line ghl-skel--wide' }), h('i', { className: 'ghl-skel ghl-skel--short' })),
          )),
        ) : null,
        !loading && resource.error ? h(StatePanel, {
          tone: 'error', icon: 'wifiOff', title: t('error.pageFailed'), message: describeError(resource.error, t, locale),
          actionLabel: t('common.retry'), onAction: resource.reload,
        }) : null,
        !loading && data && !items.length ? h(StatePanel, { icon: 'inbox', title: t('issues.emptyTitle'), message: t(emptyKey) }) : null,
        !loading && data && items.length ? h('ul', { className: 'ghl-issue-list' }, items.map((item) => h(IssueRow, { key: `${item.kind}-${item.number}`, item, t, locale }))) : null,
        !loading && data && items.length ? h('nav', { className: 'ghl-pagination', 'aria-label': 'pagination' },
          h('button', { type: 'button', className: 'ghl-btn', disabled: controls.page <= 1, onClick: () => onPage(controls.page - 1) }, h(Icon, { name: 'chevronLeft', size: 14 }), t('common.prev')),
          h('span', { className: 'ghl-page-count' }, `· ${controls.page} ·`),
          h('button', { type: 'button', className: 'ghl-btn', disabled: !data.hasNext, onClick: () => onPage(controls.page + 1) }, t('common.next'), h(Icon, { name: 'chevronRight', size: 14 })),
        ) : null,
      );
    }

    function ReadmePanel({ repo, resource, t, locale }) {
      const readme = resource.data;
      const loading = resource.loading && !readme;
      const repoUrl = safeHref(repo.htmlUrl) || `https://github.com/${repo.fullName}`;
      return h('section', { className: 'ghl-readme', 'aria-label': t('repo.readmeTitle') },
        h('div', { className: 'ghl-readme-head' },
          h('span', { className: 'ghl-readme-heading' }, h(Icon, { name: 'book', size: 15 }), h('strong', null, t('repo.readmeTitle'))),
          h('a', { className: 'ghl-readme-open', href: `${repoUrl}#readme`, target: '_blank', rel: 'noopener noreferrer' }, t('repo.readmeOpen'), h(Icon, { name: 'external', size: 12 })),
        ),
        h('div', { className: 'ghl-readme-body' },
          loading ? h('div', { className: 'ghl-readme-loading', role: 'status' }, h('span', { className: 'ghl-spinner', 'aria-hidden': 'true' }), h('span', null, t('repo.readmeLoading'))) : null,
          !loading && resource.error ? h(StatePanel, {
            compact: true, tone: 'error', icon: 'alert', title: t('repo.readmeErrorTitle'), message: describeError(resource.error, t, locale),
            actionLabel: t('common.retry'), onAction: resource.reload,
          }) : null,
          !loading && !resource.error && readme && !readme.available ? h(StatePanel, {
            compact: true, icon: 'book', title: t('repo.readmeUnavailable'), message: t('repo.readmeUnavailableHint'),
          }) : null,
          !loading && !resource.error && readme && readme.available ? h(MiniMarkdown, { source: readme.text }) : null,
        ),
        !loading && !resource.error && readme && readme.available ? h('div', { className: 'ghl-readme-foot' },
          h('span', null, t('repo.readmeImagesNote')),
          readme.truncated ? h('span', { className: 'ghl-readme-truncated' }, t('repo.readmeTruncated')) : null,
        ) : null,
      );
    }

    function RepoView({ view, repoRes, readmeRes, tab, controls, listRes, t, locale, onBack, onTab, onListState, onListPage, onOpen }) {
      const data = repoRes.data;
      const loading = repoRes.loading && !data;
      if (loading) {
        const loadingCards = Array.from({ length: 3 }).map((_, index) => h('div', { key: index, className: 'ghl-skel-card' },
          h('i', { className: 'ghl-skel ghl-skel--line' }),
          h('i', { className: 'ghl-skel ghl-skel--line ghl-skel--wide' }),
        ));
        return h('div', { className: 'ghl-page ghl-page--repo' },
          h('button', { type: 'button', className: 'ghl-back-link', onClick: onBack }, h(Icon, { name: 'chevronLeft', size: 14 }), t('repo.back')),
          h('div', { className: 'ghl-repo-skeleton', role: 'status', 'aria-live': 'polite' },
            h('span', { className: 'ghl-sr' }, t('repo.loading')),
            h('span', { className: 'ghl-skel ghl-skel--bigavatar' }),
            h('div', { className: 'ghl-skel-stack' }, h('i', { className: 'ghl-skel ghl-skel--title' }), h('i', { className: 'ghl-skel ghl-skel--line ghl-skel--wide' }), h('i', { className: 'ghl-skel ghl-skel--pill' })),
          ),
          h('div', { className: 'ghl-grid ghl-grid--skeleton', 'aria-hidden': 'true' }, loadingCards),
        );
      }
      if (repoRes.error || !data) {
        return h('div', { className: 'ghl-page ghl-page--repo' },
          h('button', { type: 'button', className: 'ghl-back-link', onClick: onBack }, h(Icon, { name: 'chevronLeft', size: 14 }), t('repo.back')),
          h(StatePanel, {
            tone: 'error', icon: 'alert', title: t('error.pageFailed'), message: describeError(repoRes.error, t, locale),
            actionLabel: t('common.retry'), onAction: repoRes.reload,
          }),
        );
      }
      const repo = data.repo;
      const repoUrl = safeHref(repo.htmlUrl) || `https://github.com/${repo.fullName}`;
      const homepage = safeHref(repo.homepage);
      const updated = relativeTime(repo.updatedAt, t, locale);
      const pushed = relativeTime(repo.pushedAt, t, locale);
      const created = fullDate(repo.createdAt, locale) || t('repo.notAvailable');
      const infoRow = (key, icon, value, title) => h('div', { key, className: 'ghl-info-row' },
        h('dt', null, h(Icon, { name: icon, size: 14 }), t(key)),
        h('dd', { title: title || undefined }, value),
      );
      const tabs = [
        ['overview', 'book', t('repo.tabOverview')],
        ['issues', 'issue', t('repo.tabIssues')],
        ['pulls', 'pull', t('repo.tabPulls')],
      ];
      return h('div', { className: 'ghl-page ghl-page--repo' },
        h('button', { type: 'button', className: 'ghl-back-link', onClick: onBack }, h(Icon, { name: 'chevronLeft', size: 14 }), t('repo.back')),
        h('div', { className: 'ghl-repo-layout' },
          h('div', { className: 'ghl-repo-main' },
            h('header', { className: 'ghl-repo-head' },
              h(Monogram, { owner: repo.owner, name: repo.name, large: true }),
              h('div', { className: 'ghl-repo-heading' },
                h('p', { className: 'ghl-eyebrow' }, t('repo.eyebrow')),
                h('h1', { className: 'ghl-repo-name' },
                  h('span', { className: 'ghl-repo-owner' }, repo.owner), h('span', { className: 'ghl-repo-slash' }, '/'), h('span', null, repo.name),
                ),
                (repo.archived || repo.fork || repo.isPrivate) ? h('div', { className: 'ghl-badge-row' },
                  repo.archived ? h('span', { className: 'ghl-pill' }, t('repo.archived')) : null,
                  repo.fork ? h('span', { className: 'ghl-pill' }, t('repo.fork')) : null,
                  repo.isPrivate ? h('span', { className: 'ghl-pill' }, t('repo.private')) : null,
                ) : null,
                h('p', { className: 'ghl-repo-desc' }, repo.description || t('repo.noDescription')),
                h('div', { className: 'ghl-repo-actions' },
                  h('a', { className: 'ghl-btn ghl-btn--accent', href: repoUrl, target: '_blank', rel: 'noopener noreferrer' }, h(Icon, { name: 'external', size: 14 }), t('repo.openGithub')),
                  homepage ? h('a', { className: 'ghl-btn', href: homepage, target: '_blank', rel: 'noopener noreferrer' }, h(Icon, { name: 'globe', size: 14 }), t('repo.homepage')) : null,
                ),
              ),
            ),
            h('div', { className: 'ghl-stats' },
              [['stars', 'star', repo.stars], ['forks', 'fork', repo.forks], ['watching', 'book', repo.watchers], ['issues', 'issue', repo.openIssues]].map(([key, icon, value]) =>
                h('div', { key, className: 'ghl-stat' },
                  h('span', { className: 'ghl-stat-label' }, h(Icon, { name: icon, size: 12 }), t(`stats.${key}`)),
                  h('strong', { className: 'ghl-stat-value' }, fullNumber(value, locale)),
                ),
              ),
            ),
            h('div', { className: 'ghl-tabs', role: 'tablist', 'aria-label': repo.fullName },
              tabs.map(([value, icon, label]) => h('button', {
                key: value, type: 'button', role: 'tab', id: `ghl-tab-${value}`, 'aria-selected': tab === value, 'aria-controls': 'ghl-tabpanel',
                className: `ghl-tab${tab === value ? ' is-active' : ''}`, onClick: () => onTab(value),
              }, h(Icon, { name: icon, size: 14 }), label)),
            ),
            h('div', { id: 'ghl-tabpanel', role: 'tabpanel', 'aria-labelledby': `ghl-tab-${tab}` },
              tab === 'overview'
                ? h(ReadmePanel, { repo, resource: readmeRes, t, locale })
                : h(IssuesPanel, { repo, tab, controls, resource: listRes, t, locale, onState: onListState, onPage: onListPage }),
            ),
          ),
          h('aside', { className: 'ghl-repo-aside' },
            h('section', { className: 'ghl-info-card', 'aria-label': t('repo.aboutTitle') },
              h('h2', { className: 'ghl-info-title' }, t('repo.aboutTitle')),
              h('dl', { className: 'ghl-info-list' },
                infoRow('repo.infoLicense', 'scale', repo.license || t('repo.licenseNone')),
                infoRow('repo.infoBranch', 'branch', repo.defaultBranch || t('repo.notAvailable')),
                infoRow('repo.infoUpdated', 'clock', updated, fullDate(repo.updatedAt, locale)),
                infoRow('repo.infoPushed', 'clock', pushed, fullDate(repo.pushedAt, locale)),
                infoRow('repo.infoCreated', 'clock', created),
                infoRow('repo.infoSize', 'book', formatSize(repo.sizeKB)),
              ),
              h('div', { className: 'ghl-info-topics' },
                h('span', { className: 'ghl-info-label' }, t('repo.infoTopics')),
                repo.topics && repo.topics.length
                  ? h('div', { className: 'ghl-topic-cloud' }, repo.topics.map((topic) => h('span', { key: topic, className: 'ghl-tag' }, topic)))
                  : h('span', { className: 'ghl-info-empty' }, t('repo.noTopics')),
              ),
              homepage ? h('a', { className: 'ghl-aside-link', href: homepage, target: '_blank', rel: 'noopener noreferrer' }, h(Icon, { name: 'globe', size: 14 }), h('span', null, t('repo.infoHomepage')), h(Icon, { name: 'external', size: 12 })) : null,
            ),
          ),
        ),
      );
    }

    /* ------------------------------ panel ------------------------------- */

    function GitHubConsole({ t, getLocale }) {
      const localeSnapshot = typeof getLocale === 'function' ? getLocale() : null;
      const locale = localeTagOf(localeSnapshot && localeSnapshot.active);
      const keyRef = useRef(1);
      const nextKey = () => {
        keyRef.current += 1;
        return keyRef.current;
      };
      const [view, setView] = useState({ name: 'mine', key: 1 });
      const [reloadKey, setReloadKey] = useState(0);
      const [queryInput, setQueryInput] = useState('');
      const [returnView, setReturnView] = useState({ name: 'mine' });
      const [tab, setTab] = useState('overview');
      const [controls, setControls] = useState({ state: 'open', page: 1 });
      const inputRef = useRef(null);
      const scrollRef = useRef(null);

      const isMine = view.name === 'mine';
      const isDiscover = view.name === 'discover';
      const isSearch = view.name === 'search';
      const isRepo = view.name === 'repo';
      const fresh = reloadKey > 0;

      const statusRes = useResource(
        (signal) => api.status(signal), `status:${reloadKey}`, [reloadKey], true,
      );
      const mineEnabled = isMine && Boolean(statusRes.data && statusRes.data.mode === 'authenticated');
      const mineRes = useResource(
        (signal) => api.mine(signal, fresh), `mine:${reloadKey}`, [reloadKey], mineEnabled,
      );
      const discoverRes = useResource(
        (signal) => api.discover(signal, fresh), `discover:${reloadKey}`, [reloadKey], isDiscover,
      );
      const searchRes = useResource(
        (signal) => api.search({ query: view.query || '', sort: view.sort || 'best', page: view.page || 1, fresh }, signal),
        `search:${view.key}`, [view.key], isSearch,
      );
      const repoRes = useResource(
        (signal) => api.repo(view.repo, signal, fresh), `repo:${view.key}`, [view.key], isRepo,
      );
      const readmeRes = useResource(
        (signal) => api.readme(view.repo, signal, fresh), `readme:${view.key}`, [view.key], isRepo,
      );
      const listEnabled = isRepo && (tab === 'issues' || tab === 'pulls');
      const listRes = useResource(
        (signal) => api.issues({ repo: view.repo, kind: tab, state: controls.state, page: controls.page, fresh }, signal),
        `list:${view.key}:${tab}:${controls.state}:${controls.page}`,
        [view.key, tab, controls.state, controls.page], listEnabled,
      );

      useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      }, [view.key]);

      useEffect(() => {
        function onKeyDown(event) {
          if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
          const target = event.target;
          const tag = target && target.tagName ? target.tagName : '';
          const editing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (target && target.isContentEditable);
          if (editing) return;
          event.preventDefault();
          if (inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
          }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, []);

      const openDiscover = () => {
        setTab('overview');
        setControls({ state: 'open', page: 1 });
        setView({ name: 'discover', key: nextKey() });
      };

      const openMine = () => {
        setTab('overview');
        setControls({ state: 'open', page: 1 });
        setView({ name: 'mine', key: nextKey() });
      };

      const startSearch = (raw) => {
        const query = String(raw || '').trim();
        if (!query) {
          if (inputRef.current) inputRef.current.focus();
          return;
        }
        setQueryInput(query);
        setTab('overview');
        setControls({ state: 'open', page: 1 });
        const next = { name: 'search', query, sort: 'best', page: 1, key: nextKey() };
        setView(next);
      };

      const openRepo = (fullName, initialTab = 'overview') => {
        if (view.name !== 'repo') {
          setReturnView(view.name === 'search'
            ? { name: 'search', query: view.query, sort: view.sort, page: view.page }
            : view.name === 'discover' ? { name: 'discover' } : { name: 'mine' });
        }
        setTab(['overview', 'issues', 'pulls'].includes(initialTab) ? initialTab : 'overview');
        setControls({ state: 'open', page: 1 });
        setView({ name: 'repo', repo: fullName, key: nextKey() });
      };

      const backFromRepo = () => {
        if (returnView.name === 'search' && returnView.query) {
          setTab('overview');
          setControls({ state: 'open', page: 1 });
          setView({ ...returnView, key: nextKey() });
        } else if (returnView.name === 'discover') {
          openDiscover();
        } else {
          openMine();
        }
      };

      const updateSearch = (patch) => {
        if (view.name !== 'search') return;
        const next = { ...view, ...patch, key: nextKey() };
        setView(next);
      };

      const handleRefresh = () => {
        setReloadKey((value) => value + 1);
        if (view.name === 'mine') {
          setView({ ...view, key: nextKey() });
        } else if (view.name !== 'discover') {
          setView({ ...view, key: nextKey() });
        }
      };

      const selectTab = (next) => {
        if (next === tab) return;
        setTab(next);
        setControls({ state: 'open', page: 1 });
      };

      const statusInfo = statusRes.data;
      let statusText = t('status.unavailable');
      let statusClass = 'is-error';
      let statusTitle = t('status.unavailableTitle');
      if (statusRes.loading && !statusInfo) {
        statusText = t('status.loading');
        statusClass = 'is-idle';
        statusTitle = '';
      } else if (statusInfo && statusInfo.mode === 'authenticated') {
        statusText = t('status.auth', { user: statusInfo.viewer ? statusInfo.viewer.login : 'GitHub' });
        statusClass = 'is-auth';
        statusTitle = t('status.authTitle');
      } else if (statusInfo) {
        statusText = t('status.anonymous');
        statusClass = 'is-idle';
        statusTitle = t('status.anonymousTitle');
      }
      if (statusInfo && statusInfo.rate) {
        statusTitle = `${statusTitle} ${t('status.rateTitle', {
          remaining: statusInfo.rate.remaining === null || statusInfo.rate.remaining === undefined ? '—' : statusInfo.rate.remaining,
          limit: statusInfo.rate.limit === null || statusInfo.rate.limit === undefined ? '—' : statusInfo.rate.limit,
        })}`.trim();
      }
      const busy = statusRes.loading || (isMine ? mineRes.loading : isDiscover ? discoverRes.loading : isSearch ? searchRes.loading : (repoRes.loading || readmeRes.loading || listRes.loading));

      let content = null;
      if (isMine) {
        content = h(MineView, {
          resource: mineRes, statusRes, t, locale, onOpen: openRepo,
          onOpenIssues: (fullName) => openRepo(fullName, 'issues'), onDiscover: openDiscover,
        });
      } else if (isDiscover) {
        content = h(DiscoverView, { resource: discoverRes, t, locale, onOpen: openRepo, onSearch: startSearch });
      } else if (isSearch) {
        content = h(SearchView, {
          view, resource: searchRes, t, locale, onOpen: openRepo,
          onSort: (sort) => updateSearch({ sort, page: 1 }), onPage: (page) => updateSearch({ page }), onDiscover: openDiscover,
        });
      } else if (isRepo) {
        content = h(RepoView, {
          view, repoRes, readmeRes, tab, controls, listRes, t, locale, onBack: backFromRepo, onOpen: openRepo,
          onTab: selectTab,
          onListState: (state) => setControls({ state, page: 1 }),
          onListPage: (page) => setControls((previous) => ({ ...previous, page })),
        });
      }

      return h(React.Fragment, null,
        h('style', { key: 'ghl-style' }, CSS),
        h('div', { className: 'ghl-root', 'data-ghl-root': '', 'data-ghl-view': view.name },
          h('header', { className: 'ghl-header' },
            h('button', { type: 'button', className: 'ghl-brand', onClick: openMine, title: t('entry.label') },
              h('span', { className: 'ghl-brand-mark' }, h(BrandMark, { size: 23 })),
              h('span', { className: 'ghl-brand-name' }, t('entry.label')),
            ),
            h('form', { className: 'ghl-search', role: 'search', onSubmit: (event) => { event.preventDefault(); startSearch(queryInput); } },
              h(Icon, { name: 'search', size: 16, className: 'ghl-search-leading' }),
              h('input', {
                ref: inputRef, className: 'ghl-search-input', type: 'search', value: queryInput, onChange: (event) => setQueryInput(event.target.value),
                placeholder: t('search.placeholder'), 'aria-label': t('search.label'), autoComplete: 'off', spellCheck: false, maxLength: 200,
              }),
              queryInput
                ? h('button', { type: 'button', className: 'ghl-search-clear', 'aria-label': t('actions.clear'), title: t('actions.clear'), onClick: () => { setQueryInput(''); if (inputRef.current) inputRef.current.focus(); } }, h(Icon, { name: 'close', size: 13 }))
                : h('kbd', { className: 'ghl-kbd', 'aria-hidden': 'true' }, '/'),
              h('button', { type: 'submit', className: 'ghl-search-go', 'aria-label': t('actions.search'), title: t('actions.search') }, h(Icon, { name: 'arrowRight', size: 15 })),
            ),
            h('div', { className: 'ghl-header-actions' },
              h('span', { className: `ghl-status-pill ${statusClass}`, title: statusTitle, role: 'status', 'aria-live': 'polite' },
                h('i', { className: 'ghl-status-dot', 'aria-hidden': 'true' }),
                h('span', { className: 'ghl-status-text' }, statusText),
              ),
              h('button', { type: 'button', className: 'ghl-icon-btn', onClick: handleRefresh, 'aria-label': t('actions.refresh'), title: t('actions.refresh') },
                h(Icon, { name: 'refresh', size: 17, className: busy ? 'ghl-rotate' : '' }),
              ),
            ),
          ),
          h('main', { className: 'ghl-scroll', ref: scrollRef, id: 'ghl-main' }, content),
        ),
      );
    }

    /* ------------------------------ apply ------------------------------- */

    const CSS = `
.ghl-root {
  --ghl-base: var(--dsw-alias-bg-base, #f5f6f8);
  --ghl-layer1: var(--dsw-alias-bg-layer-1, #ffffff);
  --ghl-layer2: var(--dsw-alias-bg-layer-2, #eef0f4);
  --ghl-border: var(--dsw-alias-border-l1, #e3e6ed);
  --ghl-border-strong: var(--dsw-alias-border-l2, #cfd5df);
  --ghl-text: var(--dsw-alias-label-primary, #1d2533);
  --ghl-muted: var(--dsw-alias-label-secondary, #687386);
  --ghl-accent: color-mix(in srgb, #5a71e5 72%, var(--ghl-text));
  --ghl-accent-ink: color-mix(in srgb, #5067dc 60%, var(--ghl-text));
  --ghl-accent-soft: color-mix(in srgb, var(--ghl-accent) 11%, transparent);
  --ghl-accent-line: color-mix(in srgb, var(--ghl-accent) 29%, transparent);
  --ghl-shadow: 0 1px 2px rgba(15, 23, 42, 0.025), 0 16px 36px -28px rgba(15, 23, 42, 0.28);
  --ghl-font: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  --ghl-serif: "Iowan Old Style", "Palatino Linotype", Palatino, "Noto Serif SC", "Songti SC", Georgia, serif;
  --ghl-mono: ui-monospace, SFMono-Regular, "Cascadia Code", "SF Mono", Consolas, "Liberation Mono", monospace;
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  isolation: isolate;
  container-type: inline-size;
  container-name: ghl;
  color: var(--ghl-text);
  background:
    radial-gradient(900px 380px at 88% -10%, color-mix(in srgb, var(--ghl-accent) 7%, transparent), transparent 70%),
    var(--ghl-base);
  font-family: var(--ghl-font);
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.ghl-root *, .ghl-root *::before, .ghl-root *::after { box-sizing: border-box; }
.ghl-root :where(h1, h2, h3, h4, p, ul, ol, dl, dd, pre, blockquote, figure) { margin: 0; }
.ghl-root :where(ul, ol) { padding: 0; list-style: none; }
.ghl-root :where(a) { color: inherit; text-decoration: none; }
.ghl-root :where(button) { font: inherit; color: inherit; background: none; border: none; padding: 0; cursor: pointer; }
.ghl-root :where(input, select) { font: inherit; color: inherit; }
.ghl-root :where(button, a, input, select, [tabindex]):focus-visible { outline: 2px solid var(--ghl-accent); outline-offset: 2px; }
.ghl-root ::selection { background: color-mix(in srgb, var(--ghl-accent) 24%, transparent); }
.ghl-icon { display: inline-block; flex-shrink: 0; vertical-align: middle; }
.ghl-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

/* Header */
.ghl-header {
  position: relative;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 18px;
  flex-shrink: 0;
  min-height: 68px;
  padding: 13px 28px;
  border-bottom: 1px solid var(--ghl-border);
  background: color-mix(in srgb, var(--ghl-layer1) 68%, var(--ghl-base));
  backdrop-filter: blur(16px);
}
.ghl-brand { display: inline-flex; align-items: center; gap: 9px; padding: 3px 6px 3px 3px; border-radius: 10px; flex-shrink: 0; transition: background 0.16s ease; }
.ghl-brand:hover { background: var(--ghl-accent-soft); }
.ghl-brand-mark { display: grid; place-items: center; width: 31px; height: 31px; border: 1px solid var(--ghl-accent-line); border-radius: 9px; background: color-mix(in srgb, var(--ghl-accent) 7%, var(--ghl-layer1)); }
.ghl-brand-name { font-size: 14.5px; font-weight: 650; letter-spacing: -0.012em; white-space: nowrap; color: var(--ghl-text); }
.ghl-search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 240px;
  min-width: 130px;
  max-width: 570px;
  height: 40px;
  padding: 0 6px 0 12px;
  border: 1px solid var(--ghl-border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--ghl-layer2) 78%, var(--ghl-base));
  transition: border-color 0.17s ease, box-shadow 0.17s ease, background 0.17s ease;
}
.ghl-search:focus-within {
  border-color: var(--ghl-accent);
  background: var(--ghl-layer1);
  box-shadow: 0 0 0 3px var(--ghl-accent-soft);
}
.ghl-search-leading { color: var(--ghl-muted); }
.ghl-search-input {
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--ghl-text);
  font-size: 13px;
  line-height: 1.4;
  appearance: none;
  -webkit-appearance: none;
}
.ghl-root .ghl-search-input:focus-visible { outline: none; }
.ghl-search-input::-webkit-search-cancel-button, .ghl-search-input::-webkit-search-decoration { display: none; -webkit-appearance: none; }
.ghl-search-input::placeholder { color: var(--ghl-muted); opacity: 0.83; }
.ghl-kbd {
  display: inline-grid;
  place-items: center;
  min-width: 21px;
  height: 21px;
  padding: 0 5px;
  border: 1px solid var(--ghl-border-strong);
  border-radius: 5px;
  background: color-mix(in srgb, var(--ghl-layer1) 82%, transparent);
  color: var(--ghl-muted);
  font-family: var(--ghl-mono);
  font-size: 10.5px;
  line-height: 1;
}
.ghl-search-clear { display: grid; place-items: center; width: 25px; height: 25px; border-radius: 7px; color: var(--ghl-muted); flex-shrink: 0; transition: color 0.15s, background 0.15s; }
.ghl-search-clear:hover { color: var(--ghl-text); background: var(--ghl-accent-soft); }
.ghl-search-go { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); flex-shrink: 0; transition: background 0.15s, transform 0.15s; }
.ghl-search-go:hover { background: color-mix(in srgb, var(--ghl-accent) 18%, transparent); transform: translateX(1px); }
.ghl-header-actions { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; flex-shrink: 0; }
.ghl-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 230px;
  height: 29px;
  padding: 0 11px 0 9px;
  border: 1px solid var(--ghl-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--ghl-layer1) 62%, transparent);
  color: var(--ghl-muted);
  font-size: 11.5px;
  line-height: 1;
  white-space: nowrap;
}
.ghl-status-text { overflow: hidden; text-overflow: ellipsis; }
.ghl-status-dot { display: block; width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; background: var(--dsw-alias-state-idle-primary, #929caf); }
.ghl-status-pill.is-idle .ghl-status-dot { background: var(--dsw-alias-state-idle-primary, #929caf); }
.ghl-status-pill.is-auth .ghl-status-dot { background: var(--dsw-alias-state-success-primary, #2f9f63); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary, #2f9f63) 14%, transparent); }
.ghl-status-pill.is-error .ghl-status-dot { background: var(--dsw-alias-state-error-primary, #c45151); }
.ghl-icon-btn { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid transparent; border-radius: 10px; color: var(--ghl-muted); flex-shrink: 0; transition: color 0.15s, background 0.15s, border-color 0.15s; }
.ghl-icon-btn:hover { color: var(--ghl-text); background: var(--ghl-accent-soft); border-color: var(--ghl-border); }
.ghl-rotate { animation: ghl-spin 0.9s linear infinite; }

/* Scroll surface + pages */
.ghl-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; outline: none; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--ghl-text) 19%, transparent) transparent; }
.ghl-scroll::-webkit-scrollbar { width: 10px; height: 10px; }
.ghl-scroll::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--ghl-text) 16%, transparent); border: 3px solid transparent; border-radius: 999px; background-clip: padding-box; }
.ghl-scroll::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--ghl-text) 27%, transparent); border: 3px solid transparent; background-clip: padding-box; }
.ghl-page { width: 100%; max-width: 1180px; margin: 0 auto; padding: 30px 30px 46px; animation: ghl-reveal 0.3s cubic-bezier(0.22, 0.75, 0.25, 1) both; }
.ghl-eyebrow { display: flex; align-items: center; gap: 8px; margin: 0 0 11px; color: var(--ghl-accent-ink); font-family: var(--ghl-mono); font-size: 10.5px; font-weight: 650; letter-spacing: 0.14em; line-height: 1.5; text-transform: uppercase; }
.ghl-back-link { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 13px -4px; padding: 4px 8px 4px 3px; border-radius: 8px; color: var(--ghl-muted); font-size: 12px; line-height: 1.5; transition: color 0.15s, background 0.15s; }
.ghl-back-link:hover { color: var(--ghl-accent-ink); background: var(--ghl-accent-soft); }

/* Discover hero */
.ghl-page--discover { padding-top: 28px; }
.ghl-hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  align-items: center;
  gap: 8px;
  margin-bottom: 30px;
  padding: 31px 24px 31px 35px;
  overflow: hidden;
  border: 1px solid var(--ghl-border);
  border-radius: 22px;
  background:
    radial-gradient(480px 260px at 95% 0%, color-mix(in srgb, var(--ghl-accent) 13%, transparent), transparent 72%),
    linear-gradient(132deg, var(--ghl-layer1) 0%, color-mix(in srgb, var(--ghl-layer1) 93%, var(--ghl-accent) 7%) 100%);
  box-shadow: var(--ghl-shadow);
}
.ghl-hero::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(color-mix(in srgb, var(--ghl-text) 20%, transparent) 0.55px, transparent 0.55px);
  background-size: 17px 17px;
  opacity: 0.2;
  mask-image: linear-gradient(100deg, transparent 24%, rgba(0, 0, 0, 0.8) 100%);
  -webkit-mask-image: linear-gradient(100deg, transparent 24%, rgba(0, 0, 0, 0.8) 100%);
}
.ghl-hero-copy { position: relative; z-index: 1; min-width: 0; }
.ghl-hero h1 { margin: 0 0 13px; color: var(--ghl-text); font-family: var(--ghl-serif); font-size: clamp(31px, 3.45cqw, 43px); font-weight: 650; line-height: 1.24; letter-spacing: -0.03em; text-wrap: balance; }
.ghl-hero h1 em { font-style: normal; color: var(--ghl-accent-ink); }
.ghl-lede { max-width: 600px; margin: 0 0 20px; color: var(--ghl-muted); font-size: 13.5px; line-height: 1.86; text-wrap: pretty; }
.ghl-chip-label { margin: 0 0 8px; color: var(--ghl-muted); font-size: 11px; letter-spacing: 0.035em; line-height: 1.5; opacity: 0.92; }
.ghl-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.ghl-chip { display: inline-flex; align-items: center; min-height: 28px; padding: 4px 11px; border: 1px solid var(--ghl-border); border-radius: 999px; background: color-mix(in srgb, var(--ghl-layer1) 74%, transparent); color: color-mix(in srgb, var(--ghl-text) 82%, var(--ghl-muted)); font-size: 11.5px; line-height: 1.4; transition: color 0.16s, border-color 0.16s, background 0.16s, transform 0.16s; }
.ghl-chip:hover { color: var(--ghl-accent-ink); border-color: var(--ghl-accent-line); background: var(--ghl-accent-soft); transform: translateY(-1px); }
.ghl-hero-art { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; min-width: 0; margin: -6px -4px -6px 0; }
.ghl-hero-art svg { display: block; width: 100%; max-width: 300px; height: auto; overflow: visible; }

/* Discover sections + cards */
.ghl-discover-section { margin-bottom: 29px; }
.ghl-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; margin-bottom: 14px; }
.ghl-section-title-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ghl-section-icon { display: grid; place-items: center; width: 32px; height: 32px; flex-shrink: 0; border: 1px solid var(--ghl-accent-line); border-radius: 10px; background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); }
.ghl-section-title { margin: 0; color: var(--ghl-text); font-size: 17px; font-weight: 650; line-height: 1.35; letter-spacing: -0.012em; }
.ghl-section-hint { margin: 1px 0 0; color: var(--ghl-muted); font-size: 11.5px; line-height: 1.55; }
.ghl-link-btn { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; padding: 4px 0; border-radius: 5px; color: var(--ghl-accent-ink); font-size: 11.5px; font-weight: 550; line-height: 1.5; white-space: nowrap; transition: opacity 0.15s; }
.ghl-link-btn:hover { text-decoration: underline; text-underline-offset: 3px; }
.ghl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; align-items: stretch; }
.ghl-repo-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 16px 17px 13px;
  border: 1px solid var(--ghl-border);
  border-radius: 16px;
  background: var(--ghl-layer1);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.018);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}
.ghl-repo-card:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--ghl-accent) 38%, var(--ghl-border));
  background: color-mix(in srgb, var(--ghl-layer1) 95%, var(--ghl-accent) 5%);
  box-shadow: 0 18px 36px -26px rgba(22, 30, 60, 0.44), 0 1px 2px rgba(15, 23, 42, 0.025);
}
.ghl-card-head { display: flex; align-items: center; gap: 10px; min-width: 0; margin-bottom: 12px; }
.ghl-mono {
  display: inline-grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid var(--ghl-accent-line);
  border-radius: 11px;
  background: linear-gradient(145deg, color-mix(in srgb, var(--ghl-accent) 16%, var(--ghl-layer1)) 0%, color-mix(in srgb, var(--ghl-accent) 7%, var(--ghl-layer2)) 100%);
  color: var(--ghl-accent-ink);
  font-family: var(--ghl-mono);
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
  user-select: none;
}
.ghl-mono--lg { width: 54px; height: 54px; border-radius: 15px; font-size: 21px; }
.ghl-card-identity { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.ghl-card-owner { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ghl-muted); font-size: 11.5px; line-height: 1.45; letter-spacing: 0.01em; }
.ghl-card-title { display: block; max-width: 100%; padding: 0; overflow: hidden; text-align: left; text-overflow: ellipsis; white-space: nowrap; border-radius: 4px; color: var(--ghl-text); font-size: 14.5px; font-weight: 650; line-height: 1.35; letter-spacing: -0.012em; transition: color 0.15s; }
.ghl-card-title:hover { color: var(--ghl-accent-ink); }
.ghl-card-ext { display: grid; place-items: center; width: 27px; height: 27px; flex-shrink: 0; margin-left: auto; border-radius: 8px; color: var(--ghl-muted); opacity: 0.62; transition: opacity 0.15s, color 0.15s, background 0.15s; }
.ghl-card-ext:hover { opacity: 1; color: var(--ghl-accent-ink); background: var(--ghl-accent-soft); }
.ghl-card-desc { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: calc(1.65em * 2); margin: 0 0 12px; color: var(--ghl-muted); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }
.ghl-tag-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; min-height: 22px; margin: 0 0 12px; }
.ghl-tag { display: inline-block; max-width: 155px; padding: 1.5px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: 1px solid color-mix(in srgb, var(--ghl-border) 70%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--ghl-layer2) 72%, transparent); color: color-mix(in srgb, var(--ghl-text) 70%, var(--ghl-muted)); font-family: var(--ghl-mono); font-size: 10.5px; line-height: 1.6; letter-spacing: -0.015em; }
.ghl-tag--more { font-weight: 600; opacity: 0.8; }
.ghl-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 10px; border-top: 1px solid color-mix(in srgb, var(--ghl-border) 68%, transparent); color: var(--ghl-muted); font-size: 11.5px; line-height: 1.5; }
.ghl-card-meta { display: flex; align-items: center; gap: 10px; min-width: 0; overflow: hidden; white-space: nowrap; }
.ghl-meta-item { display: inline-flex; align-items: center; gap: 4px; min-width: 0; font-variant-numeric: tabular-nums; }
.ghl-lang-dot { display: inline-block; width: 7.5px; height: 7.5px; flex-shrink: 0; border-radius: 50%; }
.ghl-text-btn { display: inline-flex; align-items: center; gap: 2px; flex-shrink: 0; padding: 4px 5px 4px 7px; border-radius: 7px; color: var(--ghl-accent-ink); font-size: 11.5px; font-weight: 600; line-height: 1.4; transition: background 0.15s; }
.ghl-text-btn:hover { background: var(--ghl-accent-soft); }
.ghl-footnote { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 5px; padding-top: 17px; border-top: 1px solid color-mix(in srgb, var(--ghl-border) 58%, transparent); color: var(--ghl-muted); font-size: 10.5px; line-height: 1.7; text-align: center; opacity: 0.86; }

/* Buttons, pills, links */
.ghl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 33px; padding: 0 12px; border: 1px solid var(--ghl-border-strong); border-radius: 9px; background: color-mix(in srgb, var(--ghl-layer1) 86%, transparent); color: var(--ghl-text); font-size: 12px; font-weight: 550; line-height: 1.4; white-space: nowrap; text-decoration: none; transition: background 0.15s, border-color 0.15s, color 0.15s, opacity 0.15s; }
.ghl-btn:hover { border-color: var(--ghl-accent-line); background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); }
.ghl-btn--accent { border-color: var(--ghl-accent-line); background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); font-weight: 600; }
.ghl-btn--accent:hover { background: color-mix(in srgb, var(--ghl-accent) 17%, transparent); }
.ghl-btn:disabled { opacity: 0.36; cursor: not-allowed; border-color: var(--ghl-border); background: transparent; color: var(--ghl-muted); }
.ghl-pill { display: inline-flex; align-items: center; padding: 1px 8px; border: 1px solid var(--ghl-border); border-radius: 999px; background: var(--ghl-layer2); color: var(--ghl-muted); font-size: 10.5px; font-weight: 550; line-height: 1.7; white-space: nowrap; }
.ghl-pill--merged { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 28%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 11%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 68%, var(--ghl-text)); }

/* Empty / error states */
.ghl-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px; margin: 8px 0 25px; padding: 38px 24px; text-align: center; border: 1px dashed var(--ghl-border-strong); border-radius: 17px; background: color-mix(in srgb, var(--ghl-layer1) 55%, transparent); }
.ghl-state-icon { display: grid; place-items: center; width: 46px; height: 46px; margin-bottom: 2px; border: 1px solid var(--ghl-border); border-radius: 14px; background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); }
.ghl-state--error .ghl-state-icon { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b84a4a) 22%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b84a4a) 10%, transparent); color: var(--dsw-alias-state-error-primary, #b84a4a); }
.ghl-state h3 { margin: 0; color: var(--ghl-text); font-size: 15px; font-weight: 650; line-height: 1.5; letter-spacing: -0.01em; }
.ghl-state p { max-width: 480px; margin: 0; color: var(--ghl-muted); font-size: 12.5px; line-height: 1.75; overflow-wrap: anywhere; }
.ghl-state .ghl-btn { margin-top: 5px; }
.ghl-state--compact { margin: 0; padding: 22px 14px; border: none; background: transparent; }
.ghl-state--compact .ghl-state-icon { width: 38px; height: 38px; border-radius: 12px; }

/* Search view */
.ghl-view-head { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 15px 20px; margin-bottom: 19px; }
.ghl-view-heading { flex: 1 1 280px; min-width: 0; }
.ghl-view-title { margin: 0 0 7px; color: var(--ghl-text); font-size: clamp(21px, 2.55cqw, 28px); font-weight: 650; line-height: 1.38; letter-spacing: -0.022em; overflow-wrap: anywhere; text-wrap: balance; }
.ghl-view-sub { margin: 0; min-height: 1.5em; color: var(--ghl-muted); font-size: 12px; line-height: 1.6; }
.ghl-select-wrap { position: relative; display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; color: var(--ghl-muted); font-size: 12px; line-height: 1.4; }
.ghl-select-label { white-space: nowrap; }
.ghl-select { height: 34px; padding: 0 30px 0 11px; border: 1px solid var(--ghl-border-strong); border-radius: 9px; outline: none; background: var(--ghl-layer1); color: var(--ghl-text); font-size: 12px; line-height: 1.4; cursor: pointer; appearance: none; -webkit-appearance: none; }
.ghl-select option { background: var(--ghl-layer1); color: var(--ghl-text); }
.ghl-select:hover { border-color: var(--ghl-accent-line); }
.ghl-select-chevron { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); color: var(--ghl-muted); pointer-events: none; }
.ghl-pagination { display: flex; align-items: center; justify-content: center; gap: 11px; margin-top: 24px; }
.ghl-page-count { min-width: 38px; color: var(--ghl-muted); font-size: 11.5px; line-height: 1.5; text-align: center; letter-spacing: 0.06em; }

/* Repo view */
.ghl-repo-layout { display: grid; grid-template-columns: minmax(0, 1fr) 272px; align-items: start; gap: 25px; }
.ghl-repo-main { min-width: 0; }
.ghl-repo-head { display: flex; align-items: flex-start; gap: 14px; padding-bottom: 21px; border-bottom: 1px solid var(--ghl-border); }
.ghl-repo-heading { flex: 1; min-width: 0; }
.ghl-repo-heading .ghl-eyebrow { margin-bottom: 6px; font-size: 10px; }
.ghl-repo-name { margin: 0 0 9px; color: var(--ghl-text); font-family: var(--ghl-mono); font-size: clamp(21px, 2.45cqw, 29px); font-weight: 650; line-height: 1.3; letter-spacing: -0.035em; overflow-wrap: anywhere; }
.ghl-repo-owner { color: var(--ghl-muted); font-weight: 500; }
.ghl-repo-slash { padding: 0 0.16em; color: var(--ghl-muted); opacity: 0.52; font-weight: 500; }
.ghl-badge-row { display: flex; flex-wrap: wrap; gap: 6px; margin: -1px 0 10px; }
.ghl-repo-desc { max-width: 720px; margin: 0 0 14px; color: var(--ghl-muted); font-size: 13.5px; line-height: 1.8; overflow-wrap: anywhere; }
.ghl-repo-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ghl-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 20px 0 17px; overflow: hidden; border: 1px solid var(--ghl-border); border-radius: 14px; background: color-mix(in srgb, var(--ghl-layer1) 82%, transparent); }
.ghl-stat { min-width: 0; padding: 12px 14px 11px; border-right: 1px solid var(--ghl-border); }
.ghl-stat:last-child { border-right: none; }
.ghl-stat-label { display: flex; align-items: center; gap: 5px; margin: 0 0 3px; overflow: hidden; color: var(--ghl-muted); font-size: 10px; font-weight: 600; letter-spacing: 0.075em; line-height: 1.5; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
.ghl-stat-value { display: block; overflow: hidden; color: var(--ghl-text); font-size: 19px; font-weight: 650; line-height: 1.3; letter-spacing: -0.025em; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ghl-tabs { display: flex; gap: 4px; margin: 0 0 18px; overflow-x: auto; border-bottom: 1px solid var(--ghl-border); scrollbar-width: none; }
.ghl-tabs::-webkit-scrollbar { display: none; }
.ghl-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 9px 11px 10px; border-bottom: 2px solid transparent; border-radius: 7px 7px 0 0; color: var(--ghl-muted); font-size: 12.5px; line-height: 1.5; white-space: nowrap; transition: color 0.15s, background 0.15s, border-color 0.15s; }
.ghl-tab:hover { color: var(--ghl-text); background: var(--ghl-accent-soft); }
.ghl-tab.is-active { border-bottom-color: var(--ghl-accent); color: var(--ghl-accent-ink); font-weight: 650; }

/* Repository details card */
.ghl-repo-aside { position: sticky; top: 0; min-width: 0; }
.ghl-info-card { padding: 17px 16px 15px; border: 1px solid var(--ghl-border); border-radius: 16px; background: color-mix(in srgb, var(--ghl-layer1) 80%, transparent); box-shadow: 0 1px 2px rgba(15, 23, 42, 0.018); }
.ghl-info-title { margin: 0 0 13px; color: var(--ghl-text); font-size: 13px; font-weight: 650; line-height: 1.5; letter-spacing: -0.008em; }
.ghl-info-list { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; }
.ghl-info-row { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ghl-info-row dt { display: flex; align-items: center; gap: 6px; margin: 0; color: var(--ghl-muted); font-size: 11px; line-height: 1.55; }
.ghl-info-row dd { margin: 0; padding-left: 20px; color: color-mix(in srgb, var(--ghl-text) 88%, var(--ghl-muted)); font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.ghl-info-topics { display: flex; flex-direction: column; gap: 7px; margin-top: 13px; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--ghl-border) 72%, transparent); }
.ghl-info-label { color: var(--ghl-muted); font-size: 11px; line-height: 1.5; }
.ghl-topic-cloud { display: flex; flex-wrap: wrap; gap: 5px; }
.ghl-topic-cloud .ghl-tag { max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
.ghl-info-empty { color: var(--ghl-muted); font-size: 11.5px; opacity: 0.8; }
.ghl-aside-link { display: flex; align-items: center; gap: 6px; margin-top: 13px; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--ghl-border) 72%, transparent); color: var(--ghl-accent-ink); font-size: 11.5px; font-weight: 550; line-height: 1.5; }
.ghl-aside-link span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ghl-aside-link:hover span { text-decoration: underline; text-underline-offset: 3px; }

/* README */
.ghl-readme { overflow: hidden; border: 1px solid var(--ghl-border); border-radius: 16px; background: color-mix(in srgb, var(--ghl-layer1) 90%, transparent); box-shadow: 0 1px 2px rgba(15, 23, 42, 0.018); }
.ghl-readme-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; padding: 10px 15px; border-bottom: 1px solid var(--ghl-border); background: color-mix(in srgb, var(--ghl-layer2) 40%, transparent); color: var(--ghl-muted); font-size: 11.5px; line-height: 1.5; }
.ghl-readme-heading { display: inline-flex; align-items: center; gap: 7px; color: var(--ghl-muted); }
.ghl-readme-heading strong { color: var(--ghl-text); font-weight: 600; letter-spacing: 0.015em; }
.ghl-readme-open { display: inline-flex; align-items: center; gap: 4px; color: var(--ghl-accent-ink); font-size: 11.5px; font-weight: 500; }
.ghl-readme-open:hover { text-decoration: underline; text-underline-offset: 3px; }
.ghl-readme-body { min-height: 160px; padding: 21px 24px 24px; overflow-wrap: anywhere; }
.ghl-readme-loading { display: flex; align-items: center; justify-content: center; gap: 9px; padding: 30px 0; color: var(--ghl-muted); font-size: 12.5px; }
.ghl-readme-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 14px; padding: 10px 16px; border-top: 1px solid var(--ghl-border); color: var(--ghl-muted); font-size: 11px; line-height: 1.6; }
.ghl-readme-truncated { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #b78731) 76%, var(--ghl-text)); }
.ghl-spinner { display: inline-block; width: 16px; height: 16px; flex-shrink: 0; border: 2px solid color-mix(in srgb, var(--ghl-accent) 22%, transparent); border-top-color: var(--ghl-accent); border-radius: 50%; animation: ghl-spin 0.8s linear infinite; }

/* README typography */
.ghl-md { color: color-mix(in srgb, var(--ghl-text) 92%, var(--ghl-muted)); font-size: 13px; line-height: 1.78; }
.ghl-md > :first-child { margin-top: 0; }
.ghl-md > :last-child { margin-bottom: 0; }
.ghl-md-heading { margin: 23px 0 10px; color: var(--ghl-text); font-weight: 650; line-height: 1.42; letter-spacing: -0.012em; overflow-wrap: anywhere; }
.ghl-md-h1 { margin-top: 0; padding-bottom: 9px; border-bottom: 1px solid var(--ghl-border); font-size: 22px; letter-spacing: -0.022em; }
.ghl-md-h2 { padding-bottom: 6px; border-bottom: 1px solid color-mix(in srgb, var(--ghl-border) 68%, transparent); font-size: 17px; }
.ghl-md-h3 { margin-top: 19px; font-size: 14.5px; }
.ghl-md-h4 { margin-top: 16px; font-size: 13px; }
.ghl-md-p { margin: 0 0 12px; overflow-wrap: anywhere; }
.ghl-md-link { color: var(--ghl-accent-ink); font-weight: 500; text-decoration: underline; text-decoration-color: var(--ghl-accent-line); text-underline-offset: 2.5px; transition: color 0.15s; }
.ghl-md-link:hover { color: var(--ghl-accent); text-decoration-color: currentColor; }
.ghl-md-link-mark { display: inline-block; margin-left: 2px; font-size: 9.5px; font-weight: 500; opacity: 0.52; text-decoration: none; transform: translateY(-1px); }
.ghl-md-code-inline { padding: 1px 5px; border: 1px solid color-mix(in srgb, var(--ghl-border) 80%, transparent); border-radius: 5px; background: color-mix(in srgb, var(--ghl-layer2) 78%, transparent); color: var(--ghl-text); font-family: var(--ghl-mono); font-size: 0.88em; overflow-wrap: anywhere; }
.ghl-md-strong { color: var(--ghl-text); font-weight: 650; }
.ghl-md-del { opacity: 0.65; }
.ghl-md-pre { max-width: 100%; margin: 0 0 14px; padding: 13px 15px; overflow-x: auto; border: 1px solid color-mix(in srgb, var(--ghl-border) 84%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--ghl-layer2) 72%, var(--ghl-base)); color: color-mix(in srgb, var(--ghl-text) 91%, var(--ghl-muted)); font-family: var(--ghl-mono); font-size: 11.5px; line-height: 1.7; tab-size: 2; scrollbar-width: thin; }
.ghl-md-pre code { padding: 0; border: none; background: transparent; color: inherit; font: inherit; white-space: pre; overflow-wrap: normal; }
.ghl-md-ul { display: block; margin: 0 0 12px; padding-left: 21px; list-style: disc outside; }
.ghl-md-ol { display: block; margin: 0 0 12px; padding-left: 23px; list-style: decimal outside; }
.ghl-md-ul > li, .ghl-md-ol > li { margin: 3px 0; padding-left: 1px; overflow-wrap: anywhere; }
.ghl-md-ul > li::marker { color: var(--ghl-accent); }
.ghl-md-ol > li::marker { color: var(--ghl-muted); font-family: var(--ghl-mono); font-size: 0.9em; }
.ghl-md-quote { display: block; margin: 0 0 13px; padding: 2px 0 2px 13px; border-left: 3px solid var(--ghl-accent-line); color: var(--ghl-muted); }
.ghl-md-quote p:last-child { margin-bottom: 0; }
.ghl-md-hr { height: 1px; margin: 20px 0; border: none; background: var(--ghl-border); }
.ghl-md-table-wrap { max-width: 100%; margin: 0 0 14px; overflow-x: auto; border: 1px solid var(--ghl-border); border-radius: 10px; scrollbar-width: thin; }
.ghl-md-table { width: 100%; border-collapse: collapse; font-size: 11.5px; line-height: 1.62; }
.ghl-md-table th { background: color-mix(in srgb, var(--ghl-layer2) 75%, transparent); color: var(--ghl-text); font-weight: 650; text-align: left; }
.ghl-md-table th, .ghl-md-table td { min-width: 84px; padding: 8px 11px; border-bottom: 1px solid var(--ghl-border); vertical-align: top; overflow-wrap: anywhere; }
.ghl-md-table tr:last-child td { border-bottom: none; }

/* Issues + pull requests */
.ghl-list-head { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 11px 14px; margin-bottom: 13px; }
.ghl-list-title { margin: 0 0 2px; color: var(--ghl-text); font-size: 16.5px; font-weight: 650; line-height: 1.4; letter-spacing: -0.012em; }
.ghl-list-sub { margin: 0; color: var(--ghl-muted); font-size: 12px; line-height: 1.65; }
.ghl-seg { display: inline-flex; gap: 2px; flex-shrink: 0; padding: 3px; border: 1px solid var(--ghl-border); border-radius: 10px; background: color-mix(in srgb, var(--ghl-layer2) 80%, transparent); }
.ghl-seg-btn { min-height: 26px; padding: 3px 12px; border-radius: 7px; color: var(--ghl-muted); font-size: 11.5px; line-height: 1.5; white-space: nowrap; transition: color 0.15s, background 0.15s, box-shadow 0.15s; }
.ghl-seg-btn:hover { color: var(--ghl-text); }
.ghl-seg-btn.is-active { background: var(--ghl-layer1); color: var(--ghl-text); font-weight: 600; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1), 0 0 0 1px color-mix(in srgb, var(--ghl-border) 62%, transparent); }
.ghl-issue-list { overflow: hidden; margin: 0; padding: 0; border: 1px solid var(--ghl-border); border-radius: 15px; background: color-mix(in srgb, var(--ghl-layer1) 78%, transparent); list-style: none; }
.ghl-issue { display: flex; align-items: flex-start; gap: 11px; padding: 13px 13px 13px 14px; border-bottom: 1px solid var(--ghl-border); transition: background 0.15s; }
.ghl-issue:last-child { border-bottom: none; }
.ghl-issue:hover { background: color-mix(in srgb, var(--ghl-accent) 4.5%, transparent); }
.ghl-issue-state { display: grid; place-items: center; width: 26px; height: 26px; flex-shrink: 0; margin-top: 1px; border-radius: 8px; background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); }
.ghl-issue-state.is-pull.is-merged { background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 11%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 70%, var(--ghl-text)); }
.ghl-issue-body { flex: 1; min-width: 0; }
.ghl-issue-head { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px 8px; margin-bottom: 5px; }
.ghl-issue-title { color: var(--ghl-text); font-size: 13px; font-weight: 600; line-height: 1.55; letter-spacing: -0.003em; overflow-wrap: anywhere; }
a.ghl-issue-title:hover { color: var(--ghl-accent-ink); text-decoration: underline; text-underline-offset: 3px; }
.ghl-issue-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; color: var(--ghl-muted); font-size: 11px; line-height: 1.65; }
.ghl-issue-number { color: var(--ghl-muted); font-family: var(--ghl-mono); font-size: 10.5px; opacity: 0.9; }
.ghl-issue-author { color: color-mix(in srgb, var(--ghl-text) 66%, var(--ghl-muted)); font-weight: 500; }
.ghl-issue-updated { white-space: nowrap; }
.ghl-label-row { display: inline-flex; flex-wrap: wrap; gap: 4px; }
.ghl-label { --ghl-label-color: var(--ghl-accent); display: inline-flex; align-items: center; padding: 1px 7px; border: 1px solid color-mix(in srgb, var(--ghl-label-color) 32%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--ghl-label-color) 11%, transparent); color: color-mix(in srgb, var(--ghl-label-color) 52%, var(--ghl-text)); font-size: 10px; line-height: 1.6; white-space: nowrap; }
.ghl-issue-side { display: flex; align-items: center; gap: 8px; flex-shrink: 0; padding-top: 1px; color: var(--ghl-muted); font-size: 11px; }
.ghl-issue-comments { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ghl-issue-open { display: grid; place-items: center; width: 25px; height: 25px; flex-shrink: 0; border-radius: 7px; color: var(--ghl-muted); opacity: 0.72; transition: opacity 0.15s, color 0.15s, background 0.15s; }
.ghl-issue-open:hover { opacity: 1; color: var(--ghl-accent-ink); background: var(--ghl-accent-soft); }
.ghl-branch-line { display: none; align-items: center; gap: 4px; max-width: 190px; padding: 2px 7px; overflow: hidden; border-radius: 6px; background: color-mix(in srgb, var(--ghl-layer2) 72%, transparent); color: var(--ghl-muted); font-family: var(--ghl-mono); font-size: 10px; line-height: 1.6; text-overflow: ellipsis; white-space: nowrap; }

/* Skeleton loading */
.ghl-grid--skeleton { margin-bottom: 28px; }
.ghl-skel-card { display: flex; flex-direction: column; gap: 10px; min-height: 187px; padding: 17px; border: 1px solid var(--ghl-border); border-radius: 16px; background: var(--ghl-layer1); }
.ghl-skel-row { display: flex; align-items: center; gap: 10px; margin-bottom: 3px; }
.ghl-skel-stack { display: flex; flex: 1; flex-direction: column; gap: 7px; min-width: 0; }
.ghl-skel, .ghl-skel-stack i { display: block; flex-shrink: 0; }
.ghl-skel {
  height: 11px;
  border-radius: 999px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--ghl-text) 7.5%, transparent) 25%, color-mix(in srgb, var(--ghl-text) 13%, transparent) 37%, color-mix(in srgb, var(--ghl-text) 7.5%, transparent) 63%);
  background-size: 400% 100%;
  animation: ghl-shimmer 1.7s ease infinite;
}
.ghl-skel--avatar { width: 38px; height: 38px; border-radius: 11px; }
.ghl-skel--short { width: 37%; }
.ghl-skel--medium { width: 63%; }
.ghl-skel--wide { width: 92%; }
.ghl-skel--line { width: 100%; height: 10px; }
.ghl-skel--pill { width: 31%; height: 20px; margin-top: 3px; }
.ghl-skel--tiny { width: 58px; height: 10px; }
.ghl-skel--tiny2 { width: 28px; height: 10px; }
.ghl-skel-foot { display: flex; justify-content: space-between; gap: 10px; margin-top: auto; padding-top: 12px; border-top: 1px solid var(--ghl-border); }
.ghl-repo-skeleton { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-bottom: 22px; padding-bottom: 24px; border-bottom: 1px solid var(--ghl-border); }
.ghl-skel--bigavatar { width: 54px; height: 54px; border-radius: 15px; }
.ghl-skel--title { width: min(280px, 70vw); height: 23px; border-radius: 7px; }
.ghl-list-skeleton { overflow: hidden; border: 1px solid var(--ghl-border); border-radius: 15px; background: var(--ghl-layer1); }
.ghl-skel-issue { display: flex; align-items: center; gap: 12px; padding: 15px; border-bottom: 1px solid var(--ghl-border); }
.ghl-skel-issue:last-child { border-bottom: none; }
.ghl-skel--round { width: 26px; height: 26px; border-radius: 8px; }

/* My repositories */
.ghl-page--mine { padding-top: 28px; }
.ghl-mine-hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 26px;
  margin-bottom: 25px;
  padding: 26px 30px;
  overflow: hidden;
  border: 1px solid var(--ghl-border);
  border-radius: 22px;
  background:
    radial-gradient(120% 160% at 95% 10%, color-mix(in srgb, var(--ghl-accent) 13%, transparent), transparent 58%),
    linear-gradient(135deg, color-mix(in srgb, var(--ghl-accent-soft) 45%, var(--ghl-layer1)), var(--ghl-layer1) 67%);
  box-shadow: var(--ghl-shadow);
}
.ghl-mine-hero::after {
  content: "";
  position: absolute;
  right: -54px;
  top: -88px;
  width: 250px;
  height: 250px;
  border: 1px solid var(--ghl-accent-line);
  border-radius: 50%;
  box-shadow: 0 0 0 28px color-mix(in srgb, var(--ghl-accent) 4%, transparent), 0 0 0 56px color-mix(in srgb, var(--ghl-accent) 2.5%, transparent);
  opacity: 0.8;
  pointer-events: none;
}
.ghl-mine-hero-copy { position: relative; z-index: 1; min-width: 0; max-width: 600px; }
.ghl-mine-hero h1 {
  margin: 0 0 10px;
  color: var(--ghl-text);
  font-family: var(--ghl-serif);
  font-size: clamp(28px, 2.4vw, 36px);
  font-weight: 650;
  line-height: 1.24;
  letter-spacing: -0.035em;
}
.ghl-mine-hero h1 em { font-style: normal; color: var(--ghl-accent-ink); }
.ghl-mine-hero .ghl-lede { margin: 0 0 15px; max-width: 500px; color: var(--ghl-muted); font-size: 13px; line-height: 1.8; }
.ghl-mine-explore { margin-left: 0; padding: 0; font-size: 11.5px; }
.ghl-mine-stats {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(86px, auto));
  flex-shrink: 0;
  border: 1px solid color-mix(in srgb, var(--ghl-border) 88%, transparent);
  border-radius: 15px;
  background: color-mix(in srgb, var(--ghl-layer1) 82%, transparent);
  box-shadow: 0 10px 28px -23px rgba(15, 23, 42, 0.35);
}
.ghl-mine-stat { padding: 13px 17px; border-left: 1px solid var(--ghl-border); }
.ghl-mine-stat:first-child { border-left: none; }
.ghl-mine-stat strong {
  display: block;
  color: var(--ghl-text);
  font-family: var(--ghl-serif);
  font-size: 25px;
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.ghl-mine-stat span { display: block; margin-top: 4px; color: var(--ghl-muted); font-size: 10.5px; line-height: 1.45; white-space: nowrap; }
.ghl-mine-stat.is-warm strong { color: color-mix(in srgb, #e7a440 55%, var(--ghl-text)); }
.ghl-mine-card .ghl-card-desc { -webkit-line-clamp: 2; }
.ghl-mine-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin: 0 0 10px; color: var(--ghl-muted); font-size: 10.5px; line-height: 1.5; }
.ghl-visibility {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border: 1px solid var(--ghl-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--ghl-layer2) 60%, transparent);
  color: var(--ghl-muted);
  font-size: 10px;
  font-weight: 550;
  line-height: 1.65;
  white-space: nowrap;
}
.ghl-visibility.is-private { border-color: var(--ghl-accent-line); background: var(--ghl-accent-soft); color: var(--ghl-accent-ink); }
.ghl-mine-pushed { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.ghl-issue-summary {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: 0 0 12px;
  padding: 9px 10px;
  border: 1px solid var(--ghl-border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--ghl-layer2) 48%, transparent);
}
.ghl-issue-summary-icon {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 8px;
  color: var(--ghl-muted);
}
.ghl-issue-summary.is-attention { border-color: color-mix(in srgb, #e7a440 32%, var(--ghl-border)); background: color-mix(in srgb, #e7a440 8%, var(--ghl-layer1)); }
.ghl-issue-summary.is-attention .ghl-issue-summary-icon { background: color-mix(in srgb, #e7a440 15%, transparent); color: color-mix(in srgb, #e7a440 58%, var(--ghl-text)); }
.ghl-issue-summary.is-clear .ghl-issue-summary-icon { background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 12%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2d9d62) 72%, var(--ghl-text)); }
.ghl-issue-summary.is-unavailable .ghl-issue-summary-icon { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b84a4a) 10%, transparent); color: var(--dsw-alias-state-error-primary, #b84a4a); }
.ghl-issue-summary-body { min-width: 0; flex: 1; }
.ghl-issue-summary-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 8px; }
.ghl-issue-summary-head strong { color: var(--ghl-text); font-size: 11.5px; font-weight: 650; line-height: 1.6; }
.ghl-issue-summary.is-attention .ghl-issue-summary-head strong { color: color-mix(in srgb, #e7a440 46%, var(--ghl-text)); }
.ghl-issue-link { display: inline-flex; align-items: center; gap: 2px; color: var(--ghl-accent-ink); font-size: 10.5px; font-weight: 600; }
.ghl-issue-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.ghl-mine-issue-titles { display: flex; flex-direction: column; gap: 2px; margin: 5px 0 0; list-style: none; }
.ghl-mine-issue-titles li { min-width: 0; }
.ghl-mine-issue-titles a, .ghl-mine-issue-titles span { display: block; overflow: hidden; color: var(--ghl-muted); font-size: 11px; line-height: 1.55; text-overflow: ellipsis; white-space: nowrap; }
.ghl-mine-issue-titles a:hover { color: var(--ghl-accent-ink); }
.ghl-issue-hint { display: block; margin-top: 3px; color: var(--ghl-muted); font-size: 10.5px; line-height: 1.55; }

/* Motion + responsive container queries */
@keyframes ghl-spin { to { transform: rotate(360deg); } }
@keyframes ghl-shimmer { 0% { background-position: 100% 0; } 100% { background-position: 0 0; } }
@keyframes ghl-reveal { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@container ghl (min-width: 1100px) {
  .ghl-branch-line { display: inline-flex; }
}
@container ghl (max-width: 1000px) {
  .ghl-header { gap: 12px; padding: 12px 22px; }
  .ghl-page { padding-left: 23px; padding-right: 23px; }
  .ghl-status-pill { max-width: 155px; }
  .ghl-hero { padding-left: 28px; grid-template-columns: minmax(0, 1fr) 265px; }
}
@container ghl (max-width: 850px) {
  .ghl-hero-art { display: none; }
  .ghl-hero { grid-template-columns: minmax(0, 1fr); padding: 28px 28px 28px; }
  .ghl-repo-layout { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .ghl-repo-aside { position: static; order: 2; }
  .ghl-repo-main { order: 1; }
  .ghl-info-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 20px; }
  .ghl-info-card { padding: 16px; }
  .ghl-info-topics { margin-top: 12px; }
  .ghl-aside-link { margin-top: 12px; }
}
@container ghl (max-width: 720px) {
  .ghl-header { flex-wrap: wrap; gap: 9px 10px; padding: 11px 18px 12px; }
  .ghl-brand-name { font-size: 13.5px; }
  .ghl-header-actions { margin-left: auto; }
  .ghl-search { order: 3; flex-basis: 100%; max-width: none; height: 38px; }
  .ghl-page { padding: 23px 18px 38px; }
  .ghl-grid { grid-template-columns: repeat(auto-fill, minmax(245px, 1fr)); }
  .ghl-section-head { align-items: center; }
  .ghl-section-hint { display: none; }
  .ghl-status-pill { max-width: 175px; }
  .ghl-repo-head { gap: 12px; }
  .ghl-repo-head .ghl-mono--lg { width: 46px; height: 46px; border-radius: 13px; font-size: 18px; }
  .ghl-readme-body { padding: 18px 17px 20px; }
  .ghl-branch-line { display: none; }
  .ghl-footnote { font-size: 10px; }
}
@container ghl (max-width: 520px) {
  .ghl-brand-name { display: none; }
  .ghl-status-pill { max-width: 148px; padding-right: 9px; }
  .ghl-page { padding: 20px 14px 32px; }
  .ghl-hero { padding: 23px 20px; border-radius: 18px; margin-bottom: 24px; }
  .ghl-hero h1 { font-size: 30px; }
  .ghl-grid { grid-template-columns: 1fr; }
  .ghl-section-head { flex-wrap: wrap; gap: 5px 12px; }
  .ghl-link-btn { margin-left: 42px; }
  .ghl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ghl-stat:nth-child(2n) { border-right: none; }
  .ghl-stat:nth-child(-n + 2) { border-bottom: 1px solid var(--ghl-border); }
  .ghl-repo-head { flex-direction: column; gap: 10px; }
  .ghl-issue-side { flex-direction: column; gap: 5px; align-items: flex-end; }
  .ghl-info-list { grid-template-columns: 1fr; }
  .ghl-readme-opening span { display: none; }
  .ghl-readme-head { align-items: flex-start; flex-direction: column; }
  .ghl-readme-heading { padding-top: 2px; }
  .ghl-readme-open { padding-left: 22px; }
  .ghl-view-head { align-items: flex-start; flex-direction: column; gap: 11px; }
  .ghl-md-table { font-size: 11px; }
}
@container ghl (max-width: 960px) {
  .ghl-mine-hero { align-items: stretch; flex-direction: column; gap: 19px; }
  .ghl-mine-stats { width: 100%; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ghl-mine-stat { padding: 12px 16px; }
}
@container ghl (max-width: 520px) {
  .ghl-mine-hero { margin-bottom: 21px; padding: 22px 19px; border-radius: 18px; }
  .ghl-mine-hero h1 { font-size: 28px; }
  .ghl-mine-hero .ghl-lede { font-size: 12.5px; }
  .ghl-mine-explore { margin-left: 0; }
  .ghl-mine-stat { padding: 10px 11px; }
  .ghl-mine-stat strong { font-size: 22px; }
  .ghl-mine-stat span { font-size: 9.5px; white-space: normal; }
}
@media (prefers-reduced-motion: reduce) {
  .ghl-root *, .ghl-root *::before, .ghl-root *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }
}
`;

    function apply(ctx) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'github-console-left: locale');
      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'github-console-left',
        order: 31,
        label: () => t('entry.label'),
        locale: NS,
      }, SidebarGlyph)), 'github-console-left: sidebar entry');
      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'github-console-left',
        locale: NS,
        inject: () => ({}),
      }, () => h(GitHubConsole, { t, getLocale: () => (ctx.locale.getLocale ? ctx.locale.getLocale() : null) }))), 'github-console-left: main panel');
    }

    return {
      inject: ['slots', 'locale'],
      apply,
      __test: {
        GH: { ZH, EN, CSS }, apply,
        GitHubConsole, MineView, MineRepoCard, MineHero, DiscoverView, SearchView, RepoView, IssuesPanel, ReadmePanel, IssueRow,
        MiniMarkdown, StatePanel, SkeletonGrid, SidebarGlyph, RepoCard, BrandMark, HeroConstellation,
        parseMarkdownBlocks, renderInline, relativeTime, localeTagOf, safeHref, formatSize, compactNumber,
      },
    };
  },
});

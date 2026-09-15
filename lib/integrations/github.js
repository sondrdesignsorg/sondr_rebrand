import { repoWebUrl } from './normalize';

const API_BASE = 'https://api.github.com';

function headers() {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  };
}

export function githubConfigured() {
  return !!process.env.GITHUB_TOKEN;
}

function resolveRepo(repo) {
  if (!repo) return null;
  const parts = repo.split('/').filter(Boolean);
  if (parts.length === 1) {
    const owner = process.env.GITHUB_OWNER?.trim();
    if (!owner) return null;
    return `${owner}/${parts[0]}`;
  }
  return `${parts[0]}/${parts[1]}`;
}

async function ghGet(path, params = {}) {
  const url = new URL(`${API_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value != null) url.searchParams.set(key, String(value));
  }
  const res = await fetch(url, { headers: headers(), next: { revalidate: 0 }, cache: 'no-store' });
  if (res.status === 401 || res.status === 403) {
    throw new Error('GitHub token is missing or has insufficient permissions');
  }
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  return res.json();
}

export async function fetchRepoState(repo) {
  const full = resolveRepo(repo);
  if (!full) return null;
  const [info, openPrs] = await Promise.all([
    ghGet(`/repos/${full}`).catch(err => ({ error: err.message })),
    ghGet(`/repos/${full}/pulls`, { state: 'open', per_page: 10, sort: 'updated', direction: 'desc' })
      .catch(err => ({ error: err.message })),
  ]);
  const prs = (Array.isArray(openPrs) ? openPrs : []).map(pr => ({
    number: pr.number,
    title: pr.title,
    author: pr.user?.login || 'unknown',
    state: pr.state,
    draft: !!pr.draft,
    mergeable: pr.mergeable,
    createdAt: pr.created_at,
    updatedAt: pr.updated_at,
    additions: pr.additions,
    deletions: pr.deletions,
    url: pr.html_url,
    headRef: pr.head?.ref,
  }));
  return {
    fullName: full,
    webUrl: repoWebUrl(full),
    defaultBranch: info.default_branch || null,
    private: typeof info.private === 'boolean' ? info.private : null,
    pushedAt: info.pushed_at || null,
    error: openPrs.error || info.error || null,
    openPullRequests: prs,
    openPrCount: prs.length,
  };
}

import { normalizeVercelId } from './normalize';

const API_BASE = 'https://api.vercel.com';

function headers() {
  return {
    Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
  };
}

function teamParam() {
  return process.env.VERCEL_TEAM_ID ? `teamId=${encodeURIComponent(process.env.VERCEL_TEAM_ID)}` : '';
}

export function vercelConfigured() {
  return !!process.env.VERCEL_TOKEN;
}

async function vcGet(path) {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${API_BASE}${path}${teamParam() ? `${sep}${teamParam()}` : ''}`;
  const res = await fetch(url, { headers: headers(), next: { revalidate: 0 }, cache: 'no-store' });
  if (res.status === 401 || res.status === 403) {
    throw new Error('Vercel token is missing or has insufficient permissions');
  }
  if (!res.ok) throw new Error(`Vercel ${res.status} for ${path}`);
  return res.json();
}

function ageOf(iso) {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return null;
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export async function fetchVercelState(projectIdRaw) {
  const projectId = normalizeVercelId(projectIdRaw);
  if (!projectId) return null;

  const [deploys, project] = await Promise.all([
    vcGet(`/v6/deployments?projectId=${projectId}&limit=20`)
      .catch(err => ({ error: err.message, deployments: [] })),
    vcGet(`/v9/projects/${projectId}`).catch(err => ({ error: err.message })),
  ]);

  const deployments = (deploys.deployments || []).map(d => ({
    uid: d.uid,
    url: d.url ? `https://${d.url}` : null,
    state: d.state,
    target: d.target,
    createdAt: d.createdAt,
    readyAt: d.readyAt,
    age: ageOf(d.createdAt),
    branch: d.meta?.githubCommitRef || null,
    commitSha: d.meta?.githubCommitSha || null,
    commitMessage: d.meta?.githubCommitMessage || null,
    creator: d.creator?.username || null,
  }));

  const latest = deployments[0] || null;
  const production = deployments.find(d => d.target === 'production' && d.state === 'READY') || null;
  const teamSlug = process.env.VERCEL_TEAM_SLUG?.trim() || '';

  return {
    projectId,
    name: project.name || null,
    webUrl: teamSlug
      ? `https://vercel.com/${teamSlug}/projects/${projectId}`
      : `https://vercel.com/projects/${projectId}`,
    latestDeployment: latest,
    productionUrl: production?.url || null,
    deployments: deployments.slice(0, 8),
    error: deploys.error || project.error || null,
  };
}

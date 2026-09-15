import { getKvClient } from '@/lib/store';
import { getAllProjects } from '@/lib/projects';
import { fetchRepoState, githubConfigured } from './github';
import { fetchVercelState, vercelConfigured } from './vercel';
import { checkSiteHealth } from './health';

const SNAPSHOT_KEY = 'integrations:snapshot';
const LOCK_KEY = 'integrations:lock';
const LOCK_TTL_SECONDS = 300;
const HEALTH_STALENESS_MS = 60 * 60 * 1000;

const memory = { snapshot: null, lockUntil: 0 };

async function readStored() {
  const kv = await getKvClient();
  if (!kv) return memory.snapshot;
  const raw = await kv.get(SNAPSHOT_KEY);
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}

async function writeStored(snapshot) {
  const kv = await getKvClient();
  if (!kv) {
    memory.snapshot = snapshot;
    return;
  }
  await kv.set(SNAPSHOT_KEY, JSON.stringify(snapshot));
}

async function tryAcquireLock() {
  const kv = await getKvClient();
  if (!kv) {
    const now = Date.now();
    if (memory.lockUntil > now) return false;
    memory.lockUntil = now + LOCK_TTL_SECONDS * 1000;
    return true;
  }
  const token = `${Date.now()}:${Math.random().toString(36).slice(2)}`;
  const ok = await kv.set(LOCK_KEY, token, { nx: true, ex: LOCK_TTL_SECONDS });
  return ok === 'OK' ? token : null;
}

async function releaseLock(token) {
  if (!token) return;
  const kv = await getKvClient();
  if (!kv) {
    memory.lockUntil = 0;
    return;
  }
  await kv.del(LOCK_KEY);
}

function defaultSnapshot() {
  return {
    projects: {},
    lastRun: null,
    lastError: null,
    config: {
      github: githubConfigured(),
      vercel: vercelConfigured(),
    },
  };
}

export async function getIntegrationSnapshot() {
  const snapshot = await readStored();
  return snapshot || defaultSnapshot();
}

export function integrationConfig() {
  return {
    github: githubConfigured(),
    vercel: vercelConfigured(),
    githubOwner: process.env.GITHUB_OWNER?.trim() || null,
    vercelTeamId: process.env.VERCEL_TEAM_ID?.trim() || null,
  };
}

export async function refreshIntegrationSnapshot({ forceHealth = false } = {}) {
  const lockToken = await tryAcquireLock();
  if (!lockToken) {
    return { skipped: true, reason: 'refresh already in progress' };
  }

  let previous = null;
  try {
    const projects = await getAllProjects();
    previous = await readStored();
    const prevProjects = previous?.projects || {};

    const results = await Promise.all(projects.map(async project => {
      const entry = {
        id: project.id,
        name: project.name,
        status: project.status,
        gitRepo: project.gitRepo || null,
        liveUrl: project.liveUrl || null,
        vercelProjectId: project.vercelProjectId || null,
        vercelProjectUrl: project.vercelProjectUrl || null,
        github: null,
        vercel: null,
        health: prevProjects[project.id]?.health || null,
        error: null,
        updatedAt: new Date().toISOString(),
      };

      const tasks = [];
      if (project.gitRepo && githubConfigured()) {
        tasks.push(fetchRepoState(project.gitRepo)
          .then(state => { entry.github = state; })
          .catch(err => { entry.error = `github: ${err.message}`; }));
      }
      if (project.vercelProjectId && vercelConfigured()) {
        tasks.push(fetchVercelState(project.vercelProjectId)
          .then(state => { entry.vercel = state; })
          .catch(err => { entry.error = entry.error ? `${entry.error}; vercel: ${err.message}` : `vercel: ${err.message}`; }));
      }
      if (project.liveUrl) {
        const lastHealth = prevProjects[project.id]?.health;
        const stale = !lastHealth?.updatedAt
          || Date.now() - new Date(lastHealth.updatedAt).getTime() > HEALTH_STALENESS_MS;
        if (forceHealth || stale) {
          tasks.push(checkSiteHealth(project.liveUrl)
            .then(health => { entry.health = health; })
            .catch(err => { entry.error = entry.error ? `${entry.error}; health: ${err.message}` : `health: ${err.message}`; }));
        }
      }
      await Promise.all(tasks);
      return entry;
    }));

    const snapshot = {
      ...defaultSnapshot(),
      projects: Object.fromEntries(results.map(r => [r.id, r])),
      lastRun: new Date().toISOString(),
    };
    await writeStored(snapshot);
    return { skipped: false, projectCount: results.length, snapshot };
  } catch (error) {
    const snapshot = {
      ...defaultSnapshot(),
      projects: previous?.projects || {},
      lastRun: new Date().toISOString(),
      lastError: error.message,
    };
    await writeStored(snapshot);
    throw error;
  } finally {
    await releaseLock(lockToken);
  }
}

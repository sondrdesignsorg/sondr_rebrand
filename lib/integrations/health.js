import { normalizeUrl } from './normalize';

const OBSERVATORY_BASE = 'https://http-observatory.security.mozilla.org/api/v2';
const PSI_BASE = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

const HEAT_BAD = [196, 26, 26];
const HEAT_MID = [212, 150, 28];
const HEAT_GOOD = [21, 122, 50];

export const HEAT_GRADIENT = `linear-gradient(90deg, rgb(${HEAT_BAD.join(',')}), rgb(${HEAT_MID.join(',')}) 50%, rgb(${HEAT_GOOD.join(',')}))`;

export function heatColor(score) {
  if (score == null) return 'rgba(0,0,0,0.25)';
  const t = Math.min(100, Math.max(0, score)) / 100;
  const [from, to] = t < 0.5 ? [HEAT_BAD, HEAT_MID] : [HEAT_MID, HEAT_GOOD];
  const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const rgb = [
    Math.round(from[0] + (to[0] - from[0]) * k),
    Math.round(from[1] + (to[1] - from[1]) * k),
    Math.round(from[2] + (to[2] - from[2]) * k),
  ];
  return `rgb(${rgb.join(',')})`;
}

export function heatBand(score) {
  if (score == null) return { label: 'n/a', color: 'rgba(0,0,0,0.25)' };
  const label = score >= 80 ? 'strong' : score >= 60 ? 'good' : score >= 40 ? 'fair' : 'poor';
  return { label, color: heatColor(score) };
}

function gradeScore(grade) {
  const map = {
    'A+': 100, A: 95, 'A-': 90,
    'B+': 88, B: 85, 'B-': 82,
    'C+': 78, C: 75, 'C-': 72,
    'D+': 68, D: 65, 'D-': 62,
    F: 40,
  };
  return map[grade] ?? null;
}

async function fetchWithTimeout(url, { timeout = 8000, headers = {}, method = 'GET' } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': 'sondr-admin/1.0', ...headers },
      method,
      signal: controller.signal,
      redirect: 'follow',
      cache: 'no-store',
    });
    return res;
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error(`timed out: ${url}`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

async function checkUrlOk(url, timeout = 8000) {
  const res = await fetchWithTimeout(url, { timeout });
  return { ok: res.ok, status: res.status };
}

// ---------------------------------------------------------------- security

function headerChecks(res) {
  const h = name => res.headers.get(name);
  const checks = [];
  const push = (label, pass, detail) => checks.push({ label, pass, detail: detail || '' });

  const hsts = h('strict-transport-security');
  push('HSTS enabled', !!hsts, hsts || 'header missing');
  const csp = h('content-security-policy');
  push('Content-Security-Policy', !!csp, csp ? 'present' : 'header missing');
  push('X-Frame-Options', !!h('x-frame-options'), h('x-frame-options') || 'header missing');
  push('X-Content-Type-Options', !!h('x-content-type-options'), h('x-content-type-options') || 'header missing');
  push('Referrer-Policy', !!h('referrer-policy'), h('referrer-policy') || 'header missing');
  push('Permissions-Policy', !!h('permissions-policy'), h('permissions-policy') || 'header missing');

  return checks;
}

function scoreLocalSecurity(checks) {
  const weights = {
    'HTTPS valid': 10,
    'HSTS enabled': 20,
    'Content-Security-Policy': 25,
    'X-Frame-Options': 15,
    'X-Content-Type-Options': 10,
    'Referrer-Policy': 10,
    'Permissions-Policy': 10,
  };
  let total = 0;
  let earned = 0;
  for (const check of checks) {
    const weight = weights[check.label] || 0;
    total += weight;
    if (check.pass) earned += weight;
  }
  return total ? Math.round((earned / total) * 100) : null;
}

async function runLocalSecurity(liveUrl) {
  const checks = [];
  let score = null;
  let httpsOk = false;
  try {
    const isHttps = liveUrl.startsWith('https://');
    httpsOk = isHttps && !!(await checkUrlOk(liveUrl, 12000)).ok;
    checks.push({ label: 'HTTPS valid', pass: !!httpsOk, detail: httpsOk ? 'TLS handshake ok' : 'failed or plain http' });
    const res = await fetchWithTimeout(liveUrl);
    checks.push(...headerChecks(res));
    score = scoreLocalSecurity(checks);
    if (score == null && checks.length) {
      const passed = checks.filter(c => c.pass).length;
      score = Math.round((passed / checks.length) * 100);
    }
  } catch (error) {
    checks.push({ label: 'Site reachable', pass: false, detail: error.message });
    score = 0;
  }
  return { score, grade: null, source: 'local', checks };
}

async function runObservatory(liveUrl) {
  const host = hostOf(liveUrl);
  if (!host) throw new Error('invalid url');

  const submit = await fetchWithTimeout(
    `${OBSERVATORY_BASE}/scan?host=${encodeURIComponent(host)}`,
    { method: 'POST', timeout: 15000 }
  );
  if (!submit.ok) throw new Error(`observatory submit ${submit.status}`);
  const { scan_id } = await submit.json();
  if (!scan_id) throw new Error('observatory did not return a scan id');

  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 3000));
    const poll = await fetchWithTimeout(
      `${OBSERVATORY_BASE}/getScanResults?scan=${encodeURIComponent(scan_id)}`,
      { timeout: 15000 }
    );
    if (!poll.ok) throw new Error(`observatory poll ${poll.status}`);
    const result = await poll.json();
    if (result.scan?.state === 'ABORTED') throw new Error('observatory scan aborted');
    if (result.scan?.state === 'FINISHED') {
      const grade = result.grade || null;
      const tests = result.tests || {};
      const checks = Object.entries(tests)
        .filter(([, t]) => t?.pass != null)
        .map(([key, t]) => ({
          label: key.replace(/-/g, ' '),
          pass: !!t.pass,
          detail: t.score_description || (t.pass ? 'passed' : 'failed'),
        }));
      const score = gradeScore(grade) ?? scoreLocalSecurity(checks);
      return { score, grade, source: 'observatory', checks };
    }
  }
  throw new Error('observatory scan timed out');
}

export async function checkSecurity(liveUrl) {
  try {
    return await runObservatory(liveUrl);
  } catch (error) {
    const local = await runLocalSecurity(liveUrl);
    local.detail = `observatory: ${error.message}`;
    return local;
  }
}

// ---------------------------------------------------------------- seo

async function runPageSpeed(liveUrl) {
  const params = new URLSearchParams({ url: liveUrl, strategy: 'mobile' });
  params.append('category', 'seo');
  params.append('category', 'performance');
  params.append('category', 'best-practices');
  if (process.env.PAGESPEED_API_KEY) params.set('key', process.env.PAGESPEED_API_KEY);
  const res = await fetchWithTimeout(`${PSI_BASE}?${params}`, { timeout: 120000 });
  if (!res.ok) throw new Error(`pagespeed ${res.status}`);
  const data = await res.json();
  const lighthouse = data.lighthouseResult;
  if (!lighthouse?.categories?.seo) throw new Error('pagespeed returned no seo category');

  const checks = [];
  for (const [key, cat] of Object.entries(lighthouse.categories)) {
    const audits = (cat.auditRefs || [])
      .map(ref => lighthouse.audits?.[ref.id])
      .filter(Boolean)
      .filter(audit => audit.score != null && audit.score < 1)
      .sort((a, b) => a.score - b.score)
      .slice(0, 4)
      .map(audit => ({
        label: audit.title || audit.id,
        pass: false,
        detail: audit.displayValue || '',
        group: key === 'best-practices' ? 'best practices' : key,
      }));
    checks.push(...audits);
  }

  return {
    score: Math.round(lighthouse.categories.seo.score * 100),
    performance: lighthouse.categories.performance ? Math.round(lighthouse.categories.performance.score * 100) : null,
    bestPractices: lighthouse.categories['best-practices'] ? Math.round(lighthouse.categories['best-practices'].score * 100) : null,
    source: 'pagespeed',
    checks,
  };
}

async function runLocalSeo(liveUrl) {
  const checks = [];
  try {
    const res = await fetchWithTimeout(liveUrl, { timeout: 12000 });
    const html = await res.text();

    const grab = re => {
      const match = html.match(re);
      return match ? match[1] : null;
    };
    const title = grab(/<title[^>]*>([^<]+)<\/title>/i);
    const description = grab(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
      || grab(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
    const canonical = grab(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    const viewport = grab(/<meta[^>]+name=["']viewport["'][^>]+content=["']([^"']+)["']/i);
    const ogTitle = grab(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
    const h1 = grab(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const h1Count = (html.match(/<h1[^>]*>/gi) || []).length;

    const robots = await checkUrlOk(`${liveUrl.replace(/\/$/, '')}/robots.txt`, 8000);
    const sitemap = await checkUrlOk(`${liveUrl.replace(/\/$/, '')}/sitemap.xml`, 8000);

    const titleLen = title ? title.trim().length : 0;
    checks.push({ label: 'Title tag', pass: titleLen > 0 && titleLen <= 70, detail: titleLen ? `${titleLen} chars` : 'missing' });
    checks.push({ label: 'Meta description', pass: !!description, detail: description ? 'present' : 'missing' });
    checks.push({ label: 'Canonical', pass: !!canonical, detail: canonical || 'missing' });
    checks.push({ label: 'Viewport', pass: !!viewport, detail: viewport || 'missing' });
    checks.push({ label: 'Open Graph', pass: !!ogTitle, detail: ogTitle || 'missing' });
    checks.push({ label: 'Single H1', pass: h1Count === 1, detail: h1Count === 1 ? (h1 || '').trim().slice(0, 40) : `${h1Count} found` });
    checks.push({ label: 'robots.txt', pass: robots.ok, detail: robots.ok ? 'reachable' : `status ${robots.status}` });
    checks.push({ label: 'sitemap.xml', pass: sitemap.ok, detail: sitemap.ok ? 'reachable' : `status ${sitemap.status}` });
  } catch (error) {
    checks.push({ label: 'Site reachable', pass: false, detail: error.message });
  }

  const passed = checks.filter(c => c.pass).length;
  return {
    score: checks.length ? Math.round((passed / checks.length) * 100) : null,
    performance: null,
    bestPractices: null,
    source: 'local',
    checks,
  };
}

export async function checkSeo(liveUrl) {
  try {
    return await runPageSpeed(liveUrl);
  } catch (error) {
    const local = await runLocalSeo(liveUrl);
    local.detail = `pagespeed: ${error.message}`;
    return local;
  }
}

// ---------------------------------------------------------------- combined

export async function checkSiteHealth(rawUrl) {
  const liveUrl = normalizeUrl(rawUrl);
  if (!liveUrl || !/^https?:\/\//.test(liveUrl)) {
    return {
      liveUrl,
      seo: { score: null, checks: [{ label: 'Live URL', pass: false, detail: 'no live url configured' }], source: 'none' },
      security: { score: null, checks: [{ label: 'Live URL', pass: false, detail: 'no live url configured' }], source: 'none' },
      updatedAt: new Date().toISOString(),
    };
  }
  const [security, seo] = await Promise.all([
    checkSecurity(liveUrl),
    checkSeo(liveUrl),
  ]);
  return { liveUrl, security, seo, updatedAt: new Date().toISOString() };
}

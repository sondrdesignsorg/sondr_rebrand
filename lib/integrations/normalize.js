export function normalizeRepo(value) {
  const raw = value?.trim() || '';
  if (!raw) return '';
  const urlMatch = raw.match(/github\.com\/([^/\s]+\/[^/\s]+)/i);
  if (urlMatch) return urlMatch[1].replace(/\.git$/, '');
  return raw.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\.git$/, '');
}

export function normalizeUrl(value) {
  const raw = value?.trim() || '';
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

export function normalizeVercelId(value) {
  const raw = value?.trim() || '';
  if (!raw) return '';
  const idMatch = raw.match(/(prj_[a-zA-Z0-9]+)/);
  if (idMatch) return idMatch[1];
  return raw;
}

export function repoWebUrl(repo) {
  if (!repo) return '';
  return `https://github.com/${repo}`;
}

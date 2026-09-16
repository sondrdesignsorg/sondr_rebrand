import Link from 'next/link';
import { getIntegrationSnapshot, integrationConfig } from '@/lib/integrations/snapshot';
import { getAllProjects } from '@/lib/projects';
import { HEAT_GRADIENT } from '@/lib/integrations/health';
import { HeatBadge } from './HeatBadge';
import { PulseRefresh } from './PulseRefresh';

function HeatLegend() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span style={{
        fontSize: 8,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: 'rgba(0,0,0,0.4)',
      }}>
        poor
      </span>
      <span style={{ width: 70, height: 5, background: HEAT_GRADIENT, display: 'inline-block' }} />
      <span style={{
        fontSize: 8,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: 'rgba(0,0,0,0.4)',
      }}>
        strong
      </span>
    </span>
  );
}

const DEPLOY_STATE_COLORS = {
  READY: 'var(--ink)',
  ERROR: 'rgb(180,0,0)',
  BUILDING: 'rgb(200,140,40)',
  QUEUED: 'rgba(0,0,0,0.35)',
  INITIALIZING: 'rgba(0,0,0,0.35)',
  CANCELED: 'rgba(0,0,0,0.25)',
};

function ExternalLink({ href, label }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        fontSize: 10,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: 'var(--ikb, rgb(0,47,167))',
        textDecoration: 'none',
        fontFamily: 'var(--font-mono)',
        whiteSpace: 'nowrap',
      }}
    >
      {label} ↗
    </a>
  );
}

export async function PulseSection() {
  const [snapshot, projects, config] = await Promise.all([
    getIntegrationSnapshot(),
    getAllProjects(),
    Promise.resolve(integrationConfig()),
  ]);

  const linked = projects.filter(p =>
    p.gitRepo || p.vercelProjectId || p.vercelProjectUrl || p.liveUrl
  );

  const missing = [];
  if (!config.github) missing.push('GITHUB_TOKEN');
  if (!config.vercel) missing.push('VERCEL_TOKEN');

  return (
    <div style={{ marginBottom: 56 }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingBottom: 12,
        borderBottom: '1px solid rgba(0,0,0,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <div style={{
            fontSize: 10,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: 'var(--ink-soft)',
          }}>
            Sites Pulse
          </div>
          <div style={{
            fontSize: 10,
            letterSpacing: '0.1em',
            color: 'rgba(0,0,0,0.4)',
            fontFamily: 'var(--font-mono)',
          }}>
            {snapshot.lastRun
              ? `last scan ${new Date(snapshot.lastRun).toLocaleString('en-GB', {
                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                })}`
              : 'no scan yet — refresh to run the first one'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <HeatLegend />
          <PulseRefresh />
        </div>
      </div>

      {missing.length > 0 && (
        <div style={{
          padding: '14px 18px',
          border: '1px solid rgba(0,0,0,0.12)',
          background: 'rgba(250,240,137,0.35)',
          marginBottom: 16,
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          letterSpacing: '0.06em',
          color: 'var(--ink-soft)',
        }}>
          add {missing.join(' + ')} to your env to enable live {missing.length === 2 ? 'pull-request and deployment' : missing[0] === 'GITHUB_TOKEN' ? 'pull-request' : 'deployment'} tracking.
        </div>
      )}

      {linked.length === 0 ? (
        <div style={{
          padding: '28px 0',
          color: 'var(--ink-soft)',
          fontSize: 13,
          fontStyle: 'italic',
          fontFamily: 'var(--font-serif)',
        }}>
          No projects linked yet — add a git repo, live url, or vercel project from the project editor.
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
              {['Project', 'Links', 'Pull Requests', 'Latest Deploy', 'Security', 'SEO'].map(h => (
                <th
                  key={h}
                  style={{
                    textAlign: 'left',
                    padding: '0 0 10px',
                    fontSize: 9,
                    letterSpacing: '0.22em',
                    textTransform: 'uppercase',
                    color: 'var(--ink-soft)',
                    fontWeight: 400,
                    paddingRight: 24,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linked.map(project => {
              const entry = snapshot.projects[project.id];
              const github = entry?.github;
              const vercel = entry?.vercel;
              const health = entry?.health;

              return (
                <tr key={project.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                  <td style={{ padding: '16px 0', paddingRight: 24 }}>
                    <Link
                      href={`/admin/projects/${project.id}`}
                      style={{
                        color: 'var(--ink)',
                        textDecoration: 'none',
                        fontSize: 14,
                        letterSpacing: '0.03em',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {project.name || '(unnamed)'}
                    </Link>
                  </td>
                  <td style={{ padding: '16px 0', paddingRight: 24 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <ExternalLink
                        href={github?.webUrl || (project.gitRepo ? `https://github.com/${project.gitRepo}` : '')}
                        label="git"
                      />
                      <ExternalLink
                        href={project.vercelProjectUrl || vercel?.webUrl || ''}
                        label="vercel"
                      />
                    </div>
                  </td>
                  <td style={{ padding: '16px 0', paddingRight: 24 }}>
                    {!project.gitRepo ? (
                      <span style={{ fontSize: 11, color: 'rgba(0,0,0,0.3)', fontFamily: 'var(--font-mono)' }}>—</span>
                    ) : github ? (
                      <div>
                        <div style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 12,
                          color: github.openPrCount > 0 ? 'var(--ink)' : 'var(--ink-soft)',
                          marginBottom: github.openPrCount > 0 ? 6 : 0,
                        }}>
                          {github.openPrCount} open{github.error ? ` · ${github.error}` : ''}
                        </div>
                        {github.openPullRequests.slice(0, 2).map(pr => (
                          <a
                            key={pr.number}
                            href={pr.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'block',
                              fontSize: 11,
                              color: 'var(--ink-soft)',
                              textDecoration: 'none',
                              fontFamily: 'var(--font-mono)',
                              letterSpacing: '0.02em',
                              maxWidth: 220,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              padding: '2px 0',
                            }}
                          >
                            #{pr.number} {pr.title}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' }}>
                        {config.github ? 'not found' : 'no token'}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '16px 0', paddingRight: 24 }}>
                    {!project.vercelProjectId ? (
                      <span style={{ fontSize: 11, color: 'rgba(0,0,0,0.3)', fontFamily: 'var(--font-mono)' }}>—</span>
                    ) : vercel?.latestDeployment ? (
                      <div>
                        <span style={{
                          fontSize: 10,
                          letterSpacing: '0.14em',
                          textTransform: 'uppercase',
                          color: DEPLOY_STATE_COLORS[vercel.latestDeployment.state] || 'var(--ink-soft)',
                          fontFamily: 'var(--font-mono)',
                        }}>
                          {vercel.latestDeployment.state}
                        </span>
                        <div style={{
                          fontSize: 11,
                          color: 'var(--ink-soft)',
                          fontFamily: 'var(--font-mono)',
                          marginTop: 3,
                        }}>
                          {vercel.latestDeployment.age || ''}
                        </div>
                        {vercel.latestDeployment.url && (
                          <ExternalLink href={vercel.latestDeployment.url} label="open" />
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' }}>
                        {vercel?.error ? 'error' : config.vercel ? 'no deploys' : 'no token'}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '16px 0', paddingRight: 24 }}>
                    {!project.liveUrl ? (
                      <span style={{ fontSize: 11, color: 'rgba(0,0,0,0.3)', fontFamily: 'var(--font-mono)' }}>—</span>
                    ) : health?.security ? (
                      <HeatBadge kind="sec" score={health.security.score} grade={health.security.grade} />
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' }}>waiting</span>
                    )}
                  </td>
                  <td style={{ padding: '16px 0' }}>
                    {!project.liveUrl ? (
                      <span style={{ fontSize: 11, color: 'rgba(0,0,0,0.3)', fontFamily: 'var(--font-mono)' }}>—</span>
                    ) : health?.seo ? (
                      <HeatBadge kind="seo" score={health.seo.score} />
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontFamily: 'var(--font-mono)' }}>waiting</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

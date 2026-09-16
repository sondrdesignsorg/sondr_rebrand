import { heatBand, HEAT_GRADIENT } from '@/lib/integrations/health';

function CheckList({ checks }) {
  if (!checks?.length) {
    return (
      <div style={{ fontSize: 11, color: 'var(--ink-soft)', fontFamily: 'var(--font-mono)', padding: '8px 0' }}>
        no checks recorded yet
      </div>
    );
  }
  const passed = checks.filter(c => c.pass).length;
  const sorted = [...checks].sort((a, b) => Number(a.pass) - Number(b.pass));
  return (
    <div>
      <div style={{
        fontSize: 9,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: 'var(--ink-soft)',
        padding: '2px 0 6px',
      }}>
        {passed}/{checks.length} passed
      </div>
      {sorted.slice(0, 10).map((check, i) => (
        <div
          key={`${check.label}-${i}`}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 10,
            padding: '5px 0',
            fontSize: 11,
            letterSpacing: '0.04em',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <span style={{
            color: check.pass ? 'rgb(21,122,50)' : 'rgb(180,0,0)',
            width: 10,
            flexShrink: 0,
          }}>
            {check.pass ? '✓' : '✕'}
          </span>
          <span style={{ color: check.pass ? 'var(--ink)' : 'rgb(150,20,20)', minWidth: 150 }}>
            {check.label}
          </span>
          {check.group && (
            <span style={{
              flexShrink: 0,
              fontSize: 8,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--ink-soft)',
              border: '1px solid rgba(0,0,0,0.14)',
              padding: '1px 5px',
            }}>
              {check.group}
            </span>
          )}
          {check.detail && (
            <span style={{
              color: 'var(--ink-soft)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {check.detail}
            </span>
          )}
        </div>
      ))}
      {checks.length > 10 && (
        <div style={{
          fontSize: 9,
          letterSpacing: '0.12em',
          color: 'rgba(0,0,0,0.35)',
          paddingTop: 6,
        }}>
          +{checks.length - 10} more
        </div>
      )}
    </div>
  );
}

function ScoreMeter({ score }) {
  if (score == null) return null;
  return (
    <div style={{ marginTop: 14, position: 'relative' }}>
      <div style={{ height: 4, background: HEAT_GRADIENT }} />
      <span style={{
        position: 'absolute',
        top: -3.5,
        left: `calc(${Math.min(100, Math.max(0, score))}% - 5px)`,
        width: 10,
        height: 10,
        borderRadius: '50%',
        background: heatBand(score).color,
        border: '1.5px solid rgb(255,255,255)',
        boxShadow: '0 0 0 1px rgba(0,0,0,0.35)',
      }} />
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginTop: 6,
        fontSize: 8,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
        color: 'rgba(0,0,0,0.35)',
      }}>
        <span>0 poor</span>
        <span>100 strong</span>
      </div>
    </div>
  );
}

function HeatPanel({ title, kind, data }) {
  const band = heatBand(data?.score);
  return (
    <div style={{
      border: '1px solid rgba(0,0,0,0.12)',
      background: 'rgb(255,255,255)',
      padding: '20px 22px',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
        paddingBottom: 12,
        borderBottom: '1px solid rgba(0,0,0,0.08)',
      }}>
        <div style={{
          fontSize: 9,
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: 'var(--ink-soft)',
          fontFamily: 'var(--font-mono)',
        }}>
          {title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            width: 9,
            height: 9,
            borderRadius: '50%',
            background: band.color,
            display: 'inline-block',
          }}
          />
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--ink)',
            fontWeight: 600,
            letterSpacing: '0.06em',
          }}>
            {data?.score == null ? '—' : `${data.score}${data.grade ? ` · ${data.grade}` : ''}`}
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--ink-soft)',
          }}>
            {band.label}
          </span>
        </div>
      </div>
      {data?.detail && (
        <div style={{
          fontSize: 10,
          color: 'var(--ink-soft)',
          fontFamily: 'var(--font-mono)',
          marginBottom: 10,
          letterSpacing: '0.04em',
        }}>
          {data.detail}
        </div>
      )}
      {(data?.performance != null || data?.bestPractices != null) && (
        <div style={{
          fontSize: 10,
          color: 'var(--ink-soft)',
          fontFamily: 'var(--font-mono)',
          marginBottom: 10,
          letterSpacing: '0.04em',
        }}>
          performance {data.performance ?? '—'} · best practices {data.bestPractices ?? '—'}
        </div>
      )}
      <ScoreMeter score={data?.score} />
      <CheckList checks={data?.checks} />
      {data?.updatedAt && (
        <div style={{
          marginTop: 12,
          paddingTop: 10,
          borderTop: '1px solid rgba(0,0,0,0.08)',
          fontSize: 9,
          letterSpacing: '0.12em',
          color: 'rgba(0,0,0,0.35)',
          fontFamily: 'var(--font-mono)',
        }}>
          checked {new Date(data.updatedAt).toLocaleString('en-GB', {
            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
          })}
        </div>
      )}
    </div>
  );
}

export function ProjectOps({ project, entry, config }) {
  const linked = project.gitRepo || project.vercelProjectId || project.vercelProjectUrl || project.liveUrl;
  if (!linked) {
    return (
      <div style={{
        padding: '28px 56px 64px',
        maxWidth: 800,
        fontFamily: 'var(--font-mono)',
        fontSize: 12,
        color: 'var(--ink-soft)',
        letterSpacing: '0.06em',
      }}>
        no repo, live url, or vercel project linked — add them above to see prs, deploys, and health checks here.
      </div>
    );
  }

  const github = entry?.github;
  const vercel = entry?.vercel;
  const health = entry?.health;
  const linkStyle = {
    fontSize: 10,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: 'var(--ikb, rgb(0,47,167))',
    textDecoration: 'none',
    fontFamily: 'var(--font-mono)',
  };

  return (
    <div style={{ padding: '28px 56px 72px', maxWidth: 1000, fontFamily: 'var(--font-mono)' }}>
      <div style={{
        fontSize: 9,
        letterSpacing: '0.22em',
        textTransform: 'uppercase',
        color: 'var(--ink-soft)',
        marginBottom: 20,
        paddingBottom: 12,
        borderBottom: '1.5px solid var(--ink)',
      }}>
        Operations
      </div>

      {/* Links row */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 28, flexWrap: 'wrap' }}>
        {github?.webUrl && <a href={github.webUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>git repo ↗</a>}
        {(project.vercelProjectUrl || vercel?.webUrl) && (
          <a href={project.vercelProjectUrl || vercel.webUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>
            vercel dashboard ↗
          </a>
        )}
        {project.liveUrl && (
          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>
            live site ↗
          </a>
        )}
        {vercel?.productionUrl && (
          <a href={vercel.productionUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>
            production deploy ↗
          </a>
        )}
      </div>

      {/* PRs */}
      {project.gitRepo && (
        <div style={{ marginBottom: 32 }}>
          <div style={{
            fontSize: 9,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: 'var(--ink-soft)',
            marginBottom: 12,
          }}>
            Pull Requests
          </div>
          {!config.github ? (
            <div style={{ fontSize: 11, color: 'var(--ink-soft)', padding: '12px 0' }}>
              add GITHUB_TOKEN to track pull requests.
            </div>
          ) : github?.error ? (
            <div style={{ fontSize: 11, color: 'rgb(180,0,0)', padding: '12px 0' }}>{github.error}</div>
          ) : !github?.openPullRequests?.length ? (
            <div style={{ fontSize: 11, color: 'var(--ink-soft)', padding: '12px 0' }}>
              {github ? 'no open pull requests.' : 'waiting for first scan — hit refresh on the dashboard.'}
            </div>
          ) : (
            <div style={{ border: '1px solid rgba(0,0,0,0.12)', background: 'rgb(255,255,255)' }}>
              {github.openPullRequests.map((pr, i) => (
                <a
                  key={pr.number}
                  href={pr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '13px 18px',
                    borderBottom: i < github.openPullRequests.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none',
                    textDecoration: 'none',
                  }}
                >
                  <span style={{
                    fontSize: 11,
                    color: 'var(--ink)',
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                  }}>
                    #{pr.number}
                  </span>
                  <span style={{
                    flex: 1,
                    fontSize: 12,
                    color: 'var(--ink)',
                    letterSpacing: '0.03em',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {pr.title}
                  </span>
                  {pr.draft && (
                    <span style={{ fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-soft)' }}>
                      draft
                    </span>
                  )}
                  <span style={{ fontSize: 10, color: 'var(--ink-soft)' }}>{pr.author}</span>
                  <span style={{
                    fontSize: 9,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: pr.additions != null ? 'rgb(20,110,20)' : 'var(--ink-soft)',
                  }}>
                    {pr.additions != null ? `+${pr.additions} −${pr.deletions}` : ''}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Deployments */}
      {project.vercelProjectId && (
        <div style={{ marginBottom: 32 }}>
          <div style={{
            fontSize: 9,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: 'var(--ink-soft)',
            marginBottom: 12,
          }}>
            Recent Deployments
          </div>
          {!config.vercel ? (
            <div style={{ fontSize: 11, color: 'var(--ink-soft)', padding: '12px 0' }}>
              add VERCEL_TOKEN to track deployments.
            </div>
          ) : vercel?.error ? (
            <div style={{ fontSize: 11, color: 'rgb(180,0,0)', padding: '12px 0' }}>{vercel.error}</div>
          ) : !vercel?.deployments?.length ? (
            <div style={{ fontSize: 11, color: 'var(--ink-soft)', padding: '12px 0' }}>
              {vercel ? 'no deployments found.' : 'waiting for first scan — hit refresh on the dashboard.'}
            </div>
          ) : (
            <div style={{ border: '1px solid rgba(0,0,0,0.12)', background: 'rgb(255,255,255)' }}>
              {vercel.deployments.map((d, i) => (
                <div
                  key={d.uid}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '11px 18px',
                    borderBottom: i < vercel.deployments.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  <span style={{
                    fontSize: 9,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: d.state === 'READY' ? 'var(--ink)' : d.state === 'ERROR' ? 'rgb(180,0,0)' : 'rgb(200,140,40)',
                  }}>
                    {d.state}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--ink-soft)', letterSpacing: '0.08em' }}>
                    {d.target}
                  </span>
                  {d.branch && (
                    <span style={{ flex: 1, fontSize: 11, color: 'var(--ink-soft)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {d.branch}
                    </span>
                  )}
                  <span style={{ fontSize: 10, color: 'var(--ink-soft)' }}>{d.age}</span>
                  {d.url && (
                    <a href={d.url} target="_blank" rel="noopener noreferrer" style={{
                      fontSize: 9,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      color: 'var(--ikb, rgb(0,47,167))',
                      textDecoration: 'none',
                    }}>
                      open ↗
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Health heat checks */}
      {project.liveUrl && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <HeatPanel title="Cybersecurity" kind="security" data={health?.security} />
          <HeatPanel title="SEO" kind="seo" data={health?.seo} />
        </div>
      )}
    </div>
  );
}

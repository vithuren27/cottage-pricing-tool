import { useEffect } from 'react';
import { PROVINCES, RULES } from '../domain/rules/library';
import type { ProvinceCode } from '../domain/types';
import { CHANNEL_LABELS } from '../domain/types';
import { RuleStatus } from './common';
import { Disclaimer } from './Disclaimer';

const ORDER: (ProvinceCode | 'CA')[] = ['ON', 'CA', 'AB', 'QC', 'BC'];

export function RulesPage({ focus, province }: { focus?: string; province: ProvinceCode }) {
  useEffect(() => {
    if (focus) document.getElementById(`rule-${focus}`)?.scrollIntoView({ block: 'center' });
  }, [focus]);

  return (
    <div>
      <h1>Rules library</h1>
      <p className="muted">
        Every result in the app comes from one of these rules. Each rule shows where it applies, its source and the date someone last
        checked it against that source. A rule marked “Needs verification” hasn't been confirmed yet.
      </p>
      <Disclaimer province={province} />
      {ORDER.map((j) => {
        const rules = RULES.filter((r) => r.jurisdiction === j);
        const info = j === 'CA' ? null : PROVINCES[j];
        return (
          <section key={j} className="rules-group">
            <h2>
              {info ? info.name : 'Federal (all provinces)'}
              {info?.status === 'coming_soon' && <span className="badge badge-unknown">Coming soon</span>}
            </h2>
            {info?.note && <p className="warn">{info.note}</p>}
            {rules.map((r) => (
              <article key={r.id} id={`rule-${r.id}`} className={`card rule ${focus === r.id ? 'focus' : ''}`}>
                <header className="card-head">
                  <h3>{r.title}</h3>
                  <code>{r.id}</code>
                </header>
                <p>{r.summary}</p>
                <p className="small muted">
                  {r.channels.length > 0 && <>Channels: {r.channels.map((c) => CHANNEL_LABELS[c]).join(', ')} · </>}
                  Source: {r.source.url ? <a href={r.source.url} target="_blank" rel="noreferrer">{r.source.name}</a> : <>{r.source.name} (exact page to be confirmed)</>} ·{' '}
                  <RuleStatus rule={r} />
                </p>
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}

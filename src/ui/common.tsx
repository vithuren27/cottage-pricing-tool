import type { ReactNode } from 'react';
import { OUTCOME_LABELS } from '../domain/rules/engine';
import type { Outcome, Rule } from '../domain/rules/types';

export const money = (n: number) =>
  n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

export const pct = (n: number) => `${Math.round(n * 100)}%`;

export function NumberInput(props: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  label?: string;
  className?: string;
}) {
  return (
    <input
      type="number"
      aria-label={props.label}
      className={props.className}
      value={Number.isFinite(props.value) ? props.value : 0}
      step={props.step ?? 'any'}
      min={props.min ?? 0}
      onChange={(e) => props.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  );
}

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  return <span className={`badge badge-${outcome}`}>{OUTCOME_LABELS[outcome]}</span>;
}

export function RuleStatus({ rule }: { rule: Rule }) {
  return rule.lastChecked ? (
    <span className="rule-status ok">Last checked {rule.lastChecked}</span>
  ) : (
    <span className="rule-status pending">Needs verification</span>
  );
}

export function RuleLink({ rule }: { rule: Rule }) {
  return (
    <a href={`#/rules/${rule.id}`} className="rule-link">
      {rule.id}
    </a>
  );
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card">
      <header className="card-head">
        <h2>{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

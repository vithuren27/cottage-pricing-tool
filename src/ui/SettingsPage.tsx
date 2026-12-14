import type { Business } from '../domain/types';
import { Section } from './common';

export function SettingsPage({ business, onChange }: { business: Business; onChange: (b: Business) => void }) {
  return (
    <div>
      <h1>Settings</h1>
      <Section title="Business details (printed on every label)">
        <div className="form-grid">
          <label>Business name<input value={business.name} onChange={(e) => onChange({ ...business, name: e.target.value })} /></label>
          <label className="wide">Address<textarea rows={2} value={business.address} onChange={(e) => onChange({ ...business, address: e.target.value })} /></label>
        </div>
      </Section>
      <p className="muted small">Your products and settings are saved in this browser only. Nothing is uploaded.</p>
    </div>
  );
}

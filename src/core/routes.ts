/**
 * Hash route helpers for top-level application tabs.
 * Pure TypeScript, no DOM imports, so it runs cleanly in tests and browsers.
 */

export type AppView = 'dashboard' | 'overview' | 'screener' | 'trends' | 'alerts' | 'insights';

export interface AppTabSpec {
  id: AppView;
  label: string;
  shortLabel: string;
  hash: string;
}

export const APP_TABS: readonly AppTabSpec[] = [
  { id: 'dashboard', label: 'Monitor', shortLabel: 'Monitor', hash: '#/' },
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', hash: '#/overview' },
  { id: 'screener', label: 'Screener', shortLabel: 'Screener', hash: '#/screener' },
  { id: 'trends', label: 'Trends', shortLabel: 'Trends', hash: '#/trends' },
  { id: 'alerts', label: 'Alerts', shortLabel: 'Alerts', hash: '#/alerts' },
  { id: 'insights', label: 'Insights', shortLabel: 'Insights', hash: '#/insights' },
];

export function parseAppViewHash(hash: string): AppView {
  const cleaned = hash
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .split('?')[0]
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');

  const segment = cleaned.split('/')[0] ?? '';
  switch (segment) {
    case 'overview':
      return 'overview';
    case 'screener':
      return 'screener';
    case 'trends':
      return 'trends';
    case 'alerts':
      return 'alerts';
    case 'insights':
      return 'insights';
    case 'dashboard':
    case '':
    default:
      return 'dashboard';
  }
}

export function toAppViewHash(view: AppView): string {
  return view === 'dashboard' ? '#/' : `#/${view}`;
}

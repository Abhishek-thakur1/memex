import { BASE_URL } from '@/src/lib/apiClient';
import type { ColorToken } from '@/src/theme';
import { Caption } from '@/src/ui';
import { useHealth } from '../hooks';

const host = BASE_URL.replace(/^https?:\/\//, '').replace(/\/v1\/?$/, '');

/** Whether the phone can reach the API, e.g. "API ok · db ok · redis ok". Dev screen only. */
export function HealthLine() {
  const { data, error, isPending } = useHealth();

  let text: string;
  let color: ColorToken = 'text3';
  if (isPending) {
    text = `API: checking ${host}…`;
  } else if (data) {
    text = `API ${data.status} · db ${data.db} · redis ${data.redis} · ${host}`;
    color = data.status === 'ok' ? 'gain' : 'warn';
  } else {
    text = `API unreachable at ${host}${error ? ` (${error.message})` : ''}`;
    color = 'loss';
  }

  return <Caption color={color}>{text}</Caption>;
}

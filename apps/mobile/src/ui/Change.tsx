import { pct } from '@/src/lib/format';
import type { TypeToken } from '@/src/theme';
import { Num } from './Text';

/** "▲ +12.4%" or "▼ −6.3%". The arrow carries the meaning too, never colour alone. */
export function Change({ value, variant }: { value: number; variant?: TypeToken }) {
  return (
    <Num variant={variant} color={value >= 0 ? 'gain' : 'loss'}>
      {pct(value)}
    </Num>
  );
}

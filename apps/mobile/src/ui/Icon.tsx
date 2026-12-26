import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { colors, sizes, type ColorToken } from '@/theme';

const icons = {
  market: { android: 'trending_up', ios: 'chart.line.uptrend.xyaxis' },
  swipe: { android: 'smart_display', ios: 'play.rectangle' },
  leaders: { android: 'trophy', ios: 'trophy' },
  portfolio: { android: 'work', ios: 'briefcase' },
  bell: { android: 'notifications', ios: 'bell' },
  streak: { android: 'local_fire_department', ios: 'flame' },
  back: { android: 'keyboard_arrow_up', ios: 'chevron.up' },
  coin: { android: 'toll', ios: 'circle.circle' },
  done: { android: 'check', ios: 'checkmark' },
  add: { android: 'add', ios: 'plus' },
  remove: { android: 'remove', ios: 'minus' },
  close: { android: 'close', ios: 'xmark' },
  left: { android: 'chevron_left', ios: 'chevron.left' },
  right: { android: 'chevron_right', ios: 'chevron.right' },
  arrow: { android: 'arrow_forward', ios: 'arrow.right' },
  down: { android: 'trending_down', ios: 'chart.line.downtrend.xyaxis' },
  flag: { android: 'flag', ios: 'flag' },
  more: { android: 'more_horiz', ios: 'ellipsis' },
  like: { android: 'favorite', ios: 'heart' },
  share: { android: 'ios_share', ios: 'square.and.arrow.up' },
  block: { android: 'block', ios: 'nosign' },
  photo: { android: 'image', ios: 'photo' },
  camera: { android: 'photo_camera', ios: 'camera' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof icons;

type Props = { name: IconName; color?: ColorToken; size?: number };

/** Decorative: the control around it carries the accessibility label. */
export function Icon({ name, color = 'text', size = sizes.icon }: Props) {
  return <SymbolView name={icons[name]} size={size} tintColor={colors[color]} />;
}

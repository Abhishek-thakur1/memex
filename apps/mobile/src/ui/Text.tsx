import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { colors, tabular, type, type ColorToken, type TypeToken } from '@/theme';

export type TextProps = RNTextProps & { color?: ColorToken };

function make(variant: TypeToken, defaultColor: ColorToken = 'text') {
  function Variant({ color = defaultColor, style, ...rest }: TextProps) {
    return <RNText {...rest} style={[type[variant], { color: colors[color] }, style]} />;
  }
  Variant.displayName = variant;
  return Variant;
}

export const Hero = make('hero');
export const Headline = make('headline');
export const Display = make('display');
export const Title = make('title');
export const Heading = make('heading');
export const Body = make('body');
export const Label = make('label');
export const Caption = make('caption', 'text3');

/** Any number on screen: tabular figures, so digits line up and don't jitter. */
export function Num({
  variant = 'label',
  color = 'text',
  style,
  ...rest
}: TextProps & { variant?: TypeToken }) {
  return <RNText {...rest} style={[type[variant], tabular, { color: colors[color] }, style]} />;
}

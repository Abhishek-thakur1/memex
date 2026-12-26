import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { sizes, space } from '@/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Title } from './Text';

/** Goes back, or home when the screen was opened from a link and there is nothing behind it. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function IconButton({
  icon,
  label,
  ...rest
}: { icon: IconName; label: string } & Omit<PressableScaleProps, 'children'>) {
  return (
    <PressableScale {...rest} accessibilityLabel={label} style={styles.touch}>
      <Icon name={icon} size={space[24]} />
    </PressableScale>
  );
}

type Props = {
  title?: string;
  /** Modal-like screens close instead of going back. */
  close?: boolean;
  onBack?: () => void;
  right?: ReactNode;
};

export function Header({ title, close = false, onBack = goBack, right }: Props) {
  return (
    <View style={styles.header}>
      <IconButton
        icon={close ? 'close' : 'left'}
        label={close ? 'Close' : 'Back'}
        onPress={onBack}
      />
      <Title style={styles.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Title>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingLeft: space[8],
    paddingRight: space[12],
  },
  title: { flex: 1 },
  touch: {
    width: sizes.touch,
    height: sizes.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { space } from '@/theme';
import { Body, Headline } from '@/ui';
import { fade } from './fade';
import { SCENE_COPY } from './scenes';

/** How far a scene's text travels as the next one takes over. */
const TRAVEL = 56;
/** The text has a fixed space above the buttons, so very large system fonts can't overflow it. */
const MAX_FONT_SCALE = 1.15;

type Props = {
  progress: SharedValue<number>;
  /** The nearest scene: the only one screen readers can reach. */
  scene: number;
  top: number;
};

export function SceneText({ progress, scene, top }: Props) {
  return (
    <View style={[styles.area, { top }]} pointerEvents="none">
      {SCENE_COPY.map((copy, i) => (
        <Block key={copy.title} {...copy} index={i} current={i === scene} progress={progress} />
      ))}
    </View>
  );
}

function Block({
  title,
  body,
  index,
  current,
  progress,
}: {
  title: string;
  body: string;
  index: number;
  current: boolean;
  progress: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: fade(progress.get(), index),
    transform: [{ translateY: (index - progress.get()) * TRAVEL }],
  }));
  return (
    <Animated.View
      style={[styles.block, style]}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!current}
    >
      <Headline accessibilityRole="header" maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {title}
      </Headline>
      <Body color="text2" maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {body}
      </Body>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The right side leaves room for the progress rail.
  area: { position: 'absolute', left: space[24], right: space[40] },
  block: { position: 'absolute', left: 0, right: 0, top: 0, gap: space[8] },
});

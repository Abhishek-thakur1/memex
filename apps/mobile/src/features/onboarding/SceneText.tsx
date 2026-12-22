import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { space, type } from '@/theme';
import { Body, Headline } from '@/ui';
import { useFade } from './fade';
import { SCENE_COPY } from './scenes';

/** How far a scene's text travels as the next one takes over. */
const TRAVEL = 56;
/**
 * The text has a fixed space above the buttons, so the system font size can only grow it a little:
 * nothing on narrow phones, and never the title, which is large already.
 */
const MAX_BODY_SCALE = 1.15;

type Props = {
  progress: SharedValue<number>;
  /** The nearest scene: the only one screen readers can reach. */
  scene: number;
  top: number;
  /** Screen width over the design's 390. */
  widthScale: number;
};

export function SceneText({ progress, scene, top, widthScale }: Props) {
  return (
    <View style={[styles.area, { top }]} pointerEvents="none">
      {SCENE_COPY.map((copy, i) => (
        <Block
          key={copy.title}
          {...copy}
          index={i}
          current={i === scene}
          widthScale={widthScale}
          progress={progress}
        />
      ))}
    </View>
  );
}

function Block({
  title,
  body,
  index,
  current,
  widthScale,
  progress,
}: {
  title: string;
  body: string;
  index: number;
  current: boolean;
  widthScale: number;
  progress: SharedValue<number>;
}) {
  const visible = useFade(progress, index);
  const offset = useDerivedValue(() => (visible.get() > 0 ? (index - progress.get()) * TRAVEL : 0));
  const style = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [{ translateY: offset.get() }],
  }));
  const shrink = Math.min(widthScale, 1);
  const titleSize = {
    fontSize: type.headline.fontSize * shrink,
    lineHeight: type.headline.lineHeight * shrink,
  };
  return (
    <Animated.View
      style={[styles.block, style]}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!current}
    >
      <Headline
        accessibilityRole="header"
        maxFontSizeMultiplier={1}
        style={[styles.title, titleSize]}
      >
        {title}
      </Headline>
      <Body color="text2" maxFontSizeMultiplier={widthScale < 1 ? 1 : MAX_BODY_SCALE}>
        {body}
      </Body>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The right side leaves room for the progress rail.
  area: { position: 'absolute', left: space[24], right: space[40] },
  block: { position: 'absolute', left: 0, right: 0, top: 0, gap: space[8] },
  // The rail starts lower down, so titles can use the full width.
  title: { marginRight: space[24] - space[40] },
});

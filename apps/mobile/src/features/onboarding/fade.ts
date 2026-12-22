/** How visible a scene's text and overlays are: 1 when it has settled, 0 just over half a scene away. */
export function fade(progress: number, scene: number): number {
  'worklet';
  return Math.max(0, 1 - Math.abs(progress - scene) * 1.8);
}

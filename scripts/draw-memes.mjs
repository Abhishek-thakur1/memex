// Draws apps/api/seed/images/*.png from apps/api/seed/memes.json. Run it by hand after editing
// that file: node scripts/draw-memes.mjs
// It uses CanvasKit and the fonts the app already installs, so it needs `npm install` at the root.
/* global console */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.join(import.meta.dirname, '..');
const seed = path.join(root, 'apps/api/seed');
const SIZE = 1080;
const EDGE = 90;
const PALETTES = {
  violet: ['#9B87FF', '#4C1D95', '#FFFFFF'],
  rose: ['#FB7185', '#9F1239', '#FFFFFF'],
  ocean: ['#38BDF8', '#1E3A8A', '#FFFFFF'],
  mint: ['#6EE7B7', '#0F766E', '#06251F'],
  sun: ['#FDE047', '#F97316', '#2A1203'],
  night: ['#3B3561', '#0B0B0F', '#FFFFFF'],
};

/** Quiet shapes behind the words. */
function drawArt(CK, canvas, art, paint) {
  const line = (points) => {
    const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
    canvas.drawPath(CK.Path.MakeFromSVGString(d), paint);
  };
  if (art === 'up' || art === 'down') {
    const ys = [980, 900, 940, 780, 840, 660, 700, 480, 540, 300, 180];
    line(ys.map((y, i) => [i * 108, art === 'up' ? y : SIZE - y]));
  } else if (art === 'rings') {
    for (let r = 120; r < 900; r += 130) canvas.drawCircle(SIZE - 120, 140, r, paint);
  } else if (art === 'dots') {
    paint.setStyle(CK.PaintStyle.Fill);
    for (let x = 60; x < SIZE; x += 120)
      for (let y = 60; y < SIZE; y += 120) canvas.drawCircle(x, y, 8 + (x + y) / 90, paint);
  } else if (art === 'blocks') {
    paint.setStyle(CK.PaintStyle.Fill);
    [420, 250, 560, 330, 700, 480, 860].forEach((h, i) =>
      canvas.drawRect(CK.XYWHRect(40 + i * 148, SIZE - h, 112, h), paint),
    );
  } else if (art === 'wave') {
    for (let k = 0; k < 7; k++)
      line(
        Array.from({ length: 55 }, (_, i) => [i * 20, 120 + k * 150 + 45 * Math.sin(i / 5 + k)]),
      );
  }
}

async function main() {
  const entry = require.resolve('canvaskit-wasm', {
    paths: [path.dirname(require.resolve('@shopify/react-native-skia/package.json'))],
  });
  const CK = await require(entry)({ locateFile: (f) => path.join(path.dirname(entry), f) });
  const fonts = CK.TypefaceFontProvider.Make();
  const addFont = (file, name) =>
    fonts.registerFont(new Uint8Array(fs.readFileSync(require.resolve(file))).buffer, name);
  const google = '@expo-google-fonts';
  addFont(
    `${google}/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf`,
    'Display',
  );
  addFont(`${google}/inter/600SemiBold/Inter_600SemiBold.ttf`, 'Text');

  const write = (text, family, size, ink) => {
    const b = CK.ParagraphBuilder.MakeFromFontProvider(
      new CK.ParagraphStyle({
        textAlign: CK.TextAlign.Left,
        textStyle: { color: ink, fontFamilies: [family], fontSize: size, heightMultiplier: 1.08 },
      }),
      fonts,
    );
    b.addText(text);
    const p = b.build();
    p.layout(SIZE - 2 * EDGE);
    return p;
  };

  const memes = JSON.parse(fs.readFileSync(path.join(seed, 'memes.json'), 'utf8'));
  for (const { slug, top, text, palette, art } of memes) {
    const [from, to, ink] = PALETTES[palette].map((c) => CK.parseColorString(c));
    const surface = CK.MakeSurface(SIZE, SIZE);
    const canvas = surface.getCanvas();
    const fill = new CK.Paint();
    fill.setShader(
      CK.Shader.MakeLinearGradient([0, 0], [SIZE, SIZE], [from, to], null, CK.TileMode.Clamp),
    );
    canvas.drawPaint(fill);
    const shapes = new CK.Paint();
    shapes.setAntiAlias(true);
    shapes.setStyle(CK.PaintStyle.Stroke);
    shapes.setStrokeWidth(18);
    shapes.setColor([...ink.slice(0, 3), 0.1]);
    drawArt(CK, canvas, art, shapes);

    const small = write(top, 'Text', 52, ink);
    // As large as fits in the space under the first line, with no word cut in two.
    let size = 190;
    let big = write(text, 'Display', size, ink);
    const longest = () => Math.max(...text.split(' ').map((w) => width(w, size)));
    const width = (word, at) => {
      const p = write(word, 'Display', at, ink);
      p.layout(5000);
      return p.getLongestLine();
    };
    while (big.getHeight() > 640 || longest() > SIZE - 2 * EDGE) {
      size -= 6;
      big = write(text, 'Display', size, ink);
    }
    const y = (SIZE - small.getHeight() - 36 - big.getHeight()) / 2;
    canvas.drawParagraph(small, EDGE, y);
    canvas.drawParagraph(big, EDGE, y + small.getHeight() + 36);
    const bytes = surface.makeImageSnapshot().encodeToBytes();
    fs.writeFileSync(path.join(seed, 'images', `${slug}.png`), bytes);
    surface.delete();
  }
  console.log(`Drew ${memes.length} memes`);
}

await main();

// Writes the Aura design system's values, icons and map style for Swift, from design/.
// With --check: changes nothing, and fails when the committed files are out of step.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sources = join(root, 'apps/ios/Packages/LoopiKit/Sources');
const phosphor = join(root, 'apps/site/node_modules/@phosphor-icons/react/dist/defs');

const read = (path) => readFileSync(join(root, path), 'utf8');
const tokens = JSON.parse(read('design/tokens.json'));
const icons = JSON.parse(read('design/icons/icons.json'));

const capital = (word) => word[0].toUpperCase() + word.slice(1);
const camel = (name) =>
  name
    .split('-')
    .map((word, index) => (index ? capital(word) : word))
    .join('');

/** `#RRGGBB` or `#RRGGBBAA` as 0xRRGGBBAA. */
const hex = (color) => `0x${color.slice(1).padEnd(8, 'F').toUpperCase()}`;

const header =
  '// Generated from design/ by scripts/swift-design.mjs. Do not edit; run: make generate\n';

function colors() {
  const lines = Object.entries(tokens.color).flatMap(([group, values]) =>
    Object.entries(values).map(([name, { light, dark }]) => {
      const swiftName = group + capital(name);
      return `    public static var ${swiftName}: AuraColor { AuraColor(light: ${hex(light)}, dark: ${hex(dark)}) }`;
    }),
  );
  return `${header}
import SwiftUI

extension ShapeStyle where Self == AuraColor {
${lines.join('\n')}
}
`;
}

function sizes() {
  const list = (name, values) => `public enum ${name} {
${Object.entries(values)
  .map(([key, value]) => `    public static let ${key}: CGFloat = ${value}`)
  .join('\n')}
}
`;
  const shadows = Object.entries(tokens.shadow).map(
    ([name, { y, blur, color }]) =>
      `    static let ${name} = AuraShadow(y: ${y}, blur: ${blur}, color: AuraColor(light: ${hex(color)}, dark: ${hex(color)}))`,
  );
  return `${header}
import CoreGraphics

${list('Space', tokens.space)}
${list('Radius', tokens.radius)}
${list('Size', tokens.size)}
${list('Blur', tokens.blur)}
extension AuraShadow {
${shadows.join('\n')}
}
`;
}

/** The system text style whose growth fits a size, so large text stays in proportion. */
function growsLike(size) {
  if (size >= 34) return 'largeTitle';
  if (size >= 26) return 'title';
  if (size >= 22) return 'title2';
  if (size >= 20) return 'title3';
  if (size >= 17) return 'body';
  if (size >= 15) return 'subheadline';
  return size >= 13 ? 'footnote' : 'caption';
}

function texts() {
  const lines = Object.entries(tokens.text).map(
    ([name, { font, weight, size, lineHeight, letterSpacing }]) =>
      `    public static let ${name} = AuraText(
        font: .${font.toLowerCase()}, weight: ${weight}, size: ${size}, lineHeight: ${lineHeight ?? 'nil'}, letterSpacing: ${letterSpacing},
        growsLike: .${growsLike(size)})`,
  );
  return `${header}
extension AuraText {
${lines.join('\n')}
}
`;
}

/** The shapes of one Phosphor icon, taken from the package the website uses. */
async function phosphorDrawing(name) {
  const filled = name.endsWith('-fill');
  const file = name
    .replace(/-fill$/, '')
    .split('-')
    .map(capital)
    .join('');
  const { default: weights } = await import(join(phosphor, `${file}.es.js`));
  const shapes = (element) => {
    if (Array.isArray(element)) return element.flatMap(shapes);
    if (!element) return [];
    const { children, ...attributes } = element.props;
    if (typeof element.type !== 'string') return shapes(children);
    const text = Object.entries(attributes).map(([key, value]) => ` ${key}="${value}"`);
    return [`  <${element.type}${text.join('')}/>\n`];
  };
  const drawing = shapes(weights.get(filled ? 'fill' : 'bold')).join('');
  if (!drawing) throw new Error(`Phosphor has no icon called ${name}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256">\n${drawing}</svg>\n`;
}

function iconNames() {
  const lines = [...icons.phosphor, ...icons.own].map((name) =>
    camel(name) === name ? `    case ${name}` : `    case ${camel(name)} = "${name}"`,
  );
  return `${header}
/// Phosphor's icons (Bold for actions, Fill for meaning) and our own.
public enum Icon: String, CaseIterable, Sendable {
${lines.join('\n')}
}
`;
}

const json = (value) =>
  `${JSON.stringify({ ...value, info: { author: 'xcode', version: 1 } }, null, 2)}\n`;

const design = new Map([
  ['Colors.swift', colors()],
  ['Sizes.swift', sizes()],
  ['Texts.swift', texts()],
  ['Icon.swift', iconNames()],
  ['Icons.xcassets/Contents.json', json({})],
  ['Phosphor-MIT.txt', read('design/icons/PHOSPHOR-LICENSE')],
]);
for (const name of [...icons.phosphor, ...icons.own]) {
  const own = icons.own.includes(name);
  const folder = `Icons.xcassets/${name}.imageset`;
  design.set(
    `${folder}/${name}.svg`,
    own ? read(`design/icons/${name}.svg`) : await phosphorDrawing(name),
  );
  design.set(
    `${folder}/Contents.json`,
    json({
      images: [{ filename: `${name}.svg`, idiom: 'universal' }],
      properties: {
        'preserves-vector-representation': true,
        'template-rendering-intent': 'template',
      },
    }),
  );
}

/** What each module's `Generated` folder holds, and nothing else. */
const generated = {
  LoopiDesign: design,
  LoopiMap: new Map([['style.json', read('design/map/style.json')]]),
};

const outOfStep = [];
for (const [module, files] of Object.entries(generated)) {
  const target = join(sources, module, 'Generated');
  const present = existsSync(target)
    ? readdirSync(target, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
        .map((entry) => join(entry.parentPath, entry.name))
    : [];
  const wanted = new Map([...files].map(([path, content]) => [join(target, path), content]));
  for (const path of present) if (!wanted.has(path)) outOfStep.push({ path });
  for (const [path, content] of wanted) {
    if (!present.includes(path) || readFileSync(path, 'utf8') !== content)
      outOfStep.push({ path, content });
  }
}

if (process.argv.includes('--check')) {
  if (outOfStep.length) {
    const names = outOfStep.map(({ path }) => relative(sources, path)).join('\n  ');
    console.error(`These Swift files don't match design/:\n  ${names}\nRun: make generate`);
    process.exit(1);
  }
} else {
  for (const { path, content } of outOfStep) {
    if (content === undefined) {
      rmSync(path);
      continue;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  console.log(`Design system: ${outOfStep.length} files changed`);
}

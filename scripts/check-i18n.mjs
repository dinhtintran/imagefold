import process from 'node:process';
import console from 'node:console';
import fs from 'node:fs';
import ts from 'typescript';
const en = JSON.parse(fs.readFileSync('src/i18n/en.json', 'utf8'));
const translations = {
  fr: JSON.parse(fs.readFileSync('src/i18n/fr.json', 'utf8')),
  es: JSON.parse(fs.readFileSync('src/i18n/es.json', 'utf8')),
  'pt-br': JSON.parse(fs.readFileSync('src/i18n/pt-br.json', 'utf8')),
};
const issues = [];
// Requested meme titles keep their established English names in every locale for recognition/search.
const memeTitles = [
  'memeTemplateDrakeHotlineBling',
  'memeTemplateTwoButtons',
  'memeTemplateDistractedBoyfriend',
  'memeTemplateBernieIAmOnceAgainAskingForYourSupport',
  'memeTemplateUnoDraw25Cards',
  'memeTemplateLeftExit12OffRamp',
  'memeTemplateGruSPlan',
  'memeTemplateEpicHandshake',
  'memeTemplateDisasterGirl',
  'memeTemplateRunningAwayBalloon',
  'memeTemplateSadPabloEscobar',
  'memeTemplateXXEverywhere',
  'memeTemplateMarkedSafeFrom',
  'memeTemplateChangeMyMind',
  'memeTemplateYAllGotAnyMoreOfThat',
  'memeTemplateWomanYellingAtCat',
  'memeTemplateBatmanSlappingRobin',
  'memeTemplateMockingSpongebob',
  'memeTemplateAncientAliens',
  'memeTemplateOneDoesNotSimply',
  'memeTemplateIsThisAPigeon',
  'memeTemplateOprahYouGetA',
  'memeTemplateBikeFall',
  'memeTemplateTheyReTheSamePicture',
  'memeTemplateExpandingBrain',
  'memeTemplateThisIsWhereIDPutMyTrophyIfIHadOne',
];
// These words and product names are spelled the same as in English in that language.
const identicalAllowed = {
  fr: new Set([
    ...memeTitles,
    'contact',
    'logo',
    'position',
    'cloudflareWebAnalytics',
    'facebook',
    'heicShortName',
    'svgShortName',
    'gifShortName',
    'mockupBody',
    'screenshotAuto',
    'screenshotTransparent',
    'screenshotSizePortrait',
    'screenshotSizeWide',
    'screenshotSizeFourK',
    'screenshotSizeStory',
    'screenshotSizeStoryReels',
    'formatConvertOutputSize',
    'blogNavLabel',
    'blogGuideLabel',
    'mergeTransparent',
  ]),
  es: new Set([
    ...memeTitles,
    'legal',
    'original',
    'horizontal',
    'vertical',
    'color',
    'error404',
    'cloudflareWebAnalytics',
    'memeShortName',
    'memeRegionLabel',
    'facebook',
    'heicShortName',
    'svgShortName',
    'gifShortName',
    'blogNavLabel',
    'formatConvertOutputSize',
    'screenshotSizeGeneral',
    'screenshotSizeFourK',
    'screenshotSizePin',
    'screenshotSizeWide',
    'screenshotAuto',
    'metaSoftware',
  ]),
  'pt-br': new Set([
    ...memeTitles,
    'legal',
    'original',
    'horizontal',
    'vertical',
    'cloudflareWebAnalytics',
    'comparisonValue',
    'memeShortName',
    'memeRegionLabel',
    'facebook',
    'heicShortName',
    'svgShortName',
    'gifShortName',
    'blogNavLabel',
    'formatConvertOutputSize',
    'screenshotSizeFourK',
    'screenshotSizePost',
    'screenshotSizeStory',
    'screenshotSizePin',
    'screenshotSizeWide',
    'screenshotAuto',
    'metaSoftware',
    'mockupShortName',
  ]),
};
const parameters = (s) =>
  [...s.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',');
for (const [code, messages] of Object.entries(translations)) {
  for (const key of new Set([...Object.keys(en), ...Object.keys(messages)])) {
    if (!en[key]?.trim() || !messages[key]?.trim())
      issues.push(`Missing ${code} translation: ${key}`);
    else if (en[key] === messages[key] && !identicalAllowed[code].has(key))
      issues.push(`Unreviewed identical ${code} translation: ${key}`);
    else if (parameters(en[key]) !== parameters(messages[key]))
      issues.push(`Parameter mismatch in ${code}: ${key}`);
  }
}
const shared = ['ImageFileWorkspace', 'ImagePreview', 'ImageOrientationMenu', 'FileDetails'];
const tools = [
  'Compressor',
  'Converter',
  'Resizer',
  'Cropper',
  'Rotator',
  'Watermark',
  'Meme',
  'Heic',
  'Svg',
  'Gif',
  'Screenshot',
  'Metadata',
  'Mockup',
  'Merge',
  'Blur',
];
function keysFor(name) {
  const file = `src/components/tool/${name}.tsx`;
  const source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const keys = new Set();
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      node.expression.getText(ast) === 't' &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      const key = node.arguments[0].text;
      if (!en[key]) issues.push(`${file}: unknown key ${key}`);
      keys.add(key);
    }
    if (
      ts.isJsxText(node) &&
      /[A-Za-z]/.test(node.text) &&
      !['JPG', 'PNG', 'WebP', 'X', 'Y', 'px'].includes(node.text.trim())
    )
      issues.push(`${file}: untranslated JSX text ${node.text.trim()}`);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return [...keys];
}
function auditMarkup(file) {
  let source = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.astro'))
    source = source
      .replace(/^---[\s\S]*?---/, (match) => ' '.repeat(match.length))
      .replace(/<!--[\s\S]*?-->/g, (match) => ' '.repeat(match.length));
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const invariant = new Set(['Imagefold', 'JPG', 'PNG', 'WebP', 'X', 'Y', 'px']);
  function visit(node) {
    let parent = node.parent;
    while (parent) {
      if (
        ts.isJsxElement(parent) &&
        ['style', 'script'].includes(parent.openingElement.tagName.getText(ast))
      )
        return;
      parent = parent.parent;
    }
    if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text) && !invariant.has(node.text.trim()))
      issues.push(`${file}: hardcoded text ${node.text.trim()}`);
    if (
      ts.isJsxAttribute(node) &&
      ['aria-label', 'alt', 'title', 'description', 'summary', 'placeholder'].includes(
        node.name.getText(ast),
      ) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      /[A-Za-z]/.test(node.initializer.text) &&
      !invariant.has(node.initializer.text)
    )
      issues.push(`${file}: hardcoded ${node.name.getText(ast)}`);
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
function auditDirectory(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const path = dir + '/' + entry.name;
    if (entry.isDirectory()) auditDirectory(path);
    else if (/\.(astro|tsx)$/.test(path)) auditMarkup(path);
  }
}
for (const dir of ['src/components', 'src/layouts', 'src/views']) auditDirectory(dir);
const sharedKeys = shared.flatMap(keysFor);
const errorKeys = Object.keys(en).filter((k) => k.startsWith('error_'));
const dynamicKeys = ['compressed', 'converted', 'processed', 'top', 'right', 'bottom', 'left'];
const selections = Object.fromEntries(
  tools.map((name) => [
    name.toLowerCase(),
    [
      ...new Set([
        ...sharedKeys,
        ...errorKeys,
        ...dynamicKeys,
        ...(name === 'Cropper'
          ? keysFor('CropSelection')
          : name === 'Watermark'
            ? keysFor('WatermarkPreview')
            : name === 'Compressor'
              ? [
                  ...keysFor('BatchWorkspace'),
                  ...keysFor('CompressBatch'),
                  ...keysFor('CompressSettingsFields'),
                  ...keysFor('CompressResult'),
                ]
              : name === 'Converter'
                ? [...keysFor('BatchWorkspace'), ...keysFor('ConvertBatch')]
                : []),
        ...(name === 'Meme'
          ? [
              ...keysFor('MemePreview'),
              ...Object.keys(en).filter(
                (key) => key.startsWith('memeTemplate') || key.startsWith('memeRegion'),
              ),
            ]
          : []),
        ...(['Heic', 'Svg', 'Gif'].includes(name) ? keysFor('FormatConvertWorkspace') : []),
        ...(name === 'Merge' ? keysFor('MergeList') : []),
        ...(name === 'Blur' ? keysFor('BlurAreas') : []),
        ...(['Screenshot', 'Mockup'].includes(name) ? keysFor('StyleControls') : []),
        ...keysFor(name + 'Workspace'),
      ]),
    ].sort(),
  ]),
);
const generated = `// Generated by check:i18n. Only tool and shared messages are sent to each island.\nimport type { MessageKey } from './translate';\nexport const toolMessageKeys = ${JSON.stringify(selections, null, 2)} as const satisfies Record<string, readonly MessageKey[]>;\n`;
const parameterMap = Object.fromEntries(
  Object.entries(en)
    .filter(([, message]) => parameters(message))
    .map(([key, message]) => [key, parameters(message).split(',')]),
);
const parameterSource = `// Generated by check:i18n from named placeholders.\nexport const messageParameters = ${JSON.stringify(parameterMap, null, 2)} as const;\n`;
if (process.argv.includes('--write')) {
  fs.writeFileSync('src/i18n/tool-keys.ts', generated);
  fs.writeFileSync('src/i18n/message-parameters.ts', parameterSource);
} else {
  const actual = fs.readFileSync('src/i18n/tool-keys.ts', 'utf8');
  const typeSource = fs.readFileSync('src/i18n/message-parameters.ts', 'utf8');
  const parameterAst = ts.createSourceFile(
    'message-parameters.ts',
    typeSource,
    ts.ScriptTarget.Latest,
    true,
  );
  const parameterValues = {};
  function readParameters(node) {
    if (ts.isPropertyAssignment(node) && ts.isArrayLiteralExpression(node.initializer)) {
      parameterValues[node.name.getText(parameterAst).replace(/['"]/g, '')] =
        node.initializer.elements.map((value) => (ts.isStringLiteral(value) ? value.text : ''));
    }
    ts.forEachChild(node, readParameters);
  }
  readParameters(parameterAst);
  if (JSON.stringify(parameterValues) !== JSON.stringify(parameterMap))
    issues.push('Stale translation parameter types; run pnpm check:i18n --write');

  for (const [tool, keys] of Object.entries(selections)) {
    const section = actual.match(new RegExp(String.raw`["']?${tool}["']?: \[([\s\S]*?)\]`))?.[1];
    const present = section ? [...section.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]) : [];
    if (JSON.stringify(present) !== JSON.stringify(keys))
      issues.push(`Stale tool messages: ${tool}; run pnpm check:i18n --write`);
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    `i18n: ${Object.keys(en).length} messages matching in EN, ${Object.keys(translations).join(', ').toUpperCase()}; ${tools.length} scoped tool dictionaries.`,
  );

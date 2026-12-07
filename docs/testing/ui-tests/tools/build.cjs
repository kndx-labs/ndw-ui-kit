// Regenerates ../inventory.md from a UI tests checkout.
//
// Usage: node build.cjs <path to the UI tests checkout> [--json out.json]
//
// inventory.md names the commit the checkout is on, so check out a pushed commit (origin/main).
//
// INVENTORY_MASK: comma-separated words (product and brand names) to leave out of inventory.md and the spec comments.
// Each is written as "Brand", case aside: INVENTORY_MASK=word1,word2 node build.cjs ...
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {extract} = require('./extract.cjs');
const {classify} = require('./classify.cjs');
const {indexTests} = require('./tests-index.cjs');
const {writeReasons} = require('./reasons.cjs');
const {checkReadme} = require('./check-readme.cjs');

const MASK = (process.env.INVENTORY_MASK ?? '').split(',').map((w) => w.trim()).filter(Boolean);
const mask = (s) =>
  MASK.reduce((t, w) => t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), 'Brand'), s);

// Order and titles of the inventory sections; the web interface components and the probable ndw-ui-kit counterparts
const SECTIONS = [
  [
    'input',
    'Text input',
    '`ndw-input`, `ndw-text-area`, `ndw-port-range`, `ndw-password`',
    'input-field, textarea-field, password-input-field',
  ],
  ['field-error', 'Field error / helper message', '`ndw-helper-message`', 'form-field/parts/helper-message'],
  ['select', 'Dropdown', '`ndw-select`, `ndw-input-select`', 'select-field'],
  ['select-multiple', 'Multi-select dropdown', '`ndw-select-multiple`', 'multi-select-field'],
  [
    'labelled field (input or select)',
    'Field found by its label (input or dropdown)',
    '`ndw-input`, `ndw-select`',
    'input-field, select-field',
  ],
  [
    'labelled field (unknown kind)',
    'Field found by its label (kind not known statically)',
    '`ndw-input`, `ndw-select`',
    'input-field, select-field',
  ],
  ['checkbox', 'Checkbox', '`ndw-checkbox`, row checkboxes of `ndw-table`', 'checkbox, checkbox-field'],
  ['switch', 'Switch (toggle)', '`ndw-toggle`', 'toggle, toggle-field'],
  [
    'checkbox or switch (by usage)',
    'Checkbox or switch (found by label)',
    '`ndw-checkbox`, `ndw-toggle`',
    'checkbox, toggle',
  ],
  ['radio', 'Radio buttons', '`ndw-radio-buttons`', 'radio-group, radio-field'],
  ['button', 'Button', '`ndw-button`, `ndw-copy-button`', 'button, icon-button, timing-button'],
  ['picker', 'Picker (segmented buttons)', '`ndw-picker`, `ndw-picker-input`', 'no direct counterpart found'],
  ['save-pattern', 'Save / Cancel / Delete bar', '`ndw-save-pattern`', 'no direct counterpart found (form-container?)'],
  ['tabs', 'Tabs', '`ndw-tabs`', 'tabs'],
  ['table', 'Table', '`ndw-table`, `ndw-paginator`', 'table'],
  ['dialog', 'Dialog', '`ndw-dialog`, `.dialog-content`', 'modal/dialog, modal/drawer'],
  ['notification', 'Notification (toast)', '`ndw-notification`', 'notification'],
  ['help-tooltip', 'Help hint / tooltip', '`ndw-help`, `ndw-tooltip`, tippy.js', 'tooltip, popover'],
  ['link', 'Link', '`ndw-link`, `ndw-router-link`', 'link'],
  ['status', 'Status', '`ndw-status`, status labels of `ndw-toggle`', 'badge / tag?'],
  ['expansion-block', 'Expansion block', '`ndw-expansion-block`', 'accordion'],
  ['file-input', 'File input', '`ndw-file-input`', 'file-upload-field'],
  ['progress', 'Progress', '`ndw-progressbar`, `ndw-progress-circle`', 'progress-bar'],
  ['badge-chip', 'Badge / chip', '`ndw-badge`, `ndw-badge-extender`, chips', 'badge, chip, tag'],
  ['schedule', 'Schedule editor', '`ndw-schedule-select`', 'schedule-editor-field'],
  ['icon', 'Icon', '`ndw-svg-icon`', 'icon'],
  ['heading', 'Heading', 'headings of pages, cards, dialogs', '-'],
  ['list', 'List', 'lists of cards and dialogs', '-'],
  ['text', 'Text', 'any text found with `getByText`', '-'],
  ['switchport', 'Switch ports', '`ndw-switchport`, `ndw-switchport-icon`', '-'],
  ['file-manager', 'File manager', '`ndw-fs-select`, `ndw-fs-tree`, `ndw-file-manager`', '-'],
  ['page-specific', 'Page-specific elements', 'page markup (cards, info rows), not shared components', '-'],
  [
    'unresolved',
    'Not traced to a locator',
    'actions on function parameters and callbacks the extractor could not follow',
    '-',
  ],
];

const LOCATIONS_SHOWN = 2;

function main() {
  const repo = path.resolve(process.argv[2] ?? '');
  if (!process.argv[2] || !fs.existsSync(path.join(repo, 'playwright.config.ts'))) {
    console.error('Usage: node build.cjs <path to the UI tests checkout> [--json out.json]');
    process.exit(1);
  }
  const sha = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
  const date = execFileSync('git', ['-C', repo, 'log', '-1', '--format=%cs'], {encoding: 'utf8'}).trim();

  const data = extract(repo);
  const jsonAt = process.argv.indexOf('--json');
  if (jsonAt !== -1) {
    fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify(data, null, 1));
  }
  const byComponent = classify(data);

  // The first locations with their path in the UI tests checkout; the rest by file name only, to keep the page small
  const full = (at) => `\`${at}\``;
  const plain = (at) => `${path.basename(at.split(':')[0])}:${at.split(':')[1]}`;
  const where = (ats) => {
    const shown = ats.slice(0, LOCATIONS_SHOWN).map(full).join(', ');
    const rest = ats.slice(LOCATIONS_SHOWN);
    return rest.length
      ? `${shown}<details><summary>${rest.length} more</summary>${rest.map(plain).join(', ')}</details>`
      : shown;
  };
  const code = (s) => {
    const escaped = s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
    return escaped.includes('`') ? `\`\` ${escaped} \`\`` : `\`${escaped}\``;
  };
  const total = (o) => Object.values(o).reduce((s, x) => s + x.n, 0);
  const anchor = (title) =>
    title
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, '')
      .trim()
      .replace(/ /g, '-');

  const known = new Set(SECTIONS.map((s) => s[0]));
  const sections = [
    ...SECTIONS,
    ...Object.keys(byComponent)
      .filter((c) => !known.has(c))
      .map((c) => [c, c, '?', '?']),
  ].filter(([key]) => byComponent[key]);

  const md = [];
  md.push('<!-- Generated by tools/build.cjs. Do not edit by hand: regenerate it, see README.md -->');
  md.push('');
  md.push('# UI tests: inventory of UI component usage');
  md.push('');
  md.push(
    `Every locator, action and assertion of the UI tests at \`${sha.slice(0, 7)}\` (${date}), grouped by the UI `
      + 'component it works with. What the groups mean and what each component must keep is in [README.md](README.md).',
  );
  md.push('');
  md.push(
    `Totals: ${data.files} files, ${data.locators.length} locator definitions, ${data.actions.length} actions on locators, `
      + `${data.asserts.length} assertions on locators, ${data.helpers.length} calls of locator helpers.`,
  );
  md.push('');
  md.push('How to read it:');
  md.push('');
  md.push(
    '- **Locator shapes**: a locator chain from its first locator step, with the arguments generalised: `get()` is a '
      + 'localization key looked up in the device dictionary, `literal` a fixed string, `regexp` a regular expression, '
      + '`expr` a variable. Chains built in several steps (a page-object field narrowed in a test) are shown joined.',
  );
  md.push(
    '- **Actions** and **Assertions** are counted on the component the locator points at. A locator that is '
      + 'one of several (a parameter, a conditional) counts for each of them.',
  );
  md.push(
    '- Custom matchers (`toBeRequiredField`, `toHaveItems`...) and helpers (`check`, `combobox`...) are described in README.md.',
  );
  md.push('');
  md.push('| Component | Web interface | ndw-ui-kit (probable) | Locators | Actions | Assertions |');
  md.push('|---|---|---|--:|--:|--:|');
  for (const [key, title, web, kit] of sections) {
    const b = byComponent[key];
    md.push(
      `| [${title}](#${anchor(title)}) | ${web} | ${kit} | ${total(b.locators)} | ${total(b.actions)} | ${
        total(
          b.asserts,
        )
      } |`,
    );
  }

  for (const [key, title, web, kit] of sections) {
    const b = byComponent[key];
    md.push('');
    md.push(`## ${title}`);
    md.push('');
    md.push(`Web interface: ${web}. ndw-ui-kit: ${kit}.`);
    const table = (heading, o, label) => {
      if (!Object.keys(o).length) {
        return;
      }
      md.push('');
      md.push(`### ${heading} (${total(o)})`);
      md.push('');
      md.push(`| Uses | ${label} | Where |`);
      md.push('|--:|---|---|');
      for (const [k, v] of Object.entries(o)) {
        md.push(`| ${v.n} | ${code(k)} | ${where(v.at)} |`);
      }
    };
    table('Locator shapes', b.locators, 'Shape');
    table('Actions', b.actions, 'Action');
    table('Assertions', b.asserts, 'Matcher');
    table('Helpers', b.helpers, 'Helper');
  }
  md.push('');

  const out = path.join(__dirname, '..', 'inventory.md');
  fs.writeFileSync(out, mask(md.join('\n')));
  console.log(`Wrote ${path.relative(process.cwd(), out)}: ${sections.length} components, UI tests ${sha.slice(0, 7)}`);

  // The UI tests each component test is there for, as a comment above it
  const specDir = path.join(__dirname, '../../../../e2e/components');
  const units = indexTests(repo, data).map((u) => ({
    ...u,
    test: mask(u.test),
    steps: u.steps.map((s) => ({...s, step: mask(s.step)})),
  }));
  const {missing, rare} = writeReasons(specDir, units);
  console.log(`Updated the UI tests comments in ${path.relative(process.cwd(), specDir)}`);
  for (const test of missing) {
    console.warn(`No rule in reasons.cjs for ${test}`);
  }
  for (const test of rare) {
    console.warn(`Fewer than 3 UI tests rely on ${test}: consider removing it`);
  }

  // README examples: refresh the copied comment, and check that every example line is still in a spec
  for (const problem of checkReadme({fix: true})) {
    console.warn(problem);
  }
}

main();

// Sorts what extract.cjs found by the UI component each locator points at, and groups the locators by shape:
// the locator chain with its string arguments replaced by their kind (get() for a localization key, literal, regexp...).
//
// The component is decided by the last step of the chain that is not filter/first/last/nth/and/or:
// `row.getByRole('button')` is a button, whatever the row is in. When that step doesn't say it (getByLabel, a CSS class
// of the page), the actions and matchers used on the locator decide: fill -> input, selectOption -> select,
// setChecked/toBeChecked -> checkbox or switch.

// Splits "a.b(x).c(y)" into its steps at top-level dots
function steps(expr) {
  const out = [];
  let depth = 0;
  let cur = '';
  let quote = null;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      cur += ch;
      if (ch === '\\') {
        cur += expr[++i];
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '\'' || ch === '"' || ch === '`') {
      quote = ch;
      cur += ch;
      continue;
    }
    if ('([{'.includes(ch)) {
      depth++;
    }
    if (')]}'.includes(ch)) {
      depth--;
    }
    if (ch === '.' && depth === 0) {
      out.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

const NARROWING = /^(filter|first|last|nth|and|or)\(/;

const argKind = (args) =>
  /^get\(/.test(args) ? 'get()' : /^\/|^new RegExp/.test(args) ? 'regexp' : /^['"`]/.test(args) ? 'literal' : 'expr';

function shapeOfStep(step) {
  const m = step.match(/^(\w+)\((.*)\)$/s);
  if (!m) {
    return step;
  }
  const [, fn, args] = m;
  if (fn === 'getByRole') {
    const role = (args.match(/^'(\w+)'/) || [])[1];
    const opts = (args.match(/\{(.*)\}/s) || [, ''])[1];
    const keys = [...opts.matchAll(/(\w+):/g)].map((x) => x[1]);
    const name = (opts.match(/name: (.*?)(,\s*\w+:|$)/s) || [])[1];
    const parts = keys.map((k) => (k === 'name' ? `name: ${argKind(name ?? '')}` : k));
    if (/\.\.\.\w+/.test(opts)) {
      parts.push('...options');
    }
    return `getByRole('${role}'${parts.length ? `, { ${parts.join(', ')} }` : ''})`;
  }
  if (fn === 'getByTestId') {
    return `getByTestId(${args.replace(/__[\w.${}`]+(['`])/g, '__<control>$1')})`;
  }
  if (['getByLabel', 'getByText', 'getByPlaceholder', 'getByTitle', 'getByAltText'].includes(fn)) {
    return `${fn}(${argKind(args)}${/exact: true/.test(args) ? ', { exact }' : ''})`;
  }
  if (fn === 'combobox') {
    const name = steps(args).length && args.includes(',') ? args.slice(args.indexOf(',') + 1).trim() : '';
    return `combobox(root${name ? `, ${argKind(name)}` : ''})`;
  }
  if (fn === 'locator') {
    return `locator(${args})`;
  }
  if (fn === 'filter') {
    return `filter({ ${[...args.matchAll(/(hasText|hasNotText|has|hasNot|visible):/g)].map((x) => x[1]).join(', ')} })`;
  }
  if (fn === 'nth') {
    return 'nth(i)';
  }
  return `${fn}(${args.length > 60 ? '…' : args})`;
}

// The locator chain from its first locator step (the page or other root dropped), with the arguments generalised
function shape(expr) {
  const all = steps(expr);
  const first = all.findIndex((s) => /^(getBy\w+|locator|frameLocator|combobox)\(/.test(s));
  return (first === -1 ? all : all.slice(first)).map(shapeOfStep).join('.');
}

// What kind of element a locator points at, by its last non-narrowing step
function componentOf(expr, hints) {
  if (/(^|\.)combobox\(/.test(expr)) {
    return 'select';
  }
  const targets = steps(expr).filter((s) => !NARROWING.test(s));
  const last = targets[targets.length - 1] || '';
  const role = (last.match(/^getByRole\('(\w+)'/) || [])[1];

  if (/select-multiple|qa-select-multiple/.test(last)) {
    return 'select-multiple';
  }
  if (/ndw-(input|text-area|select|input-select|select-multiple)-error|ndw-helper-message|helper-message/.test(last)) {
    return 'field-error';
  }
  if (
    ['combobox', 'listbox', 'option'].includes(role)
    || /^locator\(['"`](select|option)|\.ndw-select\b|ndw-select\b|\[name="selectValue"\]/.test(last)
  ) {
    return 'select';
  }
  if (
    role === 'textbox'
    || role === 'spinbutton'
    || role === 'searchbox'
    || /\.ndw-input|ndw-input\b|getByPlaceholder|\.ndw-text-area|textarea|ndw-port-range|ndw-password|input\[name=|input\[type="?(text|password)/
      .test(
        last,
      )
  ) {
    return 'input';
  }
  if (role === 'checkbox' || /ndw-checkbox|element-checkbox|select-all-checkbox|type="checkbox"/.test(last)) {
    return 'checkbox';
  }
  if (role === 'switch' || /ndw-toggle/.test(last)) {
    return 'switch';
  }
  if (role === 'radio' || role === 'radiogroup' || /ndw-radio/.test(last)) {
    return 'radio';
  }
  if (role === 'tab' || role === 'tablist' || /ndw-tabs/.test(last)) {
    return 'tabs';
  }
  if (
    ['table', 'row', 'cell', 'columnheader', 'rowheader', 'grid', 'gridcell'].includes(role)
    || /ndw-table|ndw-paginator|\btbody\b|\btr\b/.test(last)
  ) {
    return 'table';
  }
  if (/ndw-notification|toast/.test(last)) {
    return 'notification';
  }
  if (/ndw-help|tippy|ndw-tooltip|tooltip|-help['$/]/.test(last)) {
    return 'help-tooltip';
  }
  if (role === 'dialog' || /ndw-dialog|dialog-content|-dialog\b|ndw-drawer/.test(last)) {
    return 'dialog';
  }
  if (/save-pattern/.test(last)) {
    return 'save-pattern';
  }
  if (/ndw-picker/.test(last)) {
    return 'picker';
  }
  if (/ndw-copy-button/.test(last) && !/icon|use'/.test(last)) {
    return 'button';
  }
  if (role === 'button' || /ndw-button|\bbutton\b/.test(last)) {
    return 'button';
  }
  if (role === 'link' || /ndw-link|router-link|^locator\('a\b/.test(last)) {
    return 'link';
  }
  if (role === 'status' || /ndw-status/.test(last)) {
    return 'status';
  }
  if (/ndw-expansion-block|accordion/.test(last)) {
    return 'expansion-block';
  }
  if (/ndw-progress|progressbar/.test(last)) {
    return 'progress';
  }
  if (/ndw-file-input|type="?file/.test(last)) {
    return 'file-input';
  }
  if (/ndw-badge|ndw-chip|__chip/.test(last)) {
    return 'badge-chip';
  }
  if (role === 'heading') {
    return 'heading';
  }
  if (role === 'listitem' || role === 'list') {
    return 'list';
  }
  if (/switchport/.test(last)) {
    return 'switchport';
  }
  if (/ndw-schedule/.test(last)) {
    return 'schedule';
  }
  if (/ndw-fs-|file-manager/.test(last)) {
    return 'file-manager';
  }
  if (/svg|icon|'use'|\bimg\b/.test(last) || role === 'img') {
    return 'icon';
  }
  if (hints.has('select') && hints.has('input')) {
    return 'labelled field (input or select)';
  }
  if (hints.has('select')) {
    return 'select';
  }
  if (hints.has('input')) {
    return 'input';
  }
  if (hints.has('checkable')) {
    return 'checkbox or switch (by usage)';
  }
  if (/^getByText|^getByTitle/.test(last)) {
    return 'text';
  }
  if (/^getByLabel/.test(last)) {
    return 'labelled field (unknown kind)';
  }
  return 'page-specific';
}

const hintOf = (method) => {
  if (
    [
      'fill',
      'clear',
      'pressSequentially',
      'type',
      'toBeEditable',
      'toBeRequiredField',
      'toBeNumberRangeField',
      'toBeIpv4Field',
      'toBeIpv6Field',
      'toHaveMaxLength',
    ].includes(method)
  ) {
    return 'input';
  }
  if (['selectOption', 'toHaveItems', 'toBeMultiSelectField'].includes(method)) {
    return 'select';
  }
  if (['check', 'uncheck', 'setChecked', 'isChecked', 'toBeChecked', 'not.toBeChecked'].includes(method)) {
    return 'checkable';
  }
  return null;
};

const isParam = (e) => e.startsWith('<param');

// Groups the extracted data by component: { [component]: { locators, actions, asserts, helpers } },
// each a map of shape or method -> { n, at: [every location] }
function classify(data) {
  const hints = new Map();
  const addHint = (e, h) => {
    if (!h) {
      return;
    }
    if (!hints.has(e)) {
      hints.set(e, new Set());
    }
    hints.get(e).add(h);
  };
  for (const a of data.actions) {
    for (const e of a.resolved) {
      addHint(e, hintOf(a.method));
    }
  }
  for (const a of data.asserts) {
    for (const e of a.resolved) {
      addHint(e, hintOf(a.matcher));
    }
  }
  for (const h of data.helpers) {
    if (['check', 'uncheck'].includes(h.helper)) {
      for (const e of h.resolved.flat()) {
        addHint(e, 'checkable');
      }
    }
  }

  const component = (e) => componentOf(e, hints.get(e) || new Set());
  const by = {};
  const bucket = (c) => (by[c] ??= {locators: {}, actions: {}, asserts: {}, helpers: {}});
  const count = (o, k, at) => {
    o[k] ??= {n: 0, at: []};
    o[k].n++;
    if (!o[k].at.includes(at)) {
      o[k].at.push(at);
    }
  };
  const componentsOf = (resolved) => {
    const cs = new Set(resolved.filter((e) => !isParam(e)).map(component));
    if (!cs.size) {
      cs.add('unresolved');
    }
    return cs;
  };

  for (const l of data.locators) {
    for (const e of l.resolved.length ? l.resolved : [l.expr]) {
      if (isParam(e)) {
        continue;
      }
      count(bucket(component(e)).locators, shape(e), l.at);
    }
  }
  for (const a of data.actions) {
    const withArgs = ['press', 'click', 'waitFor', 'evaluate', 'evaluateAll'].includes(a.method) && a.args.length;
    const key = a.method + (withArgs ? `(${a.args.join(', ').slice(0, 80)})` : '');
    for (const c of componentsOf(a.resolved)) {
      count(bucket(c).actions, key, a.at);
    }
  }
  for (const a of data.asserts) {
    const withArgs = /toHaveClass|toHaveAttribute|toHaveCSS|toHaveJSProperty|toHaveRole/.test(a.matcher);
    const key = a.matcher
      + (withArgs
        ? `(${
          a.args
            .filter((x) => !/^\{.*timeout/.test(x))
            .join(', ')
            .slice(0, 100)
        })`
        : '');
    for (const c of componentsOf(a.resolved)) {
      count(bucket(c).asserts, key, a.at);
    }
  }
  for (const h of data.helpers) {
    const cs = h.helper === 'combobox' ? new Set(['select']) : componentsOf(h.resolved.flat());
    for (const c of cs) {
      count(bucket(c).helpers, h.helper, h.at);
    }
  }

  const sorted = (o) =>
    Object.fromEntries(Object.entries(o).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0])));
  const out = {};
  for (const [c, b] of Object.entries(by)) {
    out[c] = {
      locators: sorted(b.locators),
      actions: sorted(b.actions),
      asserts: sorted(b.asserts),
      helpers: sorted(b.helpers),
    };
  }
  return out;
}

module.exports = {classify, componentOf, shape, steps};

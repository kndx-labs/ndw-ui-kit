// Why each component test exists: the ndw4-pwt tests and steps that rely on the same behaviour. Each component test
// has a rule over the locator records of extract.cjs that a ndw4-pwt test reaches (see tests-index.cjs). The result is
// written as a comment block above the test, starting with "// ndw4-pwt:"; build.cjs keeps it up to date.
const fs = require('fs');
const path = require('path');

// The locator chains of a record: the receiver as written and what it was traced to. A record traced to many chains
// (a parameter of a shared method) says nothing about one test, so its traced chains are left out.
const chains = (r) => {
  const resolved = (r.resolved ?? []).flat();
  return [r.expr, r.recv, r.subject, r.call, ...(resolved.length > 4 ? [] : resolved)].filter(Boolean).join(' | ');
};
const is = (m, v) => (m instanceof RegExp ? m.test(v ?? '') : m === v);
const action = (m, re = /./) => (r) => r.kind === 'actions' && is(m, r.method) && re.test(chains(r));
const assert = (m, re = /./) => (r) => r.kind === 'asserts' && is(m, r.matcher) && re.test(chains(r));
const helper = (m, re = /./) => (r) => r.kind === 'helpers' && is(m, r.helper) && re.test(chains(r));
const uses = (re) => (r) => re.test(chains(r));
const at = (...places) => (r) => places.includes(r.at);
// Rules over the records of a test: some record matches one of fs / for each of fs some record matches it
const any = (...fs) => (recs) => fs.some((f) => recs.some(f));
const all = (...fs) => (recs) => fs.every((f) => recs.some(f));
const either = (...rules) => (recs) => rules.some((rule) => rule(recs));

const COMBOBOX = /combobox\(/;
const MULTI = /select-multiple|getByRole\('listbox'\)/;
const TEXTBOX = /getByRole\('textbox'|getByLabel\(/;
const CHECKBOX = /getByRole\('checkbox'/;
const SWITCH = /getByRole\('switch'/;
const RADIO = /getByRole\('radio'/;
const BUTTON = /getByRole\('button', \{ name/;
const STATE = /^(not\.)?to(BeChecked|BeDisabled|BeEnabled)$/;
const FIELD_MATCHERS =
  /^to(Be(Ipv4|Ipv6|Ipv6Prefix|Ipv6Gateway|NumberRange|MacAddress|Dns|PhoneNumber)Field|BePortRangeFieldWith|HaveMaxLength|BeServerNameOrWorkgroup)$/;
const ROW = /getByRole\('row'[^|]*/;

// Escape in ndw4-pwt: after opening a dropdown, and to close a dialog
const ESCAPE_DROPDOWN = at(
  'tests/Network Rules/InternetSafety/dns-configuration.spec.ts:338',
  'tests/Network Rules/static-routes.spec.ts:799',
  'page-objects/StaticRoutes.ts:382',
  'page-objects/StaticRoutes.ts:497',
);
const ESCAPE_DIALOG = at(
  'tests/Network Rules/Firewall/firewall.spec.ts:262',
  'tests/Network Rules/Firewall/firewall.spec.ts:436',
  'tests/My Networks and Wi-Fi/client-lists.spec.ts:218',
  'tests/My Networks and Wi-Fi/home-segment.spec.ts:146',
  'tests/Management/Applications/personal-cloud.spec.ts:150',
);

// spec file › test title: what the ndw4-pwt tests do, and which records show it. `none` explains a test that no
// ndw4-pwt test needs yet.
const RULES = {
  'select-field.spec.ts': {
    'Dropdown is a combobox named by its label and shows the selected option': {
      what: 'read the value of a dropdown',
      match: any(assert('toHaveValue', COMBOBOX), assert(/toHaveText/, /option:checked/)),
    },
    'Option is picked with selectOption() by its label or value': {
      what: 'pick an option of a dropdown with selectOption()',
      match: any(action('selectOption', COMBOBOX)),
    },
    'Click opens the listbox and an option is picked by its name': {
      what: 'open a dropdown with a click and pick an option from its list',
      match: any(action('click', /ndw-select__(input|item|icon)/), action('click', COMBOBOX)),
    },
    'Opened listbox marks the selected option': {
      what: 'check which option of a dropdown is selected',
      match: any(assert(/toHaveText/, /option:checked/), action('inputValue', COMBOBOX)),
    },
    'Listbox lists the offered options, without hidden ones': {
      what: 'check the options a dropdown offers',
      match: any(assert('toHaveItems'), assert(/toHaveCount|toHaveText/, /combobox\(.*\.locator\('option'\)/)),
    },
    'Escape closes the listbox without changing the value': {
      what: 'close an open dropdown list with Escape',
      match: any(ESCAPE_DROPDOWN),
    },
    'Disabled dropdown is disabled for assistive technology and does not open': {
      what: 'check that a dropdown is disabled or enabled',
      match: any(assert(/toBeDisabled|toBeEnabled/, COMBOBOX)),
    },
    'Required dropdown keeps its label as the name and is marked required': {
      what: 'find a dropdown by its label: a "*" in the name would break them',
      match: any(action(/./, /combobox\([^)]*get\(/), assert(/./, /combobox\([^)]*get\(/)),
    },
    'Required dropdown left empty shows its error as the accessible description': {
      what: 'read the error of a dropdown',
      match: any(uses(/select-error__/)),
    },
  },
  'multi-select-field.spec.ts': {
    'Multi-select is a combobox named by its label, its listbox allows several options': {
      what: 'use a multi-select dropdown',
      match: any(assert('toBeMultiSelectField'), uses(MULTI)),
    },
    'Options are toggled in the listbox by their name': {
      what: 'open a multi-select dropdown and tick its options',
      match: any(helper(/check/, /select-all-options/), action('click', MULTI)),
    },
    'Required multi-select keeps its label as the name and is marked required': {
      what: 'find a multi-select dropdown by its label',
      match: any(uses(/\[label="[^"]+"\]'?\)?\.getByRole\('listbox'\)|select-multiple/)),
    },
  },
  'input-field.spec.ts': {
    'Text field is a textbox named by its label and takes a value': {
      what: 'fill a text field found by its label',
      match: any(action('fill', TEXTBOX)),
    },
    'Error of an invalid field is its accessible description': {
      what: 'read the error of a text field',
      match: any(assert(/toHaveText|toContainText|toBeVisible/, /input-error__/), assert(FIELD_MATCHERS)),
    },
    'Error appears and goes away as the value changes': {
      what: 'check that an error appears for a wrong value and goes away for a right one',
      match: either(
        any(assert(FIELD_MATCHERS)),
        all(assert(/toHaveText|toBeVisible/, /input-error__/), assert('toBeHidden', /input-error__/)),
      ),
    },
    'Required field keeps its label as the name and is marked required': {
      what: 'check required text fields with toBeRequiredField()',
      match: any(assert('toBeRequiredField')),
    },
    'Buttons inside fields have accessible names': {
      what: 'click a button inside a field: copy, show password',
      match: any(helper('checkCopyButton'), assert('toBePasswordField')),
    },
  },
  'password-input-field.spec.ts': {
    'Password is hidden and the toggle button shows and hides it': {
      what: 'show and hide a password with toBePasswordField()',
      match: any(assert('toBePasswordField')),
    },
    'Toggle button is named in every state of the field': {
      what: 'find the show / hide password button by its name',
      match: any(assert('toBePasswordField')),
    },
    'Required password left empty shows its error as the accessible description': {
      what: 'check that a password field is required',
      match: any(assert('toBeRequiredField', /password|psk|key'/i)),
    },
  },
  'textarea.spec.ts': {
    'Text area is a textbox named by its label and takes several lines': {
      what: 'use a text area',
      match: any(uses(/text-area/)),
    },
    'Error of an invalid text area is its accessible description': {
      what: 'read the error of a text area',
      match: any(uses(/text-area-error__/)),
    },
  },
  'checkbox.spec.ts': {
    'Checkbox is checked and unchecked by its label': {
      what: 'check and uncheck a checkbox',
      match: any(helper(/^(un)?check$/, CHECKBOX), action('setChecked', CHECKBOX)),
    },
    'Name is the label, the secondary text is the description': {
      what: 'find a checkbox by its exact label',
      match: any(uses(/getByRole\('checkbox', \{ name: [^}]*exact/)),
    },
    'Clicking the label toggles the checkbox': {
      what: 'find a checkbox or a switch by its label with getByLabel()',
      match: any(helper(/^(un)?check$/, /getByLabel\(/), assert(STATE, /getByLabel\(/)),
    },
    'Checked and disabled states are exposed': {
      what: 'check the state of a checkbox',
      match: any(assert(STATE, CHECKBOX)),
    },
    'Parent checkbox checks its children and shows a partial selection': {
      what: 'select all with a parent checkbox',
      match: any(assert('toHaveRowActions'), uses(/select-all-checkbox|select-all-options/)),
    },
  },
  'toggle.spec.ts': {
    'Switch is turned on and off by its label': {
      what: 'turn a switch on and off',
      match: any(helper(/^(un)?check$/, SWITCH), action('setChecked', SWITCH), action('click', SWITCH)),
    },
    'Switch without a visible label still has a name': {
      what: 'find a switch without a label inside its row or card',
      match: any(uses(/getByRole\('switch'\)/)),
    },
    'Checked and disabled states are exposed': {what: 'check the state of a switch', match: any(assert(STATE, SWITCH))},
    'External label names the switch': {
      what: 'find a checkbox or a switch by its label with getByLabel()',
      match: any(helper(/^(un)?check$/, /getByLabel\(/), assert(STATE, /getByLabel\(/)),
    },
  },
  'radio.spec.ts': {
    'Picking a radio button unchecks the other one': {
      what: 'pick a radio button',
      match: any(action(/check|click/, RADIO), helper('check', RADIO)),
    },
    'Name is the label, the secondary text is the description': {
      what: 'find a radio button by its label',
      match: any(uses(/getByRole\('radio', \{ name/)),
    },
    'Checked and disabled states are exposed': {
      what: 'check the state of a radio button',
      match: any(assert(STATE, RADIO)),
    },
  },
  'button.spec.ts': {
    'Button is found by its name and can be disabled': {
      what: 'check that a button is enabled or disabled',
      match: any(assert(/toBeDisabled|toBeEnabled/, BUTTON)),
    },
    'Button with an icon is named by its text only': {
      what: 'find a button by its exact name',
      match: any(uses(/getByRole\('button', \{ name: [^}]*exact/)),
    },
    'Icon-only buttons have accessible names': {
      what: 'click an icon button found by CSS or position, because it has no name',
      match: any(
        action('click', /\[icon=|__icon|__close|getByRole\('button'\)\.(filter\(\{ hasText: \/\^\$\/|first|last|nth)/),
      ),
    },
  },
  'tabs.spec.ts': {
    'Tab is selected by a click on its name': {
      what: 'switch tabs by name',
      match: any(helper('clickOnTab'), action('click', /getByRole\('tab'/)),
    },
    'Disabled tab can not be selected': {
      what: 'check which tab is active',
      match: any(assert(/toHaveClass|toHaveAttribute/, /getByRole\('tab'/)),
    },
    'Tab with a counter is named by its title only': {
      what: 'find a tab by its name',
      match: any(uses(/getByRole\('tab', \{ name/)),
    },
  },
  'test-ids.spec.ts': {
    // The field matchers look an error up by its test id when it isn't next to the input, as with ndw-ui-kit fields
    'Error of a text field has the test id ndw-input-error__<control name>': {
      what: 'find the error of a text field by its test id',
      match: any(uses(/input-error__/), assert(FIELD_MATCHERS), assert('toBeRequiredField')),
    },
    'Error of a text area has the test id ndw-text-area-error__<control name>': {
      what: 'find the error of a text area by its test id',
      match: any(uses(/text-area-error__/)),
    },
    'Error of a dropdown has the test id ndw-select-error__<control name>': {
      what: 'find the error of a dropdown by its test id',
      match: any(uses(/select-error__/)),
    },
    'Table checkboxes have the test ids <table id>-element-checkbox and -select-all-checkbox': {
      what: 'find table checkboxes by their test ids',
      match: any(assert('toHaveRowActions'), uses(/element-checkbox|select-all-checkbox/)),
    },
  },
  'table.spec.ts': {
    'Row is found by its text and its cells by role': {
      what: 'find a row by its text and read its cells',
      match: all(uses(ROW), uses(/getByRole\('cell'/)),
    },
    'Row checkboxes and the Select all checkbox are named': {
      what: 'select table rows with their checkboxes',
      match: any(assert('toHaveRowActions'), uses(/getByRole\('row'[^|]*getByRole\('checkbox'/)),
    },
    'Select all checks every row and a deselected row clears it': {
      what: 'select all rows of a table',
      match: any(assert('toHaveRowActions'), uses(/select-all-checkbox/)),
    },
    'Row switch is named': {
      what: 'turn a row on and off with its switch',
      match: any(uses(/getByRole\('row'[^|]*getByRole\('switch'/)),
    },
    'Row buttons are named after the row': {
      what: 'click a button of a row',
      match: any(uses(/getByRole\('row'[^|]*getByRole\('button'/)),
    },
    'Sorting by a column is exposed with aria-sort': {
      what: 'sort a table with toBeSortableBy()',
      match: any(assert('toBeSortableBy')),
    },
    'Deleting a row removes only that row': {
      what: 'delete table rows',
      match: any(assert('toHaveRowActions'), action('click', /getByRole\('row'[^|]*(delete|remove)/i)),
    },
  },
  'dialog.spec.ts': {
    'Dialog is named by its title and closed by its Close button': {
      what: 'close a dialog with its close button',
      match: any(uses(/dialog-content__top__close/)),
    },
    'Escape closes the dialog': {what: 'close a dialog with Escape', match: any(ESCAPE_DIALOG)},
    'Confirmation dialog offers named buttons': {
      what: 'confirm or cancel in a dialog',
      match: any(assert('toHaveRowActions'), uses(/getByRole\('button', \{ name: get\('confirm'\)/)),
    },
    'Fields of a form dialog are found inside the dialog': {
      what: 'fill fields inside a dialog',
      match: any(uses(/dialog-content[^|]*getByRole\('(textbox|checkbox|switch|radio)'|combobox\([^|]*dialog/)),
    },
  },
  'notification.spec.ts': {
    'Notification is a status or an alert with its text': {
      what: 'read or close a notification',
      match: any(uses(/ndw-notification/)),
    },
  },
  'link-accordion-progress.spec.ts': {
    'Router link is found by its name and leads to its route': {
      what: 'check where a link leads',
      match: any(assert(/toHaveAttribute/, /getByRole\('link'|ndw-link|router-link/)),
    },
    'Accordion item is a named button that expands its region': {
      what: 'open an expansion block',
      match: any(uses(/expansion-block/)),
    },
    'Progress bar is named and exposes its value': {
      what: 'read a progress bar',
      match: any(uses(/ndw-progress(bar|-circle)/)),
    },
  },
  'tooltip-popover.spec.ts': {
    'Tooltip bound to an icon can be reached by a named control': {
      what: 'click a help icon found by CSS',
      match: any(uses(/ndw-help(__icon|__question|'|\))/)),
    },
    'Popover opens and closes with its trigger': {
      what: 'open a help hint and read it',
      match: any(helper('checkHintButton'), uses(/tippy-content|ndw-help__mobile-content/)),
    },
  },
};

// The test or the steps of a test that match, keeping only the steps when the match is inside them. A hit is direct
// when the test file itself does it, not only a page-object method the test calls; direct hits come first.
function matches(units, rule) {
  const hits = [];
  const name = (...parts) => parts.join(' › ').replace(/`/g, '');
  const hit = (t, unit, title) => ({
    file: t.file,
    line: unit.line,
    test: t,
    name: title,
    direct: rule.match(unit.recs.filter((r) => r.file === t.file)),
  });
  for (const t of units) {
    if (!rule.match(t.recs)) {
      continue;
    }
    const steps = t.steps.filter((s) => rule.match(s.recs));
    if (steps.length) {
      for (const s of steps) {
        hits.push(hit(t, s, name(t.test, s.step)));
      }
    } else {
      hits.push(hit(t, t, name(t.test)));
    }
  }
  return [...hits.filter((h) => h.direct), ...hits.filter((h) => !h.direct)];
}

// Up to three examples, from different files when there are
function examples(hits, n = 3) {
  const picked = [];
  const files = new Set();
  for (const h of hits) {
    if (picked.length < n && !files.has(h.file)) {
      (picked.push(h), files.add(h.file));
    }
  }
  for (const h of hits) {
    if (picked.length < n && !picked.includes(h)) {
      picked.push(h);
    }
  }
  return picked;
}

function commentFor(rule, units) {
  if (rule.none) {
    return ['// ndw4-pwt: no test needs this yet.', `//   ${rule.none}`];
  }
  const hits = matches(units, rule);
  if (!hits.length) {
    return [`// ndw4-pwt: no test does this yet (${rule.what})`];
  }
  const tests = new Set(hits.map((h) => h.test)).size;
  const lines = [`// ndw4-pwt: ${tests} ${tests === 1 ? 'test' : 'tests'} ${rule.what}, e.g.`];
  for (const h of examples(hits)) {
    const line = `//   ${path.basename(h.file)}: ${h.name}`;
    lines.push(line.length > 120 ? `${line.slice(0, 119)}…` : line);
  }
  return lines;
}

// A component test is kept when at least this many ndw4-pwt tests rely on the same behaviour
const MIN_TESTS = 3;

const countTests = (rule, units) => (rule.none ? 0 : new Set(matches(units, rule).map((h) => h.test)).size);

// Rewrites the "// ndw4-pwt:" block above every test of the component specs. Returns the tests without a rule, and
// the tests fewer than MIN_TESTS ndw4-pwt tests rely on.
function writeReasons(specDir, units) {
  const missing = [];
  const rare = [];
  for (const file of fs.readdirSync(specDir).filter((f) => f.endsWith('.spec.ts'))) {
    const rules = RULES[file] ?? {};
    const src = fs.readFileSync(path.join(specDir, file), 'utf8').split('\n');
    const out = [];
    for (const line of src) {
      const m = /^test\('((?:[^'\\]|\\.)*)'/.exec(line);
      if (m) {
        // Drop the previous block: "// ndw4-pwt:" and its "//   " lines right above the test
        let i = out.length;
        while (i > 0 && /^\/\/ {3}/.test(out[i - 1])) {
          i--;
        }
        if (i > 0 && out[i - 1].startsWith('// ndw4-pwt:')) {
          out.splice(i - 1);
        }
        const title = m[1].replace(/\\'/g, '\'');
        const rule = rules[title];
        if (rule) {
          out.push(...commentFor(rule, units));
          const tests = countTests(rule, units);
          if (tests < MIN_TESTS) {
            rare.push(`${file} › ${title} (${tests})`);
          }
        } else {
          missing.push(`${file} › ${title}`);
        }
      }
      out.push(line);
    }
    fs.writeFileSync(path.join(specDir, file), out.join('\n'));
  }
  return {missing, rare};
}

module.exports = {RULES, matches, writeReasons};

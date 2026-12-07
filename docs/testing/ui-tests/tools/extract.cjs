// Extracts every locator definition, locator action, assertion and locator helper call from a UI tests checkout,
// and traces the receiver of each action and assertion back to the locator expression(s) that built it.
// It uses the TypeScript compiler of the UI tests checkout (run `npm ci` there first).
//
// Usage: node extract.cjs <path to the UI tests checkout> [out.json]
const path = require('path');
const fs = require('fs');

function extract(repoPath) {
  const repo = path.resolve(repoPath);
  const ts = require(path.join(repo, 'node_modules/typescript'));

  const cfgPath = path.join(repo, 'tsconfig.json');
  const cfg = ts.getParsedCommandLineOfConfigFile(
    cfgPath,
    {},
    {...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {}},
  );
  const files = cfg.fileNames.filter(
    (f) => /\/(page-objects|tests|util)\//.test(f) || /globalSetup|customLayout/.test(f),
  );
  const program = ts.createProgram(files, cfg.options);
  const checker = program.getTypeChecker();
  const sources = program.getSourceFiles().filter((sf) => files.includes(sf.fileName));

  const LOCATOR_METHODS = new Set([
    'getByRole',
    'getByTestId',
    'getByLabel',
    'getByText',
    'getByPlaceholder',
    'getByTitle',
    'getByAltText',
    'locator',
    'filter',
    'and',
    'or',
    'nth',
    'first',
    'last',
    'frameLocator',
    'contentFrame',
    'owner',
  ]);
  const ACTIONS = new Set([
    'click',
    'dblclick',
    'fill',
    'clear',
    'type',
    'pressSequentially',
    'press',
    'check',
    'uncheck',
    'setChecked',
    'selectOption',
    'selectText',
    'hover',
    'focus',
    'blur',
    'tap',
    'dragTo',
    'setInputFiles',
    'dispatchEvent',
    'scrollIntoViewIfNeeded',
    'waitFor',
    'evaluate',
    'evaluateAll',
    'evaluateHandle',
    'inputValue',
    'textContent',
    'innerText',
    'innerHTML',
    'allTextContents',
    'allInnerTexts',
    'getAttribute',
    'isChecked',
    'isVisible',
    'isHidden',
    'isEnabled',
    'isDisabled',
    'isEditable',
    'count',
    'boundingBox',
    'screenshot',
    'all',
    'ariaSnapshot',
    'elementHandle',
    'elementHandles',
  ]);
  const HELPERS = new Set([
    'check',
    'uncheck',
    'combobox',
    'checkHintButton',
    'checkCopyButton',
    'clickOnTab',
    'dragAndDrop',
    'fillForm',
    'checkFormValues',
    'checkIpv6Field',
  ]);

  const rel = (sf) => path.relative(repo, sf.fileName);
  const lineOf = (node) => node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const where = (node) => `${rel(node.getSourceFile())}:${lineOf(node)}`;
  const text = (node) =>
    node.getText().replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/\. /g, '.');

  const isLocatorType = (node) => {
    try {
      const t = checker.getTypeAtLocation(node);
      const s = checker.typeToString(t);
      return /\bLocator\b/.test(s);
    } catch {
      return false;
    }
  };

  // Outermost locator chain: a call to a locator method whose parent is not a further locator call on it
  const isLocatorCall = (node) =>
    ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && LOCATOR_METHODS.has(node.expression.name.text);

  // object-literal property assignments indexed by the symbol of the property they contextually implement
  const contextualAssignments = new Map();
  const add = (map, k, v) => {
    if (!map.has(k)) {
      map.set(k, []);
    }
    map.get(k).push(v);
  };
  for (const sf of sources) {
    const visit = (node) => {
      if (
        (ts.isPropertyAssignment(node) || ts.isShorthandPropertyAssignment(node))
        && ts.isObjectLiteralExpression(node.parent)
      ) {
        const ct = checker.getContextualType(node.parent);
        if (ct) {
          const name = node.name.getText();
          const prop = ct.getProperty(name);
          if (prop) {
            add(contextualAssignments, prop, node);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }

  const callSites = new Map();
  for (const sf of sources) {
    const v = (n) => {
      if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
        const ce = n.expression;
        let sym = checker.getSymbolAtLocation(ts.isPropertyAccessExpression(ce) ? ce.name : ce);
        if (sym && sym.flags & ts.SymbolFlags.Alias) {
          sym = checker.getAliasedSymbol(sym);
        }
        for (const d of sym?.declarations ?? []) {
          const fn =
            (ts.isVariableDeclaration(d) || ts.isPropertyAssignment(d) || ts.isPropertyDeclaration(d)) && d.initializer
              ? d.initializer
              : d;
          add(callSites, fn, n);
        }
      }
      ts.forEachChild(n, v);
    };
    v(sf);
  }
  const memo = new Map();
  function resolve(expr, depth = 0, seen = new Set()) {
    if (!expr || depth > 12) {
      return [];
    }
    while (
      ts.isParenthesizedExpression(expr)
      || ts.isAwaitExpression(expr)
      || ts.isAsExpression(expr)
      || ts.isNonNullExpression(expr)
      || ts.isTypeAssertionExpression?.(expr)
      || ts.isSatisfiesExpression?.(expr)
    ) {
      expr = expr.expression;
    }
    if (memo.has(expr)) {
      return memo.get(expr);
    }
    if (seen.has(expr)) {
      return [];
    }
    seen.add(expr);
    let out = [];
    if (ts.isArrayLiteralExpression(expr)) {
      for (const e of expr.elements) {
        out.push(...resolve(ts.isSpreadElement(e) ? e.expression : e, depth + 1, seen));
      }
    } else if (ts.isObjectLiteralExpression(expr) && depth > 0) {
      for (const p of expr.properties) {
        if (ts.isPropertyAssignment(p)) {
          out.push(...resolve(p.initializer, depth + 1, seen));
        }
      }
    } else if (ts.isConditionalExpression(expr)) {
      out = [...resolve(expr.whenTrue, depth + 1, seen), ...resolve(expr.whenFalse, depth + 1, seen)];
    } else if (
      ts.isBinaryExpression(expr)
      && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(expr.operatorToken.kind)
    ) {
      out = [...resolve(expr.left, depth + 1, seen), ...resolve(expr.right, depth + 1, seen)];
    } else if (isLocatorCall(expr)) {
      // find the root of the chain and resolve it if it's not page
      let root = expr;
      while (isLocatorCall(root)) {
        root = root.expression.expression;
      }
      const chain = text(expr).slice(text(root).length);
      const rootText = text(root);
      if (
        /^(this\.)?page$|^page$|\.page$|^frame|^popup|^newPage|^(this\.)?root$/.test(rootText)
        || !isLocatorType(root)
      ) {
        out = [{expr: text(expr), at: where(expr)}];
      } else {
        const bases = resolve(root, depth + 1, seen);
        out = bases.length
          ? bases.map((b) => ({expr: b.expr + chain, at: where(expr), via: b.at}))
          : [{expr: text(expr), at: where(expr)}];
      }
    } else if (ts.isCallExpression(expr)) {
      // call returning a Locator: resolve the function's return statements
      const callee = expr.expression;
      const name = ts.isPropertyAccessExpression(callee)
        ? callee.name.text
        : ts.isIdentifier(callee)
        ? callee.text
        : '';
      if (name === 'combobox') {
        out = [{expr: text(expr), at: where(expr)}];
      } else {
        let sym = checker.getSymbolAtLocation(ts.isPropertyAccessExpression(callee) ? callee.name : callee);
        if (sym && sym.flags & ts.SymbolFlags.Alias) {
          sym = checker.getAliasedSymbol(sym);
        }
        for (const d of sym?.declarations ?? []) {
          const fn = ts.isVariableDeclaration(d) || ts.isPropertyAssignment(d) || ts.isPropertyDeclaration(d)
            ? d.initializer
            : d;
          if (!fn || !('body' in fn) || !fn.body) {
            continue;
          }
          if (!ts.isBlock(fn.body)) {
            out.push(...resolve(fn.body, depth + 1, seen));
            continue;
          }
          const visitR = (n) => {
            if (ts.isReturnStatement(n) && n.expression) {
              out.push(...resolve(n.expression, depth + 1, seen));
            }
            if (!ts.isFunctionLike(n)) {
              ts.forEachChild(n, visitR);
            }
          };
          ts.forEachChild(fn.body, visitR);
        }
        out = out.map((o) => ({...o, expr: o.expr, call: text(expr)}));
      }
    } else if (ts.isIdentifier(expr) || ts.isPropertyAccessExpression(expr) || ts.isElementAccessExpression(expr)) {
      let sym;
      if (ts.isElementAccessExpression(expr)) {
        // inputs[name] / arr[0]: resolve all properties of the object type that are Locators
        const t = checker.getTypeAtLocation(expr.expression);
        const arg = expr.argumentExpression;
        if (ts.isStringLiteral(arg) || ts.isNumericLiteral(arg)) {
          sym = t.getProperty(arg.text);
        }
        if (!sym) {
          for (const p of t.getProperties()) {
            for (const d of p.declarations ?? []) {
              out.push(...resolveDecl(d, p, depth, seen));
            }
          }
          out = out.map((o) => ({...o, dynamic: text(expr)}));
        }
      } else {
        sym = checker.getSymbolAtLocation(ts.isPropertyAccessExpression(expr) ? expr.name : expr);
      }
      if (sym && sym.flags & ts.SymbolFlags.Alias) {
        sym = checker.getAliasedSymbol(sym);
      }
      if (sym) {
        if (ts.isIdentifier(expr) && ts.isShorthandPropertyAssignment(expr.parent)) {
          sym = checker.getShorthandAssignmentValueSymbol(expr.parent) ?? sym;
        }
        for (const d of sym.declarations ?? []) {
          out.push(...resolveDecl(d, sym, depth, seen));
        }
      }
    }
    // dedupe
    const uniq = [];
    const keys = new Set();
    for (const o of out) {
      const k = o.expr + '@' + o.at;
      if (!keys.has(k)) {
        keys.add(k);
        uniq.push(o);
      }
    }
    memo.set(expr, uniq);
    return uniq;
  }

  function resolveDecl(d, sym, depth, seen) {
    const out = [];
    if (ts.isVariableDeclaration(d) && d.initializer) {
      if (ts.isIdentifier(d.name)) {
        out.push(...resolve(d.initializer, depth + 1, seen));
      }
    } else if (ts.isBindingElement(d)) {
      // const { a } = obj  /  const { a: b } = obj  / function param destructuring ({ page }) -> skip
      const pattern = d.parent;
      const holder = pattern.parent;
      const propName = (d.propertyName ?? d.name).getText();
      if (ts.isObjectBindingPattern(pattern)) {
        const t = checker.getTypeAtLocation(pattern);
        const p = t.getProperty(propName);
        if (p) {
          for (const pd of p.declarations ?? []) {
            out.push(...resolveDecl(pd, p, depth + 1, seen));
          }
        }
      } else if (ts.isArrayBindingPattern(pattern) && ts.isVariableDeclaration(holder) && holder.initializer) {
        out.push(...resolve(holder.initializer, depth + 1, seen).map((o) => ({...o, destructured: true})));
      }
    } else if (ts.isPropertyAssignment(d)) {
      out.push(...resolve(d.initializer, depth + 1, seen));
    } else if (ts.isShorthandPropertyAssignment(d)) {
      const vs = checker.getShorthandAssignmentValueSymbol(d);
      for (const vd of vs?.declarations ?? []) {
        out.push(...resolveDecl(vd, vs, depth + 1, seen));
      }
    } else if (ts.isPropertyDeclaration(d)) {
      if (d.initializer) {
        out.push(...resolve(d.initializer, depth + 1, seen));
      }
      const cls = d.parent;
      const name = d.name.getText();
      const visitC = (n) => {
        if (
          ts.isBinaryExpression(n)
          && n.operatorToken.kind === ts.SyntaxKind.EqualsToken
          && ts.isPropertyAccessExpression(n.left)
          && n.left.expression.kind === ts.SyntaxKind.ThisKeyword
          && n.left.name.text === name
        ) {
          out.push(...resolve(n.right, depth + 1, seen));
        }
        ts.forEachChild(n, visitC);
      };
      ts.forEachChild(cls, visitC);
      // subclasses assigning the same field
    } else if (ts.isPropertySignature(d)) {
      for (const a of contextualAssignments.get(sym) ?? []) {
        if (ts.isPropertyAssignment(a)) {
          out.push(...resolve(a.initializer, depth + 1, seen));
        } else {
          out.push(...resolve(a.name, depth + 1, seen));
        }
      }
    } else if (ts.isGetAccessorDeclaration(d) && d.body) {
      const visitR = (n) => {
        if (ts.isReturnStatement(n) && n.expression) {
          out.push(...resolve(n.expression, depth + 1, seen));
        }
        if (!ts.isFunctionLike(n)) {
          ts.forEachChild(n, visitR);
        }
      };
      ts.forEachChild(d.body, visitR);
    } else if (ts.isParameter(d)) {
      const fn = d.parent;
      const idx = fn.parameters.indexOf(d);
      const sites = callSites.get(fn) ?? [];
      let got = [];
      if (depth < 6) {
        for (const c of sites) {
          const a = c.arguments?.[idx];
          if (a) {
            got.push(...resolve(a, depth + 2, new Set()));
          }
        }
      }
      got = got.filter((o) => !o.param);
      if (got.length) {
        out.push(...got.map((o) => ({...o, viaParam: d.name.getText()})));
      } else {
        out.push({expr: `<param ${d.name.getText()}>`, at: where(d), param: true});
      }
    } else if (
      ts.isVariableDeclaration(d)
      && !d.initializer
      && ts.isVariableDeclarationList(d.parent)
      && ts.isForOfStatement(d.parent.parent)
    ) {
      out.push(...resolve(d.parent.parent.expression, depth + 1, seen).map((o) => ({...o, iterated: true})));
    }
    return out;
  }

  const locators = [];
  const actions = [];
  const asserts = [];
  const helpers = [];
  const keyboard = [];

  for (const sf of sources) {
    const visit = (node) => {
      if (
        isLocatorCall(node)
        && !(isLocatorCall(node.parent?.parent) && node.parent.parent.expression.expression === node)
      ) {
        // outermost chain on this node (parent call isn't a locator method on top of us)
        const p = node.parent;
        const outer = ts.isPropertyAccessExpression(p) && isLocatorCall(p.parent) && p.parent.expression === p;
        if (!outer && isLocatorType(node)) {
          const r = resolve(node);
          locators.push({at: where(node), expr: text(node), resolved: r.map((o) => o.expr)});
        }
      }
      // combobox(root, name): the UI tests' helper for the hidden native <select> of ndw-select
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'combobox') {
        const p = node.parent;
        const chained = ts.isPropertyAccessExpression(p) && isLocatorCall(p.parent) && p.parent.expression === p;
        if (!chained) {
          locators.push({at: where(node), expr: text(node), resolved: [text(node)]});
        }
      }
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
        const m = node.expression.name.text;
        const recv = node.expression.expression;
        if (ACTIONS.has(m) && isLocatorType(recv)) {
          actions.push({
            at: where(node),
            method: m,
            recv: text(recv),
            args: node.arguments.map(text),
            resolved: resolve(recv).map((o) => o.expr),
          });
        }
        if (
          /^page\.(keyboard|mouse)$|\.page\.(keyboard|mouse)$|^(this\.)?page\.(keyboard|mouse)$/.test(text(recv))
          || /\.(keyboard|mouse)$/.test(text(recv))
        ) {
          keyboard.push({at: where(node), call: text(node)});
        }
      }
      // expect(subject, msg?)[.not|.soft].matcher(...)
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
        let target = node.expression.expression;
        const matcher = node.expression.name.text;
        let negated = false;
        if (ts.isPropertyAccessExpression(target) && target.name.text === 'not') {
          negated = true;
          target = target.expression;
        }
        if (ts.isCallExpression(target)) {
          const ce = target.expression;
          const ename = ts.isIdentifier(ce)
            ? ce.text
            : ts.isPropertyAccessExpression(ce) && ts.isIdentifier(ce.expression) && ce.expression.text === 'expect'
            ? 'expect.' + ce.name.text
            : '';
          if (/^expect(\.soft)?$/.test(ename) && target.arguments.length) {
            const subj = target.arguments[0];
            if (isLocatorType(subj)) {
              asserts.push({
                at: where(node),
                matcher: (negated ? 'not.' : '') + matcher,
                subject: text(subj),
                args: node.arguments.map(text),
                resolved: resolve(subj).map((o) => o.expr),
              });
            }
          }
        }
      }
      if (ts.isCallExpression(node)) {
        const ce = node.expression;
        const name = ts.isIdentifier(ce) ? ce.text : ts.isPropertyAccessExpression(ce) ? ce.name.text : '';
        if (HELPERS.has(name) && !(ts.isPropertyAccessExpression(ce) && isLocatorType(ce.expression))) {
          helpers.push({
            at: where(node),
            helper: name,
            call: text(node),
            resolved: node.arguments.filter((a) => isLocatorType(a)).map((a) => resolve(a).map((o) => o.expr)),
          });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }

  return {locators, actions, asserts, helpers, keyboard, files: sources.length};
}

module.exports = {extract};

if (require.main === module) {
  const data = extract(process.argv[2]);
  if (process.argv[3]) {
    fs.writeFileSync(process.argv[3], JSON.stringify(data, null, 1));
  }
  console.log({
    files: data.files,
    locators: data.locators.length,
    actions: data.actions.length,
    asserts: data.asserts.length,
    helpers: data.helpers.length,
    keyboard: data.keyboard.length,
  });
}

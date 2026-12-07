// Indexes the tests of an ndw4-pwt checkout: for every test and test step, the locator records of extract.cjs
// (actions, assertions, helper calls, keyboard) it reaches, directly or through the page-object methods it calls.
// Calls are followed with the TypeScript type checker. Records inside util/ helpers are not followed: their receivers
// are parameters, so a helper counts by its own call (helper record, custom matcher assertion) in the caller.
//
// Usage: const {indexTests} = require('./tests-index.cjs'); indexTests(repoPath, extract(repoPath))
const path = require('path');

function indexTests(repoPath, data) {
  const repo = path.resolve(repoPath);
  const ts = require(path.join(repo, 'node_modules/typescript'));
  const cfg = ts.getParsedCommandLineOfConfigFile(
    path.join(repo, 'tsconfig.json'),
    {},
    {...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {}},
  );
  const files = cfg.fileNames.filter((f) => /\/(page-objects|tests|util)\//.test(f));
  const program = ts.createProgram(files, cfg.options);
  const checker = program.getTypeChecker();
  const rel = (sf) => path.relative(repo, sf.fileName);

  // Records by file and line
  const records = [];
  for (const [kind, list] of Object.entries(data)) {
    if (!Array.isArray(list)) {
      continue;
    }
    for (const r of list) {
      const m = /^(.*):(\d+)$/.exec(r.at);
      if (m && !m[1].startsWith('util/')) {
        records.push({...r, kind, file: m[1], line: Number(m[2])});
      }
    }
  }
  const recordsByFile = new Map();
  for (const r of records) {
    if (!recordsByFile.has(r.file)) {
      recordsByFile.set(r.file, []);
    }
    recordsByFile.get(r.file).push(r);
  }

  const isFunction = (n) =>
    ts.isFunctionDeclaration(n)
    || ts.isMethodDeclaration(n)
    || ts.isArrowFunction(n)
    || ts.isFunctionExpression(n)
    || ts.isConstructorDeclaration(n)
    || ts.isGetAccessorDeclaration(n);
  const lineOf = (sf, pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;

  // Records lexically inside a node, and the repo functions called from inside it
  const cache = new Map();
  function direct(node) {
    if (cache.has(node)) {
      return cache.get(node);
    }
    const sf = node.getSourceFile();
    const from = lineOf(sf, node.getStart(sf));
    const to = lineOf(sf, node.getEnd());
    const recs = (recordsByFile.get(rel(sf)) ?? []).filter((r) => r.line >= from && r.line <= to);
    const callees = new Set();
    const visit = (n) => {
      if (ts.isCallExpression(n)) {
        const callee = ts.isPropertyAccessExpression(n.expression) ? n.expression.name : n.expression;
        let sym = checker.getSymbolAtLocation(callee);
        if (sym && sym.flags & ts.SymbolFlags.Alias) {
          sym = checker.getAliasedSymbol(sym);
        }
        for (const d of sym?.declarations ?? []) {
          const dsf = d.getSourceFile();
          if (!files.includes(dsf.fileName) || rel(dsf).startsWith('util/')) {
            continue;
          }
          let fn = d;
          if ((ts.isVariableDeclaration(d) || ts.isPropertyDeclaration(d)) && d.initializer) {
            fn = d.initializer;
          }
          if (isFunction(fn)) {
            callees.add(fn);
          }
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(node);
    const result = {recs, callees};
    cache.set(node, result);
    return result;
  }

  function reach(node) {
    const seen = new Set();
    const recs = [];
    const stack = [node];
    while (stack.length) {
      const n = stack.pop();
      if (seen.has(n)) {
        continue;
      }
      seen.add(n);
      const d = direct(n);
      recs.push(...d.recs);
      stack.push(...d.callees);
    }
    return [...new Set(recs)];
  }

  // Tests and steps
  const title = (arg, sf) => {
    if (!arg) {
      return '?';
    }
    if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
      return arg.text;
    }
    return arg.getText(sf);
  };
  const callName = (n) => n.expression.getText(n.getSourceFile());
  const units = [];
  for (const sf of program.getSourceFiles()) {
    if (!files.includes(sf.fileName) || !/\.spec\.ts$/.test(sf.fileName)) {
      continue;
    }
    const walk = (n, describes, test) => {
      if (ts.isCallExpression(n)) {
        const name = callName(n);
        const body = n.arguments.find(isFunction);
        if (/^test\.describe(\.(serial|parallel|only))?$/.test(name) && body) {
          ts.forEachChild(body, (c) => walk(c, [...describes, title(n.arguments[0], sf)], test));
          return;
        }
        if (/^test(\.only)?$/.test(name) && body) {
          const unit = {
            file: rel(sf),
            line: lineOf(sf, n.getStart(sf)),
            test: [...describes, title(n.arguments[0], sf)].join(' › '),
            node: body,
            steps: [],
          };
          units.push(unit);
          ts.forEachChild(body, (c) => walk(c, describes, unit));
          return;
        }
        if (name === 'test.step' && body && test) {
          test.steps.push({step: title(n.arguments[0], sf), line: lineOf(sf, n.getStart(sf)), node: body});
          ts.forEachChild(body, (c) => walk(c, describes, test));
          return;
        }
      }
      ts.forEachChild(n, (c) => walk(c, describes, test));
    };
    walk(sf, [], null);
  }
  for (const u of units) {
    u.recs = reach(u.node);
    for (const s of u.steps) {
      s.recs = reach(s.node);
    }
    delete u.node;
    for (const s of u.steps) {
      delete s.node;
    }
  }
  return units;
}

module.exports = {indexTests};

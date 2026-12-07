// Keeps the code examples of ../README.md in step with the component tests.
//
// Every line of a ```ts block in the README must be a line of a spec in e2e/ (leading spaces aside), so an example
// can't show a test, a name or a call the specs no longer have. The block after
// "<!-- UI tests comment of <spec file> › <test title> -->" is copied from that test: its "// UI tests:" comment and
// its first line.
//
// Usage: node check-readme.cjs [--fix]   (--fix refreshes the copied block; build.cjs runs it with --fix)
const fs = require('fs');
const path = require('path');

const README = path.join(__dirname, '..', 'README.md');
const E2E = path.join(__dirname, '../../../../e2e');

function specFiles(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      return ['report', 'test-results'].includes(e.name) ? [] : specFiles(p);
    }
    return p.endsWith('.ts') ? [p] : [];
  });
}

// The "// UI tests:" comment of a test and the line that opens the test
function commentOf(file, title) {
  const lines = fs.readFileSync(path.join(E2E, 'components', file), 'utf8').split('\n');
  const at = lines.findIndex((l) => l.startsWith(`test('${title.replace(/'/g, '\\\'')}'`));
  if (at === -1) {
    return null;
  }
  let from = at;
  while (from > 0 && /^\/\/( UI tests:| {3})/.test(lines[from - 1])) {
    from--;
  }
  return lines.slice(from, at + 1);
}

function checkReadme({fix = false} = {}) {
  let readme = fs.readFileSync(README, 'utf8');
  const problems = [];

  const copied = /(<!-- UI tests comment of (\S+) › (.+?) -->\n```ts\n)([\s\S]*?)(```)/g;
  readme = readme.replace(copied, (all, head, file, title, body, end) => {
    const lines = commentOf(file, title);
    if (!lines) {
      problems.push(`README copies the comment of ${file} › ${title}, but there is no such test`);
      return all;
    }
    const fresh = `${lines.join('\n')}\n`;
    if (fresh !== body && !fix) {
      problems.push(`README copy of the comment of ${file} › ${title} is out of date: run with --fix`);
    }
    return fix ? head + fresh + end : all;
  });
  if (fix) {
    fs.writeFileSync(README, readme);
  }

  const known = new Set(specFiles(E2E).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l) => l.trim())));
  const blocks = readme.matchAll(/```ts\n([\s\S]*?)```/g);
  for (const [, body] of blocks) {
    for (const line of body.split('\n').map((l) => l.trim()).filter(Boolean)) {
      if (!known.has(line)) {
        problems.push(`README example line is not in any spec: ${line}`);
      }
    }
  }
  return problems;
}

module.exports = {checkReadme};

if (require.main === module) {
  const problems = checkReadme({fix: process.argv.includes('--fix')});
  for (const p of problems) {
    console.error(p);
  }
  process.exit(problems.length ? 1 : 0);
}

import {describe, expect, it} from 'vitest';
import {type PackageInfo, ReleasePublishError} from './release-pipeline';
import {buildFailureMessage, extractChangelogBlock, toSlackMarkdown} from './release-notes';

const corePackage: PackageInfo = {
  key: 'core',
  name: '@ndw-ui-kit/core',
  version: '0.5.0',
  sourcePath: '/src/lib/package.json',
  distPath: '/dist/ndw-ui-kit/package.json',
  tag: 'v0.5.0',
};

const chartsPackage: PackageInfo = {
  key: 'charts',
  name: '@ndw-ui-kit/charts',
  version: '0.1.0',
  sourcePath: '/src/charts/package.json',
  distPath: '/dist/ndw-ui-kit-charts/package.json',
  tag: 'charts-v0.1.0',
};

const coreBlock = `<a name="0.5.0"></a>
# 0.5.0 (2026-11-20)

### core/components
| Commit       | Type | Description |
| ------------ | ---- | ----------- |
| [eb3cf82d68] | feat | close tooltip and add [#70] |

[eb3cf82d68]: https://github.com/kndx-labs/ndw-ui-kit/commit/eb3cf82d6816e7f8537daaef9e0487272cb20b41
[#70]: https://github.com/kndx-labs/ndw-ui-kit/pull/70`;

describe('extractChangelogBlock', () => {
  it('finds the requested version block before the split marker', () => {
    const markdown = `${coreBlock}\n\n<!-- CHANGELOG SPLIT MARKER -->\n\n# 0.4.0 (2026-11-13)`;

    expect(extractChangelogBlock(markdown, '0.5.0')).toBe(coreBlock);
  });

  it('rejects a version that only matches the heading prefix', () => {
    expect(extractChangelogBlock('# 0.5.10 (2026-11-20)\n\nRelease notes', '0.5.1')).toBeUndefined();
  });

  it('uses the whole file when no split marker exists', () => {
    expect(extractChangelogBlock(coreBlock, '0.5.0')).toBe(coreBlock);
  });
});

describe('toSlackMarkdown', () => {
  it('converts table row references into Slack links', () => {
    expect(toSlackMarkdown(coreBlock)).toBe(
      '*core/components*\n• `feat` close tooltip and add <https://github.com/kndx-labs/ndw-ui-kit/pull/70|#70> '
        + '(<https://github.com/kndx-labs/ndw-ui-kit/commit/eb3cf82d6816e7f8537daaef9e0487272cb20b41|eb3cf82d68>)',
    );
  });

  it('joins wrapped prose and list item lines', () => {
    const markdown = 'This paragraph wraps\nonto another line.\n\n- This list item wraps\n  onto another line.';

    expect(toSlackMarkdown(markdown)).toBe(
      'This paragraph wraps onto another line.\n\n• This list item wraps onto another line.',
    );
  });

  it('escapes ampersands and angle brackets in text', () => {
    expect(toSlackMarkdown('Use A & B <T> > C.')).toBe('Use A &amp; B &lt;T&gt; &gt; C.');
  });
});

describe('buildFailureMessage', () => {
  it('lists published and not attempted packages', () => {
    const error = new ReleasePublishError(
      new Error('npm denied publish\nextra details'),
      [corePackage],
      chartsPackage,
      [{...chartsPackage, version: '0.2.0'}],
    );

    expect(buildFailureMessage(error)).toBe(
      '❌ *@ndw-ui-kit/charts@0.1.0* failed to publish\n'
        + '`npm denied publish`\n'
        + 'Published: @ndw-ui-kit/core@0.5.0\n'
        + 'Not attempted: @ndw-ui-kit/charts@0.2.0',
    );
  });
});

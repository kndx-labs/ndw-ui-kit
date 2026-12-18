import {NDWU_SIZE, NdwuScrollbarComponent, NdwuScrollbarPadding} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {SbScrollbarTouchComponent} from '@sb/demos/scrollbar-touch.component';
import scrollbarTouchTemplate from '@sb/demos/scrollbar-touch.component.html?raw';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType} from '@sb/helpers/arg-types';
import {withRowLayout} from '@sb/helpers/story-layout';
import {indent, literal} from '@sb/helpers/story-literal';
import {lines, prepareRawTemplate} from '@sb/helpers/story-template';

type Story = StoryObj<NdwuScrollbarComponent>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL];
const AXES = ['x', 'y', 'both'];
const ROW_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'scrollbar',
    keys: [
      'scrollbar-track-color',
      'scrollbar-thumb-color',
      'scrollbar-size-l',
      'scrollbar-size-xl',
      'scrollbar-drag-size',
      'scrollbar-touch-target-size',
      'scrollbar-touch-target-overhang',
    ],
  },
];

const TOUCH_DEMO_NOTE = 'The handlers and signals live in '
  + '[scrollbar-touch.component.ts](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/scrollbar-touch.component.ts), '
  + 'the template and styles in '
  + '[scrollbar-touch.component.html](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/scrollbar-touch.component.html) and '
  + '[scrollbar-touch.component.scss](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/scrollbar-touch.component.scss).';

const DEMO_STYLES = `
  :host {
    display: block;
    color: var(--ndwu-color-gray-100);
  }

  p {
    margin: 0;
  }

  .scroll-box,
  .both-box,
  .inset-box,
  .nested-box,
  .flex-box,
  .column-box,
  .list-box {
    box-sizing: border-box;
    max-width: 100%;
    border: 1px solid var(--ndwu-color-gray-30);
  }

  .scroll-box {
    width: 360px;
    height: 200px;
  }

  .scroll-box.ndwu-scrollbar--disabled {
    height: auto;
  }

  .row {
    padding: 12px;
    border-bottom: 1px solid var(--ndwu-color-gray-30);
  }

  .row--wide {
    width: 640px;
  }

  .both-box {
    width: 480px;
    min-width: 240px;
    height: 280px;
    resize: horizontal;
  }

  .inset-box {
    width: 280px;
    min-width: 220px;
    height: 160px;
    resize: both;
  }

  .inset-box--short {
    height: 76px;
  }

  .inset-content {
    box-sizing: border-box;
    width: 760px;
    min-height: 280px;
    padding: 8px;
  }

  .nested-box {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 520px;
    height: 300px;
    padding: 8px;
  }

  .nested-inner {
    flex: none;
    height: 160px;
    border: 1px solid var(--ndwu-color-gray-30);
  }

  .nested-content {
    width: 620px;
  }

  .flex-box {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-content: flex-start;
    width: 480px;
    height: 180px;
    padding: 12px;
  }

  .card {
    display: flex;
    flex: 1 1 160px;
    align-items: center;
    box-sizing: border-box;
    min-height: 72px;
    padding: 12px;
    border: 1px solid var(--ndwu-color-gray-30);
    border-radius: 8px;
  }

  .card--wide {
    flex-basis: 100%;
    min-height: auto;
  }

  .column-box {
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 220px;
    padding: 12px;
  }

  .column-header,
  .column-footer {
    padding: 12px;
    border: 2px solid var(--ndwu-color-gray-30);
    border-radius: 8px;
  }

  .column-content {
    display: grid;
    gap: 8px;
  }

  .column-content p {
    padding: 12px;
    border: 1px solid var(--ndwu-color-gray-30);
    border-radius: 8px;
  }

  .column-footer {
    position: sticky;
    bottom: 0;
    margin-top: auto;
    background-color: var(--ndwu-color-gray-0);
    box-shadow: 0 -4px 12px rgb(0 0 0 / 8%);
  }

  .list-box {
    display: flex;
    flex-direction: column;
    align-self: flex-start;
    gap: 8px;
    width: 280px;
    height: 180px;
  }

  .list-box--grow {
    height: auto;
  }

  .item {
    padding: 12px;
    border: 1px solid var(--ndwu-color-gray-30);
    border-radius: 8px;
    background: var(--ndwu-color-gray-10);
  }

  @media print {
    .column-box {
      height: auto;
    }
  }
`;

const box = (attributes: string, content: readonly string[]): string => {
  return lines([`<div ${attributes}>`, indent(lines(content)), '</div>']);
};

const repeat = (count: number, toItem: (index: number) => string): string[] => {
  return ROW_NUMBERS.slice(0, count).map((index) => toItem(index));
};

const withDemoStyles = (template: string) => ({template, styles: [DEMO_STYLES]});

const fixedParameters = (story: string) => ({
  controls: {disable: true},
  docs: {description: {story}},
});

const withPaddingLiteral = (code: string, name: string, padding: NdwuScrollbarPadding = {}): string => {
  const sides = Object.fromEntries(
    Object.entries(padding).filter(([, length]) => length !== undefined && length !== ''),
  );
  const binding = Object.keys(sides).length > 0 ? ` [${name}]="${literal(sides)}"` : '';

  return code.replace(` [${name}]="${name}"`, binding);
};

const scrollbarSourceTransform: typeof argsSourceTransform = (code, context) => {
  const withPadding = withPaddingLiteral(
    withPaddingLiteral(code, 'ndwuScrollbarPadding', context.args['ndwuScrollbarPadding'] as NdwuScrollbarPadding),
    'ndwuScrollbarContentPadding',
    context.args['ndwuScrollbarContentPadding'] as NdwuScrollbarPadding,
  );

  return argsSourceTransform(withPadding, context);
};

const meta: Meta<NdwuScrollbarComponent> = {
  title: 'Core/Scrollbar',
  component: NdwuScrollbarComponent,
  tags: ['autodocs'],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'Custom scroll box: `ndwuScrollbar` on a container with a height and `tabindex="0"` (moved to the scrolling',
          'element for keyboard users) draws thin tracks instead of the native scrollbars, with auto-hide, track and',
          'content padding and a touch target for touch screens.',
        ].join(' '),
      },
      source: {
        transform: scrollbarSourceTransform,
      },
    },
  },
  argTypes: {
    ndwuScrollbarSize: {
      control: 'select',
      options: SIZES,
      description: 'Track thickness: `L` 4 px, `XL` 6 px; other sizes render as `L`',
    },
    ndwuScrollbarAxis: {
      control: 'select',
      options: AXES,
      description: 'Scrolling axis; content overflowing on the other axis is clipped',
    },
    ndwuScrollbarAutoHide: booleanArgType(
      [
        'Hides the tracks until the content is scrolled on touch-first (coarse pointer) screens,',
        'where the tracks overlay the content instead of reserving space;',
        'no effect when the primary pointer is fine (mouse, trackpad), even after a touch',
      ].join(' '),
    ),
    ndwuScrollbarHideDelay: {
      control: 'number',
      description: [
        'Milliseconds the scrollbar stays active after the last scroll or drag end;',
        'applies after a touch or pen press or on a coarse-pointer screen',
      ].join(' '),
      table: {defaultValue: {summary: '1000'}},
    },
    ndwuScrollbarDisabled: booleanArgType(
      [
        'Turns the box into a pass-through wrapper: content grows on both axes,',
        'tracks and their gutter go away. The call site drops its own height cap',
      ].join(' '),
    ),
    ndwuScrollbarPrintable: booleanArgType('`false` lets the content escape the box when the page is printed'),
    ndwuScrollbarPadding: {
      control: 'object',
      description: [
        'Track inset from the host edges, `{left, right, top, bottom}` as CSS lengths (px, %, `calc()`);',
        'use `0px`, not `0`',
      ].join(' '),
      table: {defaultValue: {summary: '{}'}},
    },
    ndwuScrollbarContentPadding: {
      control: 'object',
      description: 'Padding of the scroll box itself, `{left, right, top, bottom}`; added to the track gutter',
      table: {defaultValue: {summary: '{}'}},
    },
    ndwuScrollbarTouchTargetSize: {
      control: 'text',
      description: [
        'Minimum cross size of the active thumb\'s touch target after a touch or pen press, as a CSS length;',
        'empty uses the `--ndwu-scrollbar-touch-target-size` token (44px)',
      ].join(' '),
    },
  },
  args: {
    ndwuScrollbarSize: NDWU_SIZE.L,
    ndwuScrollbarAxis: 'both',
    ndwuScrollbarAutoHide: false,
    ndwuScrollbarHideDelay: 1000,
    ndwuScrollbarDisabled: false,
    ndwuScrollbarPrintable: true,
    ndwuScrollbarPadding: {},
    ndwuScrollbarContentPadding: {},
    ndwuScrollbarTouchTargetSize: '',
  },
  render: (args) => ({
    props: args,
    ...withDemoStyles(
      box(`class="scroll-box" ndwuScrollbar tabindex="0" ${argsToTemplate(args)}`, [
        '<p class="row row--wide">The first row is wider than the box, so the content also scrolls horizontally</p>',
        ...repeat(12, (index) => `<p class="row">Row ${index}</p>`),
      ]),
    ),
  }),
};

export default meta;

export const Default: Story = {};

export const BothAxes: Story = {
  parameters: fixedParameters(
    'Both tracks are shown; each one stops short of the corner, so they don\'t overlap. Resize the box horizontally to change the overflow.',
  ),
  render: () =>
    withDemoStyles(
      box(
        'class="both-box" ndwuScrollbar ndwuScrollbarSize="XL" ndwuScrollbarAxis="both" tabindex="0"',
        repeat(20, (index) => `<p class="row row--wide">Wide row ${index}</p>`),
      ),
    ),
};

export const TrackPadding: Story = {
  parameters: fixedParameters(
    '`ndwuScrollbarPadding` takes any CSS length. From left to right: pixels on both axes (L), percent on the vertical axis (XL), `calc()` on the horizontal axis (XL). Percent and `calc()` follow the host size: resize a box by its corner grip.',
  ),
  decorators: [withRowLayout],
  render: () =>
    withDemoStyles(
      lines([
        box(
          'class="inset-box" ndwuScrollbar ndwuScrollbarAxis="both" [ndwuScrollbarPadding]="{right: \'40px\', bottom: \'32px\'}" tabindex="0"',
          ['<p class="inset-content">Padding right 40px, bottom 32px; both axes, L</p>'],
        ),
        box(
          'class="inset-box inset-box--short" ndwuScrollbar ndwuScrollbarSize="XL" ndwuScrollbarAxis="y" [ndwuScrollbarPadding]="{right: \'10%\', bottom: \'10%\'}" tabindex="0"',
          ['<p class="inset-content">Padding right 10%, bottom 10%; vertical, XL</p>'],
        ),
        box(
          'class="inset-box" ndwuScrollbar ndwuScrollbarSize="XL" ndwuScrollbarAxis="x" [ndwuScrollbarPadding]="{right: \'calc(8px + 5%)\', bottom: \'calc(6px + 4%)\'}" tabindex="0"',
          ['<p class="inset-content">Padding right calc(8px + 5%), bottom calc(6px + 4%); horizontal, XL</p>'],
        ),
      ]),
    ),
};

export const Nested: Story = {
  parameters: fixedParameters(
    'A scroll box inside another one. Each box scrolls on its own; after a touch, only the scrolled box gets the wider touch target.',
  ),
  render: () =>
    withDemoStyles(
      box('class="nested-box" ndwuScrollbar ndwuScrollbarAxis="y" tabindex="0"', [
        '<p>Outer row above the nested box</p>',
        box('class="nested-inner" ndwuScrollbar ndwuScrollbarSize="XL" ndwuScrollbarAxis="both" tabindex="0"', [
          box('class="nested-content"', repeat(20, (index) => `<p class="row">Inner row ${index}</p>`)),
        ]),
        ...repeat(6, (index) => `<p class="row">Outer row ${index}</p>`),
      ]),
    ),
};

export const FlexWrap: Story = {
  parameters: fixedParameters(
    '`ndwuScrollbar` on a `display: flex; flex-wrap: wrap` container. The scrolling element inherits the flex settings, so the cards keep wrapping and the wide card keeps `flex-basis: 100%`.',
  ),
  render: () =>
    withDemoStyles(
      box('class="flex-box" ndwuScrollbar ndwuScrollbarSize="XL" tabindex="0"', [
        '<div class="card card--wide">The wide card keeps flex-basis: 100%</div>',
        ...repeat(6, (index) => `<div class="card">Card ${index}</div>`),
      ]),
    ),
};

export const FlexColumnStickyFooter: Story = {
  parameters: fixedParameters(
    '`ndwuScrollbar` on a `display: flex; flex-direction: column` container. The footer stays at the bottom with `margin-top: auto` and sticks while scrolling with `position: sticky`. `ndwuScrollbarPrintable` is `false`, so the content escapes the box when printed; the host height belongs to the call site, which resets it in `@media print`.',
  ),
  render: () =>
    withDemoStyles(
      box('class="column-box" ndwuScrollbar [ndwuScrollbarPrintable]="false" tabindex="0"', [
        '<div class="column-header">Header</div>',
        box('class="column-content"', repeat(8, (index) => `<p>Content line ${index}</p>`)),
        '<div class="column-footer">Sticky footer</div>',
      ]),
    ),
};

export const PaddingAndContentPadding: Story = {
  parameters: fixedParameters(
    'Left: `ndwuScrollbarPadding` insets the track from the host edges. Right: `ndwuScrollbarContentPadding` pads the scroll box itself; top and left padding scroll away with the content, and the padding adds to the track gutter, so content never goes under the track.',
  ),
  decorators: [withRowLayout],
  render: () =>
    withDemoStyles(
      lines([
        box(
          'class="list-box" ndwuScrollbar [ndwuScrollbarPadding]="{left: \'16px\', right: \'16px\', top: \'8px\', bottom: \'8px\'}" tabindex="0"',
          repeat(8, (index) => `<div class="item">Track padding item ${index}</div>`),
        ),
        box(
          'class="list-box" ndwuScrollbar [ndwuScrollbarContentPadding]="{left: \'16px\', right: \'16px\', top: \'16px\', bottom: \'16px\'}" tabindex="0"',
          repeat(8, (index) => `<div class="item">Content padding item ${index}</div>`),
        ),
      ]),
    ),
};

export const Disabled: Story = {
  parameters: fixedParameters(
    'Left: enabled, the 180 px box scrolls. Right: `ndwuScrollbarDisabled` turns the box into a pass-through wrapper: the content grows on both axes, the tracks and their gutter go away. The call site still owns its height cap: here `list-box--grow` drops `height`; without it the box would stay 180 px high.',
  ),
  decorators: [withRowLayout],
  render: () =>
    withDemoStyles(
      lines([
        box(
          'class="list-box" ndwuScrollbar tabindex="0"',
          repeat(6, (index) => `<div class="item">Row ${index}</div>`),
        ),
        box(
          'class="list-box list-box--grow" ndwuScrollbar [ndwuScrollbarDisabled]="true" tabindex="0"',
          repeat(6, (index) => `<div class="item">Row ${index}</div>`),
        ),
      ]),
    ),
};

export const Touch: Story = {
  parameters: {
    controls: {disable: true},
    docs: {
      source: {
        code: prepareRawTemplate(scrollbarTouchTemplate),
        language: 'html',
      },
      description: {
        story: [
          'What the library detected for this device, and an area to try the touch target and auto-hide.',
          'Viewport emulation produces no touches: check on a real phone or tablet.',
          TOUCH_DEMO_NOTE,
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [SbScrollbarTouchComponent]})],
  render: () => ({
    template: '<sb-scrollbar-touch />',
  }),
};

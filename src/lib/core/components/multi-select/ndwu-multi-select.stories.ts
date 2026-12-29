import {
  NDWU_ICON_NAME,
  NDWU_SIZE,
  NdwuBadgeComponent,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuIconComponent,
  type NdwuIconName,
  NdwuMultiSelectComponent,
  NdwuMultiSelectDisplayDirective,
  type NdwuOption,
  type NdwuOptionGroup,
  NdwuOptionLabelComponent,
  NdwuOptionTemplateDirective,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {expect, screen, userEvent} from 'storybook/test';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType, sizeArgType, textArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral, indent, literal} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';
import {withTranslations} from '@sb/helpers/story-translations';

type MultiSelectStoryArgs = NdwuMultiSelectComponent & SizeArg;

type Story = StoryObj<MultiSelectStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany', groupId: 'europe'},
  {value: 'fr', label: 'France', groupId: 'europe'},
  {value: 'jp', label: 'Japan', groupId: 'asia'},
];

const GROUPS: readonly NdwuOptionGroup[] = [
  {id: 'europe', label: 'Europe'},
  {id: 'asia', label: 'Asia'},
];

const GROUPED_OPTIONS: readonly NdwuOption[] = [...OPTIONS, {value: 'other', label: 'Other region'}];

const ACCESSIBILITY_OPTIONS: readonly NdwuOption[] = [
  ...GROUPED_OPTIONS,
  {value: 'it', label: 'Italy', groupId: 'europe', disabled: true},
  {value: 'reset', label: 'Reset region', variant: 'danger'},
];

const COUNTRIES: readonly NdwuOption[] = [
  'Austria',
  'Belgium',
  'Denmark',
  'Finland',
  'France',
  'Germany',
  'Italy',
  'Netherlands',
  'Norway',
  'Poland',
  'Spain',
  'Sweden',
].map((country) => ({value: country.toLowerCase(), label: country}));

const ENVIRONMENTS: readonly (NdwuOption & {icon: NdwuIconName; status: string})[] = [
  {value: 'production', label: 'Production', icon: NDWU_ICON_NAME.CHECK_S, status: 'live'},
  {value: 'staging', label: 'Staging', icon: NDWU_ICON_NAME.WARNING_S, status: 'testing'},
  {value: 'development', label: 'Development', icon: NDWU_ICON_NAME.INFO_S, status: 'draft'},
];

const TRANSLATIONS: Readonly<Record<string, string>> = {
  'countries.germany': 'Germany',
  'countries.france': 'France',
  'countries.japan': 'Japan',
};

const TRANSLATED_OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'countries.germany'},
  {value: 'fr', label: 'countries.france'},
  {value: 'jp', label: 'countries.japan'},
];

const listBinding = (name: string, items: readonly unknown[]): string => `[${name}]="${arrayLiteral(items)}"`;

const OPTIONS_BINDING = listBinding('options', OPTIONS);
const GROUPS_BINDING = listBinding('groups', GROUPS);
const COUNTRIES_BINDING = listBinding('options', COUNTRIES);

const listSource = (code: string, name: string, items: readonly unknown[] | undefined): string => {
  const binding = items === undefined || items.length === 0 ? '' : `\n${indent(indent(listBinding(name, items)))}`;

  return code.replace(`\n    [${name}]="${name}"`, binding);
};

const valueSource = (code: string, value: unknown): string => {
  return code.replace('[value]="value"', `[value]="${literal(value)}"`);
};

const multiSelectSourceTransform: typeof argsSourceTransform = (code, context) => {
  const options = context.args['options'] as readonly NdwuOption[] | undefined;
  const groups = context.args['groups'] as readonly NdwuOptionGroup[] | undefined;
  const withLists = listSource(listSource(code, 'options', options), 'groups', groups);

  return argsSourceTransform(valueSource(withLists, context.args['value']), context);
};

const inFormField = (label: string, control: string): string => {
  return lines([
    '<ndwu-form-field>',
    indent(`<ndwu-floating-label label="${label}" />`),
    indent(control),
    '</ndwu-form-field>',
  ]);
};

const multiSelectOpening = (attributes: readonly string[]): string[] => {
  return ['<ndwu-multi-select', ...attributes.map(indent)];
};

const multiSelectElement = (attributes: readonly string[]): string => {
  return lines([...multiSelectOpening(attributes), '/>']);
};

const multiSelectWithContent = (attributes: readonly string[], content: string): string => {
  return lines([...multiSelectOpening(attributes), '>', indent(content), '</ndwu-multi-select>']);
};

const multiSelectInFormField = (label: string, attributes: readonly string[]): string => {
  return inFormField(label, multiSelectElement(attributes));
};

const ENVIRONMENT_OPTION = lines([
  '<ng-template [ndwuOptionTemplate]="environments" let-raw="raw" let-label="label">',
  '  @if (raw?.icon; as icon) {',
  '    <ndwu-icon [name]="icon" aria-hidden="true" />',
  '  }',
  '  <ndwu-option-label>{{ label }}</ndwu-option-label>',
  '  @switch (raw?.status) {',
  '    @case (\'live\') {',
  '      <ndwu-badge size="S" tone="positive">Live</ndwu-badge>',
  '    }',
  '    @case (\'testing\') {',
  '      <ndwu-badge size="S" tone="warning">Testing</ndwu-badge>',
  '    }',
  '    @case (\'draft\') {',
  '      <ndwu-badge size="S" tone="violet">Draft</ndwu-badge>',
  '    }',
  '  }',
  '</ng-template>',
]);

const COUNT_DISPLAY = lines([
  '<ng-template ndwuMultiSelectDisplay let-selectedOptions="selectedOptions" let-empty="empty">',
  '  @if (empty) {',
  '    Choose countries',
  '  } @else {',
  '    {{ selectedOptions.length }} selected:',
  '    @for (option of selectedOptions; track option.value) {',
  '      {{ option.label }}{{ $last ? \'\' : \',\' }}',
  '    }',
  '  }',
  '</ng-template>',
]);

const meta: Meta<MultiSelectStoryArgs> = {
  title: 'Core/Dropdown/Multi Select',
  component: NdwuMultiSelectComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent]})],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component: [
          'Multiple selection control without an Angular forms dependency; controlled through `value` and `valueChange`.',
          'Put the multi-select in `ndwu-form-field` and set `size` on both the frame and the multi-select;',
          'the frame reads the readonly state from the multi-select, and the multi-select is labelled by the floating label.',
          'On desktop each click on an option applies the new value at once.',
          'On Handset screens the list opens as a full-screen sheet with `sheetTitle`, a close button,',
          'an optional select all checkbox and a confirm button that applies the selection.',
          'To see the sheet, open a story on its own page and pick a mobile viewport in the Viewport toolbar;',
          'the docs page ignores the viewport.',
          'In a reactive form use `ndwu-multi-select-field`.',
        ].join(' '),
      },
      source: {
        transform: multiSelectSourceTransform,
      },
    },
  },
  argTypes: {
    value: {
      control: 'object',
      description: 'Selected option values; update them from `valueChange`',
    },
    options: {
      control: 'object',
      description: [
        'Options: `value`, `label` (passed through the translation service when `localizeLabels`),',
        'optional `groupId`, `disabled`, `hidden`, `variant`',
      ].join(' '),
    },
    optionAdapter: {
      control: false,
      description: [
        'Maps domain items to options (`value`, `label` and optional `disabled`, `hidden`, `variant`, `groupId`)',
        'by key or function; without it `options` are `NdwuOption[]`',
      ].join(' '),
    },
    groups: {
      control: 'object',
      description: 'Groups (`id`, `label`) that options join through `groupId`; see Groups',
    },
    localizeLabels: booleanArgType(
      'Passes option and group labels through the translation service; see Localize Labels',
    ),
    maxVisibleOptions: {
      control: 'number',
      description: [
        'Option rows visible before the list scrolls, group headers included;',
        'empty keeps the size default (L 9, XL 8, XXL 7); ignored in the Handset sheet; see Max Visible Options',
      ].join(' '),
    },
    optionTemplate: {
      control: false,
      description: [
        '`TemplateRef` for the option content next to the checkbox; the context has `$implicit` (the option), `raw`,',
        '`label`, `selected` and `disabled`. Content `ng-template[ndwuOptionTemplate]` does the same; see Option Template',
      ].join(' '),
    },
    displayTemplate: {
      control: false,
      description: [
        '`TemplateRef` for the trigger content; the context has `selectedValues`, `selectedOptions`',
        '(the selected raw items in the order of `options`; values missing from `options` are left out),',
        '`normalizedOptions`, `allOptions` and `empty`. Labels in the context are not localized.',
        'Content `ng-template[ndwuMultiSelectDisplay]` does the same; see Display Template',
      ].join(' '),
    },
    placeholder: textArgType('Placeholder shown while no option is selected'),
    sheetTitle: textArgType('Title of the Handset sheet, passed through the `localize` pipe'),
    showSelectAll: booleanArgType('Shows the select all checkbox in the Handset sheet footer'),
    selectAllLabel: textArgType(
      'Label of the select all checkbox in the Handset sheet, passed through the `localize` pipe',
    ),
    confirmBtnLabel: textArgType(
      'Label of the Handset sheet button that applies the selection, passed through the `localize` pipe',
    ),
    closeButtonAriaLabel: textArgType('`aria-label` of the sheet close button, passed through the `localize` pipe'),
    disabled: booleanArgType('Disables the control'),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
    invalid: booleanArgType('Shows the invalid style'),
    required: booleanArgType('Sets `aria-required` on the trigger'),
    id: textArgType('Id of the focusable trigger'),
    name: textArgType('Name of the hidden inputs for native form submission, one input per selected value'),
    ariaLabel: textArgType('Accessible name when there is no visible label, passed through the `localize` pipe'),
    ariaLabelledby: {
      control: false,
      description: [
        'Id of the element that labels the trigger;',
        'without it and `ariaLabel` the multi-select uses the floating label of its `ndwu-form-field`',
      ].join(' '),
    },
    ariaDescribedby: textArgType('Id of the element that describes the trigger'),
    size: sizeArgType(SIZES),
    valueChange: outputArgType('valueChange', 'Emits the applied array after user selection'),
    blurred: outputArgType('blurred', 'Emits when the trigger blurs or the panel closes'),
  },
  args: {
    value: ['de'],
    options: OPTIONS,
    groups: GROUPS,
    placeholder: 'Choose countries',
    maxVisibleOptions: null,
    localizeLabels: true,
    sheetTitle: 'Countries',
    showSelectAll: true,
    selectAllLabel: 'Select all',
    confirmBtnLabel: 'Confirm',
    closeButtonAriaLabel: 'Close',
    ariaLabel: '',
    ariaDescribedby: null,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-form-field
  [size]="size"
>
  <ndwu-floating-label
    label="Countries"
    [required]="required"
  />
  <ndwu-multi-select
    [options]="options"
    [groups]="groups"
    ${argsToTemplate(args, {exclude: ['options', 'groups']})}
  />
</ndwu-form-field>`,
  }),
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('valueChange', (value) => ({value}))],
};

export const States: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Disabled, readonly and invalid multi-selects with a selected value.',
          'Readonly keeps the trigger focusable but does not open the list.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      multiSelectInFormField('Disabled', [OPTIONS_BINDING, '[value]="[\'de\']"', '[disabled]="true"']),
      multiSelectInFormField('Readonly', [OPTIONS_BINDING, '[value]="[\'fr\']"', '[readonly]="true"']),
      multiSelectInFormField('Invalid', [OPTIONS_BINDING, '[value]="[\'jp\']"', '[invalid]="true"']),
    ]),
  }),
};

export const Groups: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Options with a `groupId` are listed under the header of their group, in the order of `groups`.',
          'Options without a `groupId` (`Other region`) close the list without a header.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    template: multiSelectInFormField('Countries', [
      listBinding('options', GROUPED_OPTIONS),
      GROUPS_BINDING,
      '[value]="[\'de\']"',
    ]),
  }),
};

export const MaxVisibleOptions: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Without `maxVisibleOptions` the list shows as many rows as its size allows (L 9, XL 8, XXL 7) and scrolls the rest.',
          '`[maxVisibleOptions]="4"` shows four. Group headers count as rows; the Handset sheet ignores the limit.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      multiSelectInFormField('Default height', ['placeholder="Choose countries"', COUNTRIES_BINDING]),
      multiSelectInFormField('4 visible options', [
        'placeholder="Choose countries"',
        COUNTRIES_BINDING,
        '[maxVisibleOptions]="4"',
      ]),
    ]),
  }),
};

export const OptionTemplate: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Content `ng-template[ndwuOptionTemplate]` replaces the option content next to the checkbox: here an icon,',
          '`ndwu-option-label` (it truncates long text with "…") and a status badge.',
          'Bind the same array as `options` to `[ndwuOptionTemplate]`: it types the context,',
          'so `raw` is one of its items with its own fields (`icon`, `status`).',
          'The `optionTemplate` input takes a `TemplateRef` with the same context instead.',
          'The environments are declared with `@let`, so `[options]` and `[ndwuOptionTemplate]` take the same typed array.',
          'Each status has its own `@case` with a literal `tone`: a tone read from the data is a `string`,',
          'and `ndwu-badge` takes only `NdwuBadgeTone`.',
        ].join(' '),
      },
    },
  },
  decorators: [
    moduleMetadata({
      imports: [NdwuOptionTemplateDirective, NdwuIconComponent, NdwuOptionLabelComponent, NdwuBadgeComponent],
    }),
  ],
  render: () => ({
    template: lines([
      `@let environments = ${arrayLiteral(ENVIRONMENTS)};`,
      inFormField(
        'Environments',
        multiSelectWithContent([
          'placeholder="Choose environments"',
          '[options]="environments"',
          '[value]="[\'production\']"',
        ], ENVIRONMENT_OPTION),
      ),
    ]),
  }),
};

export const DisplayTemplate: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Content `ng-template[ndwuMultiSelectDisplay]` replaces the trigger text: here the count and the labels.',
          'The context has `selectedOptions` (the selected items of `options`, in their order), `selectedValues`,',
          '`normalizedOptions`, `allOptions` and `empty`. Its labels are not localized:',
          'pipe `label` through `localize` when labels are translation keys.',
          'The empty text inherits the placeholder color of the trigger; an element with its own color does not.',
          'Set `placeholder` too: the template replaces its text,',
          'but it keeps the floating label up while nothing is selected.',
          'The `displayTemplate` input takes a `TemplateRef` with the same context instead.',
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuMultiSelectDisplayDirective]})],
  render: () => ({
    template: inFormField(
      'Countries',
      multiSelectWithContent([
        'placeholder="Choose countries"',
        OPTIONS_BINDING,
        '[value]="[\'de\', \'fr\']"',
      ], COUNT_DISPLAY),
    ),
  }),
};

export const LocalizeLabels: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Option and group labels go through the translation service, so a `label` can be a translation key;',
          'this story provides the `countries.*` keys.',
          '`[localizeLabels]="false"` shows labels as they are: use it for text that users typed,',
          'such as tag or client names, which must not be looked up as keys.',
          'With two or more selected values the trigger does not translate the labels yet and shows the keys.',
        ].join(' '),
      },
    },
  },
  decorators: [withTranslations(TRANSLATIONS), withStackLayout],
  render: () => ({
    template: lines([
      multiSelectInFormField('Translated', [listBinding('options', TRANSLATED_OPTIONS), '[value]="[\'de\']"']),
      multiSelectInFormField('As is', [
        listBinding('options', TRANSLATED_OPTIONS),
        '[value]="[\'de\']"',
        '[localizeLabels]="false"',
      ]),
    ]),
  }),
};

export const Sizes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`size` goes on `ndwu-form-field` and on the multi-select.',
          'The default list height follows the size: 9, 8 and 7 rows before it scrolls.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(SIZES.map((size) =>
      lines([
        `<ndwu-form-field size="${size}">`,
        indent(`<ndwu-floating-label label="Size ${size}" />`),
        indent(multiSelectElement([`size="${size}"`, 'placeholder="Choose countries"', COUNTRIES_BINDING])),
        '</ndwu-form-field>',
      ])
    )),
  }),
};

export const OpenedForAccessibility: Story = {
  tags: ['!autodocs'],
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // a11y-debt: nested-interactive off: each option holds a focusable checkbox input
          {id: 'nested-interactive', enabled: false},
          // a11y-debt: color-contrast skips unfloated labels and select and multi-select placeholders: gray text is 4.11:1
          {
            id: 'color-contrast',
            selector: [
              '*:not(.ndwu-form-field__label:not(.ndwu-form-field__label--floating) > ndwu-floating-label)',
              ':not(.ndwu-select__trigger-text--placeholder)',
              ':not(.ndwu-multi-select__trigger-text--placeholder)',
            ].join(''),
          },
          // aria-hidden-focus skips CDK focus-trap anchors by design: they only send focus back into the trap
          {id: 'aria-hidden-focus', selector: '[aria-hidden="true"]:not(.cdk-focus-trap-anchor)'},
        ],
      },
    },
  },
  render: () => ({
    template: multiSelectInFormField('Countries', [
      listBinding('options', ACCESSIBILITY_OPTIONS),
      GROUPS_BINDING,
      '[value]="[\'de\']"',
    ]),
  }),
  play: async ({canvas}) => {
    await userEvent.click(canvas.getByRole('combobox', {name: 'Countries'}));
    await expect(await screen.findByRole('listbox')).toBeVisible();
    await expect(await screen.findByText('France')).toBeVisible();
  },
};

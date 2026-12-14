import {
  NDWU_ICON_NAME,
  NDWU_SIZE,
  NdwuBadgeComponent,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuHintDirective,
  NdwuIconComponent,
  type NdwuIconName,
  type NdwuOption,
  type NdwuOptionGroup,
  NdwuOptionLabelComponent,
  NdwuOptionTemplateDirective,
  NdwuSelectComponent,
} from '@ndw-ui-kit/core';
import {NdwuHelperMessageComponent} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {expect, screen, userEvent} from 'storybook/test';
import {SbSelectDynamicOptionsComponent} from '@sb/demos/select-dynamic-options.component';
import selectDynamicOptionsTemplate from '@sb/demos/select-dynamic-options.component.html?raw';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType, sizeArgType, textArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withNarrowLayout, withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral, indent} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';
import {withTranslations} from '@sb/helpers/story-translations';

type SelectStoryArgs = NdwuSelectComponent & SizeArg;

type Story = StoryObj<SelectStoryArgs>;

interface SelectFieldTemplate {
  ref: string;
  label: string;
  select: readonly string[];
  field?: readonly string[];
  optionTemplate?: string;
  hint?: {id: string; text: string};
}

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

const ACTIONS: readonly NdwuOption[] = [
  {value: 'restart', label: 'Restart device'},
  {value: 'update', label: 'Update firmware'},
  {value: 'reset', label: 'Factory reset', variant: 'danger'},
  {value: 'delete', label: 'Delete device', variant: 'danger', disabled: true},
];

const ENVIRONMENTS: readonly (NdwuOption & {icon: NdwuIconName; status: string})[] = [
  {value: 'production', label: 'Production', icon: NDWU_ICON_NAME.CHECK_S, status: 'live'},
  {value: 'staging', label: 'Staging', icon: NDWU_ICON_NAME.WARNING_S, status: 'testing'},
  {value: 'development', label: 'Development', icon: NDWU_ICON_NAME.INFO_S, status: 'draft'},
];

const LONG_OPTIONS: readonly NdwuOption[] = [
  {value: 'home', label: 'Home network'},
  {
    value: 'office',
    label: 'Office network on the second floor with a guest segment, a segment for printers and scanners '
      + 'and a segment for the video cameras in the parking area',
  },
  {
    value: 'vpn',
    label: 'Site-to-site VPN tunnel between the headquarters in Amsterdam and the branch offices in Berlin, '
      + 'Prague, Vienna and Zurich, with failover to the backup LTE link',
  },
];

const HIDDEN_OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany'},
  {value: 'ch', label: 'Switzerland'},
  {value: 'at', label: 'Austria'},
  {value: 'legacy', label: 'Legacy region', hidden: true},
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

const listAttribute = (name: string, items: readonly unknown[]): string => `[${name}]="${arrayLiteral(items)}"`;

const listBinding = (name: string, items: readonly unknown[]): string => {
  return listAttribute(name, items)
    .split('\n')
    .join('\n    ');
};

const OPTIONS_ATTRIBUTE = listAttribute('options', OPTIONS);
const GROUPS_ATTRIBUTE = listAttribute('groups', GROUPS);
const COUNTRIES_ATTRIBUTE = listAttribute('options', COUNTRIES);

const listSource = (code: string, name: string, items: readonly unknown[] | undefined): string => {
  const binding = items === undefined || items.length === 0 ? '' : `\n    ${listBinding(name, items)}`;

  return code.replace(`\n    [${name}]="${name}"`, binding);
};

const selectSourceTransform: typeof argsSourceTransform = (code, context) => {
  const options = context.args['options'] as readonly NdwuOption[] | undefined;
  const groups = context.args['groups'] as readonly NdwuOptionGroup[] | undefined;

  return argsSourceTransform(listSource(listSource(code, 'options', options), 'groups', groups), context);
};

const selectField = ({ref, label, select, field = [], optionTemplate, hint}: SelectFieldTemplate): string => {
  const describedBy = hint === undefined ? [] : [`ariaDescribedby="${hint.id}"`];
  const attributes = [...select, `[ariaLabelledby]="${ref}.labelId()"`, ...describedBy]
    .map((attribute) => indent(indent(attribute)));
  const selectElement = optionTemplate === undefined
    ? ['  <ndwu-select', ...attributes, '  />']
    : ['  <ndwu-select', ...attributes, '  >', indent(indent(optionTemplate)), '  </ndwu-select>'];

  return lines([
    '<ndwu-form-field',
    ...[`#${ref}`, ...field].map(indent),
    '>',
    `  <ndwu-floating-label label="${label}" />`,
    ...selectElement,
    ...(hint === undefined ? [] : [`  <ndwu-helper-message ndwuHint id="${hint.id}" helperMessage="${hint.text}" />`]),
    '</ndwu-form-field>',
  ]);
};

const ENVIRONMENT_OPTION = lines([
  '<ng-template [ndwuOptionTemplate]="environments" let-raw="raw" let-label="label">',
  '  @if (raw; as item) {',
  '    <ndwu-icon [name]="item.icon" aria-hidden="true" />',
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

const DYNAMIC_OPTIONS_DOCS = {
  source: {
    code: selectDynamicOptionsTemplate.trimEnd(),
    language: 'html',
  },
};

const DYNAMIC_OPTIONS_NOTE = 'The handlers and signals live in '
  + '[select-dynamic-options.component.ts](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/select-dynamic-options.component.ts), '
  + 'the template in '
  + '[select-dynamic-options.component.html](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/select-dynamic-options.component.html).';

const meta: Meta<SelectStoryArgs> = {
  title: 'Core/Dropdown/Select',
  component: NdwuSelectComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent]})],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component: [
          'Single selection control without an Angular forms dependency; controlled through `value` and `valueChange`.',
          'Put the select in `ndwu-form-field` and set `size` and `readonly` on both the frame and the select.',
          'On Handset screens the list opens as a full-screen sheet with `sheetTitle` and a close button.',
          'In a reactive form use `ndwu-select-field`.',
        ].join(' '),
      },
      source: {
        transform: selectSourceTransform,
      },
    },
  },
  argTypes: {
    value: textArgType('Selected option value; update it from `valueChange`'),
    options: {
      control: 'object',
      description: [
        'Options: `value`, `label` (passed through the translation service when `localizeLabels`),',
        'optional `groupId`, `disabled`, `hidden`, `variant`; see Danger Options and Hidden Option',
      ].join(' '),
    },
    optionAdapter: {
      control: false,
      description:
        'Maps domain items to options (`value`, `label` and optional `disabled`, `hidden`, `variant`, `groupId`) by key or function; without it `options` are `NdwuOption[]`',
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
      description:
        'Option rows visible before the list scrolls, group headers included; empty keeps the size default (L 9, XL 8, XXL 7); ignored in the Handset sheet',
    },
    optionTemplate: {
      control: false,
      description: [
        '`TemplateRef` for the option content; the context has `$implicit` (the option), `raw`, `label`, `selected`',
        'and `disabled`. Content `ng-template[ndwuOptionTemplate]` does the same; see Option Template',
      ].join(' '),
    },
    placeholder: textArgType('Placeholder shown while no option is selected'),
    sheetTitle: textArgType('Title of the Handset sheet, passed through the `localize` pipe'),
    closeButtonAriaLabel: textArgType('`aria-label` of the sheet close button, passed through the `localize` pipe'),
    disabled: booleanArgType('Disables the control'),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
    invalid: booleanArgType('Shows the invalid style'),
    required: booleanArgType('Sets `aria-required` on the trigger'),
    id: textArgType('Id of the focusable trigger'),
    name: textArgType('Hidden input name for native form submission'),
    ariaLabel: textArgType('Accessible name when there is no visible label, passed through the `localize` pipe'),
    ariaLabelledby: {
      control: false,
      description:
        'Id of the element that labels the trigger; the stories bind the floating label id, `field.labelId()`',
    },
    ariaDescribedby: textArgType('Id of the element that describes the trigger'),
    size: sizeArgType(SIZES),
    valueChange: outputArgType('valueChange', 'Emits the selected value on user selection'),
    blurred: outputArgType('blurred', 'Emits when the trigger blurs or the panel closes'),
  },
  args: {
    value: 'de',
    options: OPTIONS,
    groups: GROUPS,
    placeholder: 'Choose a country',
    maxVisibleOptions: null,
    localizeLabels: true,
    sheetTitle: 'Country',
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
  #field
  [size]="size"
  [readonly]="readonly"
>
  <ndwu-floating-label
    label="Country"
    [required]="required"
  />
  <ndwu-select
    [options]="options"
    [groups]="groups"
    ${argsToTemplate(args, {exclude: ['ariaLabelledby', 'options', 'groups']})}
    [ariaLabelledby]="field.labelId()"
  />
</ndwu-form-field>`,
  }),
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('valueChange', (value) => ({value}))],
};

export const States: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      selectField({
        ref: 'disabledField',
        label: 'Disabled',
        select: [OPTIONS_ATTRIBUTE, 'value="de"', '[disabled]="true"'],
      }),
      selectField({
        ref: 'readonlyField',
        label: 'Readonly',
        field: ['[readonly]="true"'],
        select: [OPTIONS_ATTRIBUTE, 'value="fr"', '[readonly]="true"'],
      }),
      selectField({
        ref: 'invalidField',
        label: 'Invalid',
        select: [OPTIONS_ATTRIBUTE, 'value="jp"', '[invalid]="true"'],
      }),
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
    template: selectField({
      ref: 'field',
      label: 'Country',
      select: [listAttribute('options', GROUPED_OPTIONS), GROUPS_ATTRIBUTE, 'value="de"'],
    }),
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
      selectField({
        ref: 'defaultField',
        label: 'Default height',
        select: ['placeholder="Choose a country"', COUNTRIES_ATTRIBUTE],
      }),
      selectField({
        ref: 'fourField',
        label: '4 visible options',
        select: ['placeholder="Choose a country"', COUNTRIES_ATTRIBUTE, '[maxVisibleOptions]="4"'],
      }),
    ]),
  }),
};

export const DangerOptions: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`variant: \'danger\'` shows a destructive option in red.',
          'Danger options keep the standard selected, active and disabled backgrounds;',
          'an unselected, enabled one gets a pale red hover fill. `Delete device` is also `disabled`.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    template: selectField({
      ref: 'field',
      label: 'Action',
      select: ['placeholder="Choose an action"', listAttribute('options', ACTIONS)],
    }),
  }),
};

export const OptionTemplate: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Content `ng-template[ndwuOptionTemplate]` replaces the option content: here an icon,',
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
      selectField({
        ref: 'field',
        label: 'Environment',
        select: ['placeholder="Choose an environment"', '[options]="environments"'],
        optionTemplate: ENVIRONMENT_OPTION,
      }),
    ]),
  }),
};

export const DynamicOptions: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      ...DYNAMIC_OPTIONS_DOCS,
      description: {
        story: [
          'The panel height follows the option count. A click outside closes the panel,',
          'so start the auto change, open the list and watch it grow to 15 options and shrink to one;',
          `the buttons add or remove three at a time. ${DYNAMIC_OPTIONS_NOTE}`,
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [SbSelectDynamicOptionsComponent]})],
  render: () => ({
    template: '<sb-select-dynamic-options />',
  }),
};

export const LongOptions: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'The panel is at least as wide as the field and grows with long labels up to 640 px',
          '(or up to the field width, when the field is wider); longer labels end with "…".',
          'In the Handset sheet labels wrap to two lines.',
        ].join(' '),
      },
    },
  },
  decorators: [withNarrowLayout],
  render: () => ({
    template: selectField({
      ref: 'field',
      label: 'Network',
      select: ['placeholder="Choose a network"', listAttribute('options', LONG_OPTIONS)],
    }),
  }),
};

export const HiddenOption: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`Legacy region` has `hidden: true`: the list leaves it out, but the trigger shows it while it is the value.',
          'The hint under the select is `ndwu-helper-message` with `ndwuHint`,',
          'which adds a hint without `ndwu-select-field`; `ariaDescribedby` points the combobox at its `id`.',
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuHintDirective, NdwuHelperMessageComponent]})],
  render: () => ({
    template: selectField({
      ref: 'field',
      label: 'Region',
      select: [listAttribute('options', HIDDEN_OPTIONS), 'value="legacy"'],
      hint: {id: 'regionHint', text: 'Legacy region is no longer offered'},
    }),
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
        ].join(' '),
      },
    },
  },
  decorators: [withTranslations(TRANSLATIONS), withStackLayout],
  render: () => ({
    template: lines([
      selectField({
        ref: 'translatedField',
        label: 'Translated',
        select: [listAttribute('options', TRANSLATED_OPTIONS), 'value="de"'],
      }),
      selectField({
        ref: 'rawField',
        label: 'As is',
        select: [listAttribute('options', TRANSLATED_OPTIONS), 'value="de"', '[localizeLabels]="false"'],
      }),
    ]),
  }),
};

export const Sizes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`size` goes on `ndwu-form-field` and on the select.',
          'The default list height follows the size: 9, 8 and 7 rows before it scrolls.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(
      SIZES.map((size) =>
        selectField({
          ref: `${size.toLowerCase()}Field`,
          label: `Size ${size}`,
          field: [`size="${size}"`],
          select: [`size="${size}"`, 'placeholder="Choose a country"', COUNTRIES_ATTRIBUTE],
        })
      ),
    ),
  }),
};

export const OpenedForAccessibility: Story = {
  tags: ['!autodocs'],
  parameters: FIXED_STORY_PARAMETERS,
  render: () => ({
    template: selectField({
      ref: 'field',
      label: 'Country',
      select: [listAttribute('options', ACCESSIBILITY_OPTIONS), GROUPS_ATTRIBUTE, 'value="de"'],
    }),
  }),
  play: async ({canvas}) => {
    await userEvent.click(canvas.getByRole('combobox', {name: 'Country'}));
    await expect(await screen.findByRole('listbox')).toBeVisible();
  },
};

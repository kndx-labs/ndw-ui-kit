import {
  NDWU_ICON_NAME,
  NDWU_SIZE,
  NdwuAutocompleteComponent,
  NdwuAutocompleteFilter,
  NdwuAutocompleteOption,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuHintDirective,
  NdwuIconComponent,
  NdwuIconName,
  NdwuLinkComponent,
  NdwuOptionGroup,
  NdwuOptionLabelComponent,
} from '@ndw-ui-kit/core';
import {NdwuHelperMessageComponent} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {expect, screen, userEvent} from 'storybook/test';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType, sizeArgType, textArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral, indent} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';

type AutocompleteStoryArgs = NdwuAutocompleteComponent & SizeArg;

type Story = StoryObj<AutocompleteStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const CITIES: readonly NdwuAutocompleteOption[] = [
  'Amsterdam',
  'Berlin',
  'Bern',
  'Brussels',
  'Munich',
  'Paris',
  'Prague',
  'Vienna',
  'Zurich',
].map((city) => ({value: city.toLowerCase(), label: city}));

const SHORT_CITIES = CITIES.slice(1, 4);

const SEARCH_GROUPS: readonly NdwuOptionGroup[] = [
  {id: 'articles', label: 'Articles'},
  {id: 'settings', label: 'Settings'},
];

const SEARCH_OPTIONS: readonly NdwuAutocompleteOption[] = [
  {value: 'wifi-setup', label: 'Wi-Fi network setup', groupId: 'articles'},
  {value: 'wifi-guest', label: 'Guest Wi-Fi network', groupId: 'articles'},
  {value: 'mesh', label: 'Mesh Wi-Fi system', groupId: 'articles'},
  {value: 'firmware', label: 'Firmware update', groupId: 'articles'},
  {value: 'wifi-channel', label: 'Wi-Fi channel', groupId: 'settings'},
  {value: 'wifi-password', label: 'Wi-Fi password', groupId: 'settings'},
  {value: 'port-forwarding', label: 'Port forwarding', groupId: 'settings'},
  {value: 'dns', label: 'DNS settings', groupId: 'settings'},
  {value: 'factory-reset', label: 'Factory reset', groupId: 'settings', variant: 'danger'},
];

const COUNTRIES: readonly (NdwuAutocompleteOption & {icon: NdwuIconName})[] = [
  {value: 'de', label: 'Germany', icon: NDWU_ICON_NAME.ROUTER_S},
  {value: 'fr', label: 'France', icon: NDWU_ICON_NAME.WARNING_S},
  {value: 'it', label: 'Italy', icon: NDWU_ICON_NAME.INFO_S},
  {value: 'nl', label: 'Netherlands', icon: NDWU_ICON_NAME.ROUTER_S},
  {value: 'dk', label: 'Denmark', icon: NDWU_ICON_NAME.INFO_S},
  {value: 'jp', label: 'Japan', icon: NDWU_ICON_NAME.WARNING_S},
];

const startsWith: NdwuAutocompleteFilter = (option, query) => {
  return option.label.toLocaleLowerCase().startsWith(query.toLocaleLowerCase());
};

const autocompleteElement = (attributes: readonly string[]): string => {
  return lines(['<ndwu-autocomplete', ...attributes.map(indent), '/>']);
};

const formField = (content: string, attributes: readonly string[] = []): string => {
  return lines([
    `<ndwu-form-field${attributes.map((attribute) => ` ${attribute}`).join('')}>`,
    indent(content),
    '</ndwu-form-field>',
  ]);
};

const optionsBinding = (options: readonly object[]): string => `[options]="${arrayLiteral(options)}"`;

const groupsBinding = (groups: readonly object[]): string => `[groups]="${arrayLiteral(groups)}"`;

const SEARCH_FOOTER = lines([
  '<ng-template #searchFooter>',
  '  <a ndwuLink external target="_blank" href="https://example.com/search">',
  '    Search in the Knowledge base',
  '  </a>',
  '</ng-template>',
]);

const SEARCH_ATTRIBUTES = [
  'ariaLabel="Search"',
  'placeholder="Search settings and articles"',
  optionsBinding(SEARCH_OPTIONS),
  groupsBinding(SEARCH_GROUPS),
];

const SEARCH_WITH_FOOTER = lines([
  SEARCH_FOOTER,
  formField(autocompleteElement([...SEARCH_ATTRIBUTES, '[footer]="searchFooter"'])),
]);

const COUNTRY_OPTION = lines([
  '<ng-template #countryOption let-option let-raw="raw" let-query="query">',
  '  @if (raw?.icon; as icon) {',
  '    <ndwu-icon [name]="icon" aria-hidden="true" />',
  '  }',
  '  @let text = query ?? \'\';',
  '  @let start = text ? option.label.toLocaleLowerCase().indexOf(text.toLocaleLowerCase()) : -1;',
  '  <ndwu-option-label>',
  '    @if (start >= 0) {',
  '      {{ option.label.slice(0, start) }}<strong>{{ option.label.slice(start, start + text.length) }}</strong>{{ option.label.slice(start + text.length) }}',
  '    } @else {',
  '      {{ option.label }}',
  '    }',
  '  </ndwu-option-label>',
  '</ng-template>',
]);

const meta: Meta<AutocompleteStoryArgs> = {
  title: 'Core/Dropdown/Autocomplete',
  component: NdwuAutocompleteComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component: [
          'Text input that suggests options from `options` as the user types; the user can also keep any typed text.',
          'Controlled through `value` and `valueChange`; `optionSelected` reports a picked option.',
          'On Handset screens the list opens as a full-screen sheet with its own search field.',
          'The input takes its frame from `ndwu-form-field`, so put it inside one, with a label and hint if needed;',
          'or use `ndwu-autocomplete-field` with a reactive form.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuFormFieldComponent]})],
  argTypes: {
    value: textArgType('Text in the input; update it from `valueChange`'),
    options: {
      control: 'object',
      description: [
        'Suggestions: `value`, `label` (passed through the translation service when `localizeLabels`),',
        'optional `groupId`, `disabled`, `hidden`, `variant`',
      ].join(' '),
    },
    groups: {
      control: 'object',
      description: 'Groups (`id`, `label`) that options join through `groupId`; see Groups',
    },
    filter: {
      control: false,
      description: [
        '`(option, query) => boolean` over the trimmed text; `null` shows every option (filter on the server).',
        'See Filter',
      ].join(' '),
    },
    placeholder: textArgType('Placeholder, passed through the `localize` pipe'),
    id: textArgType('Id of the native input; a generated id is used when empty'),
    ariaLabel: textArgType('Accessible name when there is no visible label, passed through the `localize` pipe'),
    ariaLabelledby: textArgType('Id of the element that labels the input'),
    ariaDescribedby: textArgType('Id of the element that describes the input'),
    disabled: booleanArgType('Disables the input'),
    readonly: booleanArgType('Makes the input read-only; the list does not open'),
    required: booleanArgType('Sets `aria-required` on the input'),
    invalid: booleanArgType('Shows the error style and sets `aria-invalid`'),
    localizeLabels: booleanArgType('Passes option and group labels through the translation service'),
    sheetTitle: textArgType('Title of the Handset sheet, passed through the `localize` pipe'),
    clearButtonAriaLabel: textArgType('`aria-label` of the clear button, passed through the `localize` pipe'),
    closeButtonAriaLabel: textArgType('`aria-label` of the sheet close button, passed through the `localize` pipe'),
    footer: {
      control: false,
      description: '`TemplateRef` shown under the options, also when nothing matches; see Footer',
    },
    optionTemplate: {
      control: false,
      description: [
        '`TemplateRef` for the option content; the context has `$implicit` (the option), `raw`, `label`, `selected`,',
        '`disabled` and `query`.',
        'See Option Template',
      ].join(' '),
    },
    maxVisibleOptions: {
      control: 'number',
      description: 'Options visible before the list scrolls; empty keeps the default height',
    },
    size: sizeArgType(SIZES),
    valueChange: outputArgType('valueChange', 'Emits the text on input, clear and option pick'),
    optionSelected: outputArgType('optionSelected', 'Emits the picked option'),
    blurred: outputArgType('blurred', 'Emits when focus leaves the input, unless it moves into the list'),
  },
  args: {
    value: '',
    options: [...CITIES],
    groups: [],
    placeholder: 'Start typing a city',
    id: '',
    ariaLabel: 'City',
    ariaLabelledby: null,
    ariaDescribedby: null,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    localizeLabels: true,
    sheetTitle: 'City',
    clearButtonAriaLabel: 'Clear',
    closeButtonAriaLabel: 'Close',
    maxVisibleOptions: null,
  },
  render: (args) => ({
    props: args,
    template: formField(
      autocompleteElement([
        optionsBinding(args.options ?? []),
        ...((args.groups?.length ?? 0) > 0 ? [groupsBinding(args.groups)] : []),
        argsToTemplate(args, {exclude: ['options', 'groups']}),
      ]),
      [...(args.size ? [`size="${args.size}"`] : []), ...(args.readonly ? ['readonly'] : [])],
    ),
  }),
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('valueChange', (value) => ({value}))],
};

export const Groups: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Options with a `groupId` are listed under the header of their group from `groups`. Type `wi` to filter both groups.',
          '`Factory reset` has `variant: \'danger\'`; type `re` to see it.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    template: formField(autocompleteElement(SEARCH_ATTRIBUTES)),
  }),
};

export const Filter: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'The default filter, `ndwuAutocompleteContainsFilter`, matches the text anywhere in the label.',
          'Here `startsWith` is',
          '`(option, query) => option.label.toLocaleLowerCase().startsWith(query.toLocaleLowerCase())`:',
          'type `a` and only Amsterdam is left, where the default filter also keeps Paris, Prague and Vienna.',
          '`[filter]="null"` shows every option: filter on the server and update `options` from `valueChange`.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    props: {startsWith},
    template: formField(
      autocompleteElement([
        'ariaLabel="City"',
        'placeholder="Start typing a city"',
        optionsBinding(CITIES),
        '[filter]="startsWith"',
      ]),
    ),
  }),
};

export const MaxVisibleOptions: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The list shows four options and scrolls the rest.',
      },
    },
  },
  render: () => ({
    template: formField(
      autocompleteElement([
        'ariaLabel="City"',
        'placeholder="Start typing a city"',
        optionsBinding(CITIES),
        '[maxVisibleOptions]="4"',
      ]),
    ),
  }),
};

export const Footer: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story:
          '`footer` takes a template shown under the options. It stays when no option matches: type `xyz` to see it alone.',
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuLinkComponent]})],
  render: () => ({
    template: SEARCH_WITH_FOOTER,
  }),
};

export const OptionTemplate: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`optionTemplate` replaces the option content. `raw` is the option as passed in `options`, with its own fields',
          '(`icon` here); `query` is the trimmed text, so the template shows the matched part in bold.',
          'The options are declared with `@let`: `[options]` takes `NdwuAutocompleteOption[]`,',
          'and under `strictTemplates` an inline object literal with an extra field (`icon`) is an excess-property error.',
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuIconComponent, NdwuOptionLabelComponent]})],
  render: () => ({
    template: lines([
      `@let countries = ${arrayLiteral(COUNTRIES)};`,
      COUNTRY_OPTION,
      formField(
        autocompleteElement([
          'ariaLabel="Country"',
          'placeholder="Search countries"',
          '[options]="countries"',
          '[optionTemplate]="countryOption"',
        ]),
      ),
    ]),
  }),
};

export const States: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: '`readonly` goes on `ndwu-form-field` and on the autocomplete, as `ndwu-autocomplete-field` does.',
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      formField(
        autocompleteElement([
          'ariaLabel="Disabled"',
          'value="Berlin"',
          '[disabled]="true"',
          optionsBinding(SHORT_CITIES),
        ]),
      ),
      formField(
        autocompleteElement([
          'ariaLabel="Read-only"',
          'value="Berlin"',
          '[readonly]="true"',
          optionsBinding(SHORT_CITIES),
        ]),
        ['readonly'],
      ),
      formField(
        autocompleteElement([
          'ariaLabel="Invalid"',
          'placeholder="Start typing a city"',
          '[invalid]="true"',
          optionsBinding(SHORT_CITIES),
        ]),
      ),
    ]),
  }),
};

export const Sizes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: '`size` goes on `ndwu-form-field` and on the autocomplete, as `ndwu-autocomplete-field` does.',
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(
      SIZES.map((size) =>
        formField(
          autocompleteElement([
            `size="${size}"`,
            `ariaLabel="Size ${size}"`,
            `placeholder="Size ${size}"`,
            optionsBinding(SHORT_CITIES),
          ]),
          [`size="${size}"`],
        )
      ),
    ),
  }),
};

export const InFormField: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'The other stories use `ariaLabel`; here `ndwu-form-field` carries a visible floating label and a hint.',
          'In a reactive form use `ndwu-autocomplete-field`.',
        ].join(' '),
      },
    },
  },
  decorators: [
    moduleMetadata({
      imports: [NdwuFloatingLabelComponent, NdwuHintDirective, NdwuHelperMessageComponent],
    }),
  ],
  render: () => ({
    template: formField(
      lines([
        '<ndwu-floating-label label="City" />',
        autocompleteElement(['placeholder="Start typing a city"', optionsBinding(CITIES)]),
        '<ndwu-helper-message ndwuHint helperMessage="Pick a city from the list or type your own" />',
      ]),
    ),
  }),
};

export const OpenedForAccessibility: Story = {
  tags: ['!autodocs'],
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [moduleMetadata({imports: [NdwuLinkComponent]})],
  render: () => ({
    template: SEARCH_WITH_FOOTER,
  }),
  play: async ({canvas}) => {
    await userEvent.type(canvas.getByRole('combobox', {name: 'Search'}), 'wi');
    await expect(await screen.findByRole('listbox')).toBeVisible();
    await expect(await screen.findByRole('option', {name: 'Wi-Fi network setup'})).toBeVisible();
  },
};

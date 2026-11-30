import {NDWU_SIZE, NdwuButtonComponent} from '@ndw-ui-kit/core';
import {NdwuTableToolbarComponent} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withStackLayout} from '@sb/helpers/story-layout';
import {lines} from '@sb/helpers/story-template';

type ToolbarStoryArgs = NdwuTableToolbarComponent & SizeArg;

type Story = StoryObj<ToolbarStoryArgs>;

const SIZES = Object.values(NDWU_SIZE);
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const toolbar = (attributes: string, secondaryLabel: string): string => {
  return lines([
    `<ndwu-table-toolbar${attributes ? ` ${attributes}` : ''}>`,
    '  <button ndwuTableToolbarStart ndwu-button variant="primary" icon="add_S" label="Add device"></button>',
    `  <button ndwuTableToolbarStart ndwu-button variant="secondary" label="${secondaryLabel}"></button>`,
    '  <button ndwuTableToolbarEnd ndwu-button variant="ghost" icon="settings_S" label="Settings"></button>',
    '</ndwu-table-toolbar>',
  ]);
};

const meta: Meta<ToolbarStoryArgs> = {
  title: 'Table/Toolbar',
  component: NdwuTableToolbarComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuButtonComponent]})],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component: [
          'Bar above a table: elements with `ndwuTableToolbarStart` go to the start group on the left,',
          'elements with `ndwuTableToolbarEnd` to the end group on the right; the groups wrap on narrow screens.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    size: {
      ...sizeArgType(SIZES),
      description: [
        'Toolbar size: vertical padding 4 / 8 / 12 / 16 px and gap between the groups 8 / 8 / 12 / 16 px for S / L / XL / XXL.',
        'Kit components inside, such as buttons, take the toolbar size.',
        '`inherit` takes it from the Size toolbar or the nearest size provider, else `XL`',
      ].join(' '),
    },
  },
  render: (args) => ({
    props: args,
    template: toolbar(argsToTemplate(args), 'Remove'),
  }),
};

export default meta;

export const Default: Story = {};

export const Sizes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {description: {story: 'Padding grows with the size, the gap from L up; the buttons inside follow it.'}},
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(SIZES.map((size) => toolbar(`size="${size}"`, `Size ${size}`))),
  }),
};

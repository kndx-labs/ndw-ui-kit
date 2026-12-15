import {computed, signal} from '@angular/core';
import {NDWU_SIZE, NdwuCheckboxComponent} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {expect, fn, userEvent, within} from 'storybook/test';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType, sizeArgType, textArgType} from '@sb/helpers/arg-types';
import {AriaArgs, SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {SubmitArg, nativeFormTemplate, submitArgType, submitProps, withNativeForm} from '@sb/helpers/story-form';
import {withRowLayout, withStackLayout} from '@sb/helpers/story-layout';
import {group, lines} from '@sb/helpers/story-template';

type CheckboxStoryArgs = NdwuCheckboxComponent & SizeArg & AriaArgs & SubmitArg;

type Story = StoryObj<CheckboxStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'default',
    keys: [
      'checkbox-border-color',
      'checkbox-bg',
      'checkbox-label-color',
      'checkbox-secondary-text-color',
      'checkbox-checkmark-color',
    ],
  },
  {
    title: 'hover',
    keys: ['checkbox-hover-border-color', 'checkbox-hover-bg'],
  },
  {
    title: 'active',
    keys: ['checkbox-active-border-color', 'checkbox-active-bg'],
  },
  {
    title: 'focus',
    keys: ['checkbox-focus-border-color', 'checkbox-focus-bg', 'checkbox-focus-color'],
  },
  {
    title: 'focus rings',
    kind: 'text',
    keys: ['checkbox-focus-ring', 'checkbox-checked-focus-ring', 'checkbox-invalid-focus-ring'],
  },
  {
    title: 'checked',
    keys: ['checkbox-checked-border-color', 'checkbox-checked-bg'],
  },
  {
    title: 'disabled',
    keys: [
      'checkbox-disabled-bg',
      'checkbox-disabled-border-color',
      'checkbox-disabled-checkmark-color',
      'checkbox-label-disabled-color',
      'checkbox-secondary-text-disabled-color',
    ],
  },
  {
    title: 'invalid',
    keys: ['checkbox-invalid-border-color', 'checkbox-invalid-hover-border-color'],
  },
];

const meta: Meta<CheckboxStoryArgs> = {
  title: 'Core/Checkbox',
  component: NdwuCheckboxComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component:
          'Checkbox with an optional label and secondary text; controlled through `checked` and `checkedChange`.',
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    'checked': booleanArgType('Checked state; update it from `checkedChange`'),
    'indeterminate': booleanArgType('Shows the mixed state; a click clears it on the native input'),
    'disabled': booleanArgType('Disables the checkbox'),
    'invalid': booleanArgType('Shows the error style'),
    'required': booleanArgType('Sets `required` on the native input for form validation'),
    'id': textArgType('Id of the native input; a generated id is used when empty'),
    'name': textArgType('Native `name`, sent with the form'),
    'value': textArgType('Native `value`, sent when checked; the browser sends `on` when unset'),
    'aria-label': textArgType('Accessible name when there is no visible label'),
    'aria-labelledby': textArgType('Id of the element that labels the checkbox'),
    'aria-describedby': textArgType('Id of the element that describes the checkbox'),
    'inputTabIndex': {
      control: 'number',
      description: '`tabindex` of the native input',
    },
    'label': textArgType('Label text, passed through the `localize` pipe'),
    'secondaryText': textArgType('Text under the label, passed through the `localize` pipe'),
    'size': sizeArgType(SIZES),
    'checkedChange': outputArgType('checkedChange', 'Emits the new checked state on user change'),
    'focused': outputArgType('focused', 'Emits when the native input gets focus'),
    'blurred': outputArgType('blurred', 'Emits when the native input loses focus'),
  },
  args: {
    'checked': false,
    'indeterminate': false,
    'disabled': false,
    'invalid': false,
    'required': false,
    'id': '',
    'name': null,
    'value': null,
    'aria-label': null,
    'aria-labelledby': null,
    'aria-describedby': null,
    'inputTabIndex': null,
    'label': 'Accept terms and conditions',
    'secondaryText': 'By checking this box, you agree to our terms of service',
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-checkbox ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('checkedChange', (checked) => ({checked, indeterminate: false}))],
};

export const Sizes: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  render: () => ({
    template: lines(
      SIZES.map((size) => `<ndwu-checkbox size="${size}" label="Size ${size}" secondaryText="Additional text" />`),
    ),
  }),
};

export const States: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      group([
        '<ndwu-checkbox label="Unchecked" />',
        '<ndwu-checkbox label="Checked" [checked]="true" />',
        '<ndwu-checkbox label="Indeterminate" [indeterminate]="true" />',
        '<ndwu-checkbox label="Invalid" [invalid]="true" />',
      ]),
      group([
        '<ndwu-checkbox label="Disabled" [disabled]="true" />',
        '<ndwu-checkbox label="Disabled checked" [checked]="true" [disabled]="true" />',
      ]),
    ]),
  }),
};

export const Indeterminate: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  render: () => {
    const child1 = signal(false);
    const child2 = signal(true);
    const child3 = signal(false);
    const children = [child1, child2, child3];
    const checkedCount = computed(() => children.filter((child) => child()).length);

    return {
      props: {
        child1,
        child2,
        child3,
        allChecked: computed(() => checkedCount() === children.length),
        someChecked: computed(() => checkedCount() > 0 && checkedCount() < children.length),
        toggleAll: (checked: boolean) => children.forEach((child) => child.set(checked)),
      },
      template: lines([
        `<ndwu-checkbox
  label="Parent task"
  [checked]="allChecked()"
  [indeterminate]="someChecked()"
  (checkedChange)="toggleAll($event)"
/>`,
        group([
          '<ndwu-checkbox label="Child task 1" [checked]="child1()" (checkedChange)="child1.set($event)" />',
          '<ndwu-checkbox label="Child task 2" [checked]="child2()" (checkedChange)="child2.set($event)" />',
          '<ndwu-checkbox label="Child task 3" [checked]="child3()" (checkedChange)="child3.set($event)" />',
        ]),
      ]),
    };
  },
};

export const WithoutLabel: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withRowLayout],
  render: () => ({
    template: lines([
      '<ndwu-checkbox aria-label="Remember me" aria-describedby="checkbox-without-label-hint" />',
      '<span id="checkbox-without-label-hint">No visible label: the accessible name comes from aria-label</span>',
    ]),
  }),
};

export const NativeForm: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story:
          'Submit logs the form entries to Actions: `terms` is `required` and sends `accepted`; `newsletter` has no `value`, so it sends `on`.',
      },
    },
  },
  decorators: [...withNativeForm],
  argTypes: {submit: submitArgType},
  render: (args) => ({
    props: submitProps(args),
    template: nativeFormTemplate([
      '<ndwu-checkbox name="terms" value="accepted" required label="Accept terms and conditions" />',
      '<ndwu-checkbox name="newsletter" label="Newsletter subscription" />',
    ]),
  }),
};

export const KeyboardAndClick: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  args: {checkedChange: fn()},
  render: (args) => ({
    props: {checkedChange: args.checkedChange},
    template: lines([
      '<ndwu-checkbox label="Interactive" (checkedChange)="checkedChange($event)" />',
      '<ndwu-checkbox label="Disabled" [disabled]="true" />',
    ]),
  }),
  play: async ({args, canvasElement, step}) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox', {name: 'Interactive'});
    const disabledCheckbox = canvas.getByRole('checkbox', {name: 'Disabled'});

    await step('Click checks the checkbox', async () => {
      await expect(checkbox).not.toBeChecked();
      await userEvent.click(checkbox);
      await expect(checkbox).toBeChecked();
      await expect(args.checkedChange).toHaveBeenLastCalledWith(true);
    });

    await step('Space unchecks the focused checkbox', async () => {
      await expect(checkbox).toHaveFocus();
      await userEvent.keyboard(' ');
      await expect(checkbox).not.toBeChecked();
      await expect(args.checkedChange).toHaveBeenLastCalledWith(false);
    });

    await step('Click does not change the disabled checkbox', async () => {
      await expect(disabledCheckbox).toBeDisabled();
      await userEvent.click(disabledCheckbox, {pointerEventsCheck: 0});
      await expect(disabledCheckbox).not.toBeChecked();
      await expect(args.checkedChange).toHaveBeenCalledTimes(2);
    });
  },
};

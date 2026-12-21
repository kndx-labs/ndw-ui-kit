import {NDWU_SIZE} from '@ndw-ui-kit/core';
import {NdwuFileUploadFieldComponent} from '@ndw-ui-kit/core/form-field';
import {type NdwuFileInputValue} from '@ndw-ui-kit/core/widgets';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {
  FORM_CONTROL_ARGS,
  type FormControlArgs,
  formControlArgTypes,
  getStoryFormControl,
  setStoryFormControlState,
  withFormControl,
} from '@sb/helpers/story-form-control';
import {withStackLayout, withValueOutput} from '@sb/helpers/story-layout';

type FileUploadFieldStoryArgs = NdwuFileUploadFieldComponent & SizeArg & FormControlArgs;

type Story = StoryObj<FileUploadFieldStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL];

const START_VALUE: NdwuFileInputValue[] = [
  {id: 'report', name: 'Quarterly_report.pdf', size: 307200, progress: 100, status: 'success'},
];

const meta: Meta<FileUploadFieldStoryArgs> = {
  title: 'Form Field/File Upload Field',
  component: NdwuFileUploadFieldComponent,
  tags: ['autodocs'],
  decorators: [withFormControl, ...withValueOutput('control.value'), withStackLayout],
  parameters: {
    sizes: SIZES,
    a11y: {
      config: {
        rules: [
          // a11y-debt: nested-interactive off: the dropzone is a role="button" with a button inside
          {id: 'nested-interactive', enabled: false},
          // a11y-debt: aria-progressbar-name off: the file item and header progress bars have no label
          {id: 'aria-progressbar-name', enabled: false},
        ],
      },
    },
    docs: {
      description: {
        component: [
          '`ndwu-file-upload` as a form control: bind it with `formControl` or `formControlName`;',
          'the control holds the `NdwuFileInputValue[]` list, and `setValue` / `reset` replace the shown list.',
          'Inputs, outputs and the upload flow are those of',
          '[Widgets/File Upload/File Upload](?path=/docs/widgets-file-upload-file-upload--docs);',
          'report progress with the field\'s `updateFileProgress`, which also updates the control.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    multiple: {
      control: 'boolean',
      description: '`true`: a list with a summary header; `false`: one file, the dropzone hides while it is shown',
      table: {defaultValue: {summary: 'true'}},
    },
    accept: {
      control: 'text',
      description: 'The `accept` attribute of the file input; empty accepts any file',
      table: {defaultValue: {summary: '\'\''}},
    },
    maxSizeMB: {
      control: 'number',
      description: 'Size limit per file in MB; a larger file is added as `error`. `0` turns the check off',
      table: {defaultValue: {summary: '5'}},
    },
    translationTexts: {
      control: false,
      description: 'Texts or translation keys over the English defaults, see the widget\'s `CustomTexts`',
    },
    size: {
      ...sizeArgType(SIZES),
      description: [
        'Field size. `inherit` takes it from the Size toolbar or the nearest size provider;',
        'without either the inner widget is L under 510 px of its own width, else XL',
        '(see [File Upload `ContainerWidth`](?path=/docs/widgets-file-upload-file-upload--docs))',
      ].join(' '),
    },
    disabled: formControlArgTypes.disabled,
    effectiveSize: {table: {disable: true}},
    filesChange: outputArgType('filesChange', 'Emits the list after a user change; the control gets the same value'),
    uploadRequested: outputArgType('uploadRequested', 'Emits the files to upload'),
    cancelRequested: outputArgType('cancelRequested', [
      'Emits the in-flight files the user canceled or removed,',
      'or that a new single-mode pick replaced',
    ].join(' ')),
  },
  args: {
    multiple: true,
    accept: '',
    maxSizeMB: 5,
    size: undefined,
    disabled: false,
  },
  render: (args, {id}) => {
    const control = getStoryFormControl<NdwuFileInputValue[]>(id, {value: START_VALUE});

    setStoryFormControlState(control, {disabled: args.disabled});

    return {
      props: {...args, control},
      template: `<ndwu-file-upload-field [formControl]="control" ${argsToTemplate(args, {exclude: FORM_CONTROL_ARGS})} />`,
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'The control is `new FormControl([file])` with one uploaded file; the JSON below is `control.value`.',
          'A picked file joins the value as `queued`; its `file` (a `File`) prints as `{}`.',
          '`disabled` calls `control.disable()`.',
        ].join(' '),
      },
    },
  },
};

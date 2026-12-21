import {NDWU_SIZE} from '@ndw-ui-kit/core';
import {type NdwuFileInputValue, NdwuFileItemComponent} from '@ndw-ui-kit/core/widgets';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withStackLayout} from '@sb/helpers/story-layout';
import {literal} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';

type FileItemStoryArgs = NdwuFileItemComponent & SizeArg;

type Story = StoryObj<FileItemStoryArgs>;

interface A11yRule {
  id: string;
  enabled: boolean;
}

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL];
const SIZES_LARGEST_FIRST = [NDWU_SIZE.XL, NDWU_SIZE.L];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

// a11y-debt: aria-progressbar-name off: the file item and header progress bars have no label
const PROGRESSBAR_NAME_OFF: A11yRule = {id: 'aria-progressbar-name', enabled: false};
// a11y-debt: color-contrast off: warning text is 3.58:1 and canceled text 4.11:1
const STATUS_CONTRAST_OFF: A11yRule = {id: 'color-contrast', enabled: false};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'file item',
    keys: [
      'file-upload-surface-color',
      'file-upload-surface-disabled-color',
      'file-upload-surface-brand-hover-color',
      'file-upload-surface-success-hover-color',
      'file-upload-surface-error-hover-color',
      'file-upload-surface-warning-hover-color',
      'file-upload-text-color',
      'file-upload-text-muted-color',
      'file-upload-text-canceled-color',
      'file-upload-icon-color',
      'file-upload-icon-canceled-color',
      'file-upload-progress-success-color',
      'file-upload-progress-error-color',
      'file-upload-progress-warning-color',
      'file-upload-error-text-color',
    ],
  },
];

const UPLOADING: NdwuFileInputValue = {
  id: 'uploading',
  name: 'Document_in_progress.pdf',
  size: 2621440,
  progress: 45,
  status: 'uploading',
};

const STATE_FILES: readonly NdwuFileInputValue[] = [
  {id: 'queued', name: 'Queued_for_later.docx', size: 1258291, progress: 0, status: 'queued'},
  UPLOADING,
  {id: 'success', name: 'Successful_upload_final.png', size: 524288, progress: 100, status: 'success'},
  {id: 'warning', name: 'Warning_state_example.bin', size: 1572864, progress: 100, status: 'warning'},
  {
    id: 'too-large',
    name: 'Validation_error_too_large.zip',
    size: 15728640,
    progress: 0,
    status: 'error',
    error: 'File exceeds size limit',
  },
  {
    id: 'server-error',
    name: 'Server_error_connection_lost.cfg',
    size: 4096,
    progress: 30,
    status: 'error',
    error: 'Upload failed. Check your connection and try again.',
    isRetryable: true,
  },
  {id: 'canceled', name: 'Canceled_by_user.txt', size: 12288, progress: 0, status: 'canceled'},
];

const LONG_NAME_FILE: NdwuFileInputValue = {
  ...UPLOADING,
  id: 'long-name',
  name: 'Quarterly_financial_report_final_version_v3.pdf',
};

const TEXTS_NOTE = 'An object, so it is not in "Show code"; the widget passes it from `translationTexts`, see '
  + '[File Upload `CustomTexts`](?path=/docs/widgets-file-upload-file-upload--docs).';

const fileItemSourceTransform: typeof argsSourceTransform = (code, context) => {
  return argsSourceTransform(code, context).replace(
    '<ndwu-file-item',
    `<ndwu-file-item [file]="${literal(context.args['file'])}"`,
  );
};

const meta: Meta<FileItemStoryArgs> = {
  title: 'Widgets/File Upload/File Item',
  component: NdwuFileItemComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: {config: {rules: [PROGRESSBAR_NAME_OFF]}},
    docs: {
      description: {
        component: [
          'One row of the `ndwu-file-upload` list: status icon, name, size or error text, progress bar',
          'and the actions of its status. The widget renders it; use it alone to build your own list.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    file: {
      control: 'object',
      description: [
        'The file: `id`, `name`, `size` in bytes, `progress` 0–100, `status`',
        '(`queued`, `uploading`, `success`, `warning`, `error`, `canceled`), optional `error` text',
        'and `isRetryable` (shows Retry on an error)',
      ].join(' '),
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the actions and dims the row',
      table: {defaultValue: {summary: 'false'}},
    },
    statusTexts: {
      control: false,
      description: [
        'Status texts or translation keys over the English defaults; an empty text hides the status.',
        TEXTS_NOTE,
      ].join(' '),
    },
    actionTexts: {
      control: false,
      description: [
        'Accessible names of the Remove, Cancel and Retry buttons, texts or translation keys.',
        TEXTS_NOTE,
      ].join(' '),
    },
    size: {
      ...sizeArgType(SIZES),
      description: [
        'Row size. `inherit` takes it from the Size toolbar or the nearest size provider;',
        'without either the row is L under 360 px of its own width, else XL',
      ].join(' '),
    },
    effectiveSize: {table: {disable: true}},
    removed: outputArgType('removed', 'Emits the file id on Remove (queued, uploaded, warning, failed or canceled file)'),
    retryRequested: outputArgType('retryRequested', 'Emits the file id on Retry (failed file with `isRetryable`)'),
    cancelRequested: outputArgType('cancelRequested', 'Emits the file id on Cancel (uploading file)'),
  },
  args: {
    file: UPLOADING,
    disabled: false,
    size: undefined,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-file-item ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      source: {
        transform: fileItemSourceTransform,
      },
    },
  },
};

export const States: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {config: {rules: [PROGRESSBAR_NAME_OFF, STATUS_CONTRAST_OFF]}},
    docs: {
      description: {
        story: [
          'Every status: queued, uploading, uploaded, warning, validation error, server error with Retry, canceled.',
          'Uploading, uploaded and failed rows show a progress bar; failed and warning rows show the `error` text',
          'instead of the size.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(STATE_FILES.map((file) => `<ndwu-file-item [file]="${literal(file)}" />`)),
  }),
};

export const Sizes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'XL and L: L has a smaller icon, text and paddings; names longer than 40 characters (L: 30) are shortened.',
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(
      SIZES_LARGEST_FIRST.map((size) => `<ndwu-file-item size="${size}" [file]="${literal(LONG_NAME_FILE)}" />`),
    ),
  }),
};

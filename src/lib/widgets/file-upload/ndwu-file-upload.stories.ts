import {NDWU_SIZE} from '@ndw-ui-kit/core';
import {type NdwuFileInputValue, NdwuFileUploadComponent, type NdwuTranslationTexts} from '@ndw-ui-kit/core/widgets';
import {Meta, Parameters, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {SbFileUploadProgressComponent} from '@sb/demos/file-upload-progress.component';
import fileUploadProgressTemplate from '@sb/demos/file-upload-progress.component.html?raw';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {adaptiveSizeArgType, outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {AdaptiveSizeArg, SizeArg} from '@sb/helpers/story-args';
import {withResizableLayout, withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral, indent, literal} from '@sb/helpers/story-literal';
import {lines, prepareRawTemplate} from '@sb/helpers/story-template';
import {adaptiveSizeBinding, viewportSizeFlags} from '@sb/helpers/story-viewport';

type FileUploadStoryArgs = NdwuFileUploadComponent & SizeArg & AdaptiveSizeArg;

type Story = StoryObj<FileUploadStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL];
const SIZES_LARGEST_FIRST = [NDWU_SIZE.XL, NDWU_SIZE.L];
const SIZE_FLAGS = viewportSizeFlags(NDWU_SIZE.XL, NDWU_SIZE.L);
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'file upload',
    keys: [
      'file-upload-border-color',
      'file-upload-border-hover-color',
      'file-upload-border-focus-color',
      'file-upload-border-disabled-color',
      'file-upload-divider-color',
      'file-upload-surface-color',
      'file-upload-surface-disabled-color',
      'file-upload-surface-success-hover-color',
      'file-upload-surface-error-hover-color',
      'file-upload-surface-warning-hover-color',
      'file-upload-surface-brand-hover-color',
      'file-upload-text-color',
      'file-upload-text-muted-color',
      'file-upload-text-canceled-color',
      'file-upload-icon-color',
      'file-upload-icon-disabled-color',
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
const SUCCESS: NdwuFileInputValue = {
  id: 'success',
  name: 'Successful_upload_final.png',
  size: 524288,
  progress: 100,
  status: 'success',
};
const TOO_LARGE: NdwuFileInputValue = {
  id: 'too-large',
  name: 'Validation_error_too_large.zip',
  size: 15728640,
  progress: 0,
  status: 'error',
  error: 'File exceeds size limit',
};
const SERVER_ERROR: NdwuFileInputValue = {
  id: 'server-error',
  name: 'Server_error_connection_lost.cfg',
  size: 4096,
  progress: 30,
  status: 'error',
  error: 'Upload failed. Check your connection and try again.',
  isRetryable: true,
};
const WARNING: NdwuFileInputValue = {
  id: 'warning',
  name: 'Warning_state_example.bin',
  size: 1572864,
  progress: 100,
  status: 'warning',
};
const CANCELED: NdwuFileInputValue = {
  id: 'canceled',
  name: 'Canceled_by_user.txt',
  size: 12288,
  progress: 0,
  status: 'canceled',
};
const QUEUED: NdwuFileInputValue = {
  id: 'queued',
  name: 'Queued_for_later.docx',
  size: 1258291,
  progress: 0,
  status: 'queued',
};

const MIXED_FILES: readonly NdwuFileInputValue[] = [
  UPLOADING,
  SUCCESS,
  TOO_LARGE,
  SERVER_ERROR,
  WARNING,
  CANCELED,
  QUEUED,
];

const CUSTOM_TEXTS: NdwuTranslationTexts = {
  dropzone: {
    title: '',
    hint: 'Attach a document',
    browse: 'Select document',
  },
  status: {
    queued: '',
  },
};

const UPLOAD_HANDLERS_NOTE = [
  'The handlers live in',
  '[file-upload-progress.component.ts](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/file-upload-progress.component.ts),',
  'the template in',
  '[file-upload-progress.component.html](https://github.com/kndx-labs/ndw-ui-kit/blob/master/.storybook/demos/file-upload-progress.component.html).',
].join(' ');

const fixedStoryParameters = (story: string): Parameters => {
  return {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {story},
    },
  };
};

const fileUploadTemplate = (attributes: readonly string[]): string => {
  return lines(['<ndwu-file-upload', ...attributes.map((attribute) => indent(attribute)), '/>']);
};

const meta: Meta<FileUploadStoryArgs> = {
  title: 'Widgets/File Upload/File Upload',
  component: NdwuFileUploadComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'File picker with a drag-and-drop zone and a list of files with their upload state.',
          'The widget does not upload: it emits `uploadRequested` and `cancelRequested`,',
          'and the app reports progress back with `updateFileProgress(fileId, {progress, status})`.',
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
      description: [
        '`true`: the dropzone stays and the files gather in a list with a summary header;',
        '`false`: one file, and the dropzone hides while a file is in the list',
      ].join(' '),
      table: {defaultValue: {summary: 'true'}},
    },
    accept: {
      control: 'text',
      description: 'The `accept` attribute of the file input, e.g. `.pdf,image/*`; empty accepts any file',
      table: {defaultValue: {summary: '\'\''}},
    },
    maxSizeMB: {
      control: 'number',
      description: [
        'Size limit per file in MB; a larger file is added with status `error` and the `validation.tooLarge` text',
        'and gets no `uploadRequested`. `0` turns the check off',
      ].join(' '),
      table: {defaultValue: {summary: '5'}},
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the dropzone, every file action and the header buttons',
      table: {defaultValue: {summary: 'false'}},
    },
    initialFiles: {
      control: false,
      description: 'Files shown on start; read once in `ngOnInit`. See `MixedStates`',
    },
    translationTexts: {
      control: false,
      description: [
        'Texts or translation keys, deep-merged over the English defaults and passed through `localize`;',
        'an empty `dropzone.title` or `status.*` hides its element.',
        'An object, so it is not in "Show code" of `Default`: see `CustomTexts`',
      ].join(' '),
    },
    size: {
      ...sizeArgType(SIZES),
      description: [
        'Widget size. `inherit` takes it from the Size toolbar or the nearest size provider;',
        'without either the widget is L under 510 px of its own width, else XL (see `ContainerWidth`)',
      ].join(' '),
    },
    adaptiveSize: adaptiveSizeArgType([
      'Size flags: a map of size to `Signal<boolean>`; the largest true flag wins and beats `size`.',
      'Story values: `unbound` binds nothing; `viewport` binds XL on wide screens and L under `Breakpoints.Handset`',
    ].join(' ')),
    filesChange: outputArgType('filesChange', 'Emits the whole list after a user adds, removes, cancels or retries a file'),
    uploadRequested: outputArgType(
      'uploadRequested',
      'Emits the files to upload: new `queued` files and files queued again by retry',
    ),
    cancelRequested: outputArgType(
      'cancelRequested',
      'Emits the in-flight files the user canceled or removed, or that a new single-mode pick replaced',
    ),
    focused: outputArgType('focused', 'Emits when focus enters the widget'),
    blurred: outputArgType('blurred', 'Emits when focus leaves the widget'),
  },
  args: {
    multiple: true,
    accept: '',
    maxSizeMB: 5,
    disabled: false,
    size: undefined,
    adaptiveSize: 'unbound',
  },
  render: (args) => {
    const attributes = [argsToTemplate(args, {exclude: ['adaptiveSize']}), adaptiveSizeBinding(args.adaptiveSize)];

    return {
      props: {...args, sizeFlags: SIZE_FLAGS},
      template: `<ndwu-file-upload ${attributes.filter(Boolean).join(' ')} />`,
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Pick or drop files: each new file is added as `queued` and logged in `uploadRequested` (Actions panel).',
          'Nothing uploads them here, so they stay `queued`; `UploadProgress` shows the app side.',
          'A file over `maxSizeMB` is added as `error` and is not requested.',
        ].join(' '),
      },
    },
  },
};

export const UploadProgress: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      source: {
        code: prepareRawTemplate(fileUploadProgressTemplate),
        language: 'html',
      },
      description: {
        story: [
          'Pick files: the demo answers `uploadRequested` with a simulated upload that calls',
          '`updateFileProgress(file.id, {status: \'uploading\', progress})` every 300 ms',
          'and `{status: \'success\', progress: 100}` at the end; `cancelRequested` stops it.',
          UPLOAD_HANDLERS_NOTE,
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [SbFileUploadProgressComponent]})],
  render: () => ({
    template: '<sb-file-upload-progress />',
  }),
};

export const MixedStates: Story = {
  parameters: fixedStoryParameters(
    [
      'One list with every file state: uploading, uploaded, validation error, server error with retry,',
      'warning, canceled and queued. The header sums them up.',
    ].join(' '),
  ),
  render: () => ({
    template: fileUploadTemplate([`[initialFiles]="${arrayLiteral(MIXED_FILES)}"`]),
  }),
};

export const Single: Story = {
  parameters: fixedStoryParameters(
    'With `multiple` off the dropzone hides while a file is in the list; removing the file brings it back.',
  ),
  render: () => ({
    template: fileUploadTemplate(['[multiple]="false"', `[initialFiles]="${arrayLiteral([SUCCESS])}"`]),
  }),
};

export const Disabled: Story = {
  parameters: {
    ...fixedStoryParameters('The dropzone and every file action are disabled.'),
    a11y: {
      config: {
        rules: [
          // color-contrast off by design: disabled content (WCAG 1.4.3 exempts inactive UI)
          {id: 'color-contrast', enabled: false},
          // a11y-debt: aria-progressbar-name skips file item and file upload header progress bars: they have no label
          {
            id: 'aria-progressbar-name',
            selector: [
              '[role="progressbar"]',
              ':not(.ndwu-file-item__progress [role="progressbar"])',
              ':not(.ndwu-file-upload-header__progress [role="progressbar"])',
            ].join(''),
          },
        ],
      },
    },
  },
  render: () => ({
    template: fileUploadTemplate([
      '[disabled]="true"',
      `[initialFiles]="${arrayLiteral([UPLOADING, SUCCESS, SERVER_ERROR, QUEUED])}"`,
    ]),
  }),
};

export const CustomTexts: Story = {
  parameters: fixedStoryParameters(
    [
      '`translationTexts` is merged over the defaults: here the dropzone title and the Queued status',
      'are hidden with empty strings, and the hint and button text are replaced.',
      'In an app the values are usually translation keys.',
    ].join(' '),
  ),
  render: () => ({
    template: fileUploadTemplate([
      `[translationTexts]="${literal(CUSTOM_TEXTS)}"`,
      `[initialFiles]="${arrayLiteral([QUEUED])}"`,
    ]),
  }),
};

export const Sizes: Story = {
  parameters: fixedStoryParameters(
    [
      'XL and L: at L the dropzone gets a smaller pictogram, paddings and button,',
      'and the list rows and the header get smaller paddings and text.',
    ].join(' '),
  ),
  decorators: [withStackLayout],
  render: () => ({
    template: lines(
      SIZES_LARGEST_FIRST.map((size) => {
        return fileUploadTemplate([`size="${size}"`, `[initialFiles]="${arrayLiteral([UPLOADING])}"`]);
      }),
    ),
  }),
};

export const ContainerWidth: Story = {
  parameters: fixedStoryParameters(
    [
      'Without `size`, `adaptiveSize` and a size provider the widget measures its own width:',
      'L under 510 px, else XL; its file items follow the widget.',
      'A standalone `ndwu-file-item` switches at 360 px of its own width.',
      'Drag the corner of the dashed box to resize it.',
    ].join(' '),
  ),
  decorators: [withResizableLayout],
  render: () => ({
    template: fileUploadTemplate([`[initialFiles]="${arrayLiteral([UPLOADING])}"`]),
  }),
};

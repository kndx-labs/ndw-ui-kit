import {NDWU_SIZE} from '@ndw-ui-kit/core';
import {type NdwuFileInputValue, NdwuFileUploadHeaderComponent} from '@ndw-ui-kit/core/widgets';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withStackLayout} from '@sb/helpers/story-layout';
import {literal} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';

type HeaderStoryArgs = NdwuFileUploadHeaderComponent & SizeArg;

type Story = StoryObj<HeaderStoryArgs>;

interface A11yRule {
  id: string;
  enabled: boolean;
}

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

// a11y-debt: aria-progressbar-name off: the file item and header progress bars have no label
const PROGRESSBAR_NAME_OFF: A11yRule = {id: 'aria-progressbar-name', enabled: false};

const TEXTS_NOTE = 'An object, so it is not in "Show code"; the widget passes it from `translationTexts`, see '
  + '[File Upload `CustomTexts`](?path=/docs/widgets-file-upload-file-upload--docs).';

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'header',
    keys: ['file-upload-surface-color', 'file-upload-text-color', 'file-upload-text-muted-color'],
  },
];

const file = (
  id: string,
  status: NdwuFileInputValue['status'],
  progress: number,
  extra: Partial<NdwuFileInputValue> = {},
): NdwuFileInputValue => {
  return {id, name: `${id}.pdf`, size: 1048576, progress, status, ...extra};
};

const IN_PROGRESS = [file('report', 'uploading', 60), file('invoice', 'success', 100), file('notes', 'queued', 0)];

const HEADER_STATES: readonly NdwuFileInputValue[][] = [
  IN_PROGRESS,
  [file('report', 'success', 100), file('invoice', 'success', 100)],
  [file('report', 'success', 100), file('invoice', 'warning', 100)],
  [file('report', 'success', 100), file('invoice', 'error', 30, {error: 'Upload failed', isRetryable: true})],
  [file('report', 'success', 100), file('invoice', 'error', 0, {error: 'File exceeds size limit'})],
  [file('report', 'canceled', 0), file('invoice', 'canceled', 0)],
];

const headerSourceTransform: typeof argsSourceTransform = (code, context) => {
  return argsSourceTransform(code.replace('[files]="files"', `[files]="${literal(context.args['files'])}"`), context);
};

const meta: Meta<HeaderStoryArgs> = {
  title: 'Widgets/File Upload/Header',
  component: NdwuFileUploadHeaderComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: {config: {rules: [PROGRESSBAR_NAME_OFF]}},
    docs: {
      description: {
        component: [
          'Summary above the `ndwu-file-upload` list in multiple mode: title and subtitle from the file states,',
          'overall progress weighted by file size, Cancel all or Retry, and a collapse toggle.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    files: {
      control: 'object',
      description: [
        'The list the header sums up; the title follows the first match:',
        'any error, all done, all canceled, else in progress',
      ].join(' '),
    },
    disabled: {
      control: 'boolean',
      description: 'Disables Cancel all, Retry and the collapse toggle',
      table: {defaultValue: {summary: 'false'}},
    },
    isCollapsed: {
      control: 'boolean',
      description: 'Two-way (`[(isCollapsed)]`): the toggle flips it; the widget hides its list while it is `true`',
      table: {defaultValue: {summary: 'false'}},
    },
    headerTitleTexts: {
      control: false,
      description: [
        'Title texts or translation keys (`title.failed`, `completed`, `canceled`, `inProgress`).',
        TEXTS_NOTE,
      ].join(' '),
    },
    headerSubtitleTexts: {
      control: false,
      description: [
        'Subtitle texts or keys with `{{completed}}`, `{{total}}` and `{{progress}}` parameters.',
        TEXTS_NOTE,
      ].join(' '),
    },
    headerActionTexts: {
      control: false,
      description: ['Cancel all and Retry button texts or keys.', TEXTS_NOTE].join(' '),
    },
    headerToggleTexts: {
      control: false,
      description: ['Accessible names of the toggle (`expand`, `collapse`).', TEXTS_NOTE].join(' '),
    },
    size: sizeArgType(SIZES),
    cancelAllRequested: outputArgType('cancelAllRequested', 'Emits on Cancel all, shown while a file is uploading'),
    retryAllRequested: outputArgType('retryAllRequested', 'Emits on Retry, shown while a failed file has `isRetryable`'),
    isCollapsedChange: outputArgType('isCollapsedChange', 'Emits the new `isCollapsed` when the toggle is clicked'),
  },
  args: {
    files: IN_PROGRESS,
    disabled: false,
    isCollapsed: false,
    size: undefined,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-file-upload-header ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('isCollapsedChange', (isCollapsed) => ({isCollapsed}))],
  parameters: {
    docs: {
      source: {
        transform: headerSourceTransform,
      },
    },
  },
};

export const States: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'In progress (with Cancel all), done, done with a warning, failed with a retryable file (Retry),',
          'failed without retry, canceled.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines(HEADER_STATES.map((files) => `<ndwu-file-upload-header [files]="${literal(files)}" />`)),
  }),
};

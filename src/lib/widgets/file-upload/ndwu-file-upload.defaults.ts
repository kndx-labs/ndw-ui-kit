import type {NdwuDeepRequired} from '@ndw-ui-kit/core/utils';
import type {NdwuTranslationTexts} from './ndwu-file-upload.types';

export const NDWU_FILE_UPLOAD_DEFAULT_TEXTS: NdwuDeepRequired<NdwuTranslationTexts> = {
  status: {
    uploading: 'Uploading...',
    success: 'Uploaded',
    warning: 'Warning',
    error: 'Upload failed. Check your connection and try again.',
    canceled: 'Canceled',
    queued: 'Queued',
  },
  header: {
    title: {
      failed: 'Some items failed',
      completed: 'Done',
      canceled: 'Canceled',
      inProgress: 'In progress',
    },
    subtitle: {
      completed: '{{completed}} of {{total}} files completed',
      canceled: '{{total}} files canceled',
      inProgress: '{{progress}}% uploaded',
    },
    expand: 'Expand upload list',
    collapse: 'Collapse upload list',
    cancelAll: 'Cancel all',
    retry: 'Retry',
  },
  action: {
    remove: 'Remove',
    cancel: 'Cancel',
    retry: 'Retry',
  },
  dropzone: {
    title: 'Upload file',
    hint: 'Drag and drop a file here or',
    browse: 'Browse file',
  },
  validation: {
    tooLarge: 'File exceeds size limit',
  },
};

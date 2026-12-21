import {
  NDWU_DIALOG_CONFIG_DEFAULTS,
  NDWU_SIZE,
  NdwuAlertModalConfig,
  NdwuButtonComponent,
  NdwuConfirmModalConfig,
  NdwuDialogConfig,
  NdwuDialogContainerComponent,
  NdwuDrawerContainerComponent,
  NdwuModalActionsDirective,
  NdwuModalBodyDirective,
  NdwuModalButton,
  NdwuModalContentComponent,
  NdwuModalFooterDirective,
  NdwuModalHeaderDirective,
  NdwuModalRef,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {expect, screen, waitFor} from 'storybook/test';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {SB_CLOSE_CONFIRM_CONFIG, SbModalConfirmCloseComponent} from '@sb/demos/modal-confirm-close.component';
import {SbModalCustomSlotsComponent} from '@sb/demos/modal-custom-slots.component';
import {SB_CLOSE_DELAY_MS, SbModalDelayedCloseComponent} from '@sb/demos/modal-delayed-close.component';
import {SbModalFormComponent} from '@sb/demos/modal-form.component';
import {SbModalGrowingComponent} from '@sb/demos/modal-growing.component';
import {SbModalInitialFocusComponent} from '@sb/demos/modal-initial-focus.component';
import {SbModalInjectorComponent, SbModalScopedService} from '@sb/demos/modal-injector.component';
import {SbModalLongTextComponent} from '@sb/demos/modal-long-text.component';
import {SbModalNestedComponent, SbModalNestedData} from '@sb/demos/modal-nested.component';
import {SbModalOpenFn} from '@sb/helpers/modal-opener.component';
import {
  AfterClosedArg,
  afterClosedArgType,
  modalOpener,
  modalSource,
  modalSources,
  modalStoryParameters,
  objectSource,
  withModalOpener,
} from '@sb/helpers/story-modal';
import {withRowLayout} from '@sb/helpers/story-layout';
import {lines} from '@sb/helpers/story-template';

type DialogStoryArgs = NdwuDialogConfig & AfterClosedArg;

type Story = StoryObj<DialogStoryArgs>;

const FIELD_SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const CLOSE_BUTTON: NdwuModalButton = {label: 'Close', variant: 'primary'};
const OK_BUTTON: NdwuModalButton = {label: 'OK', variant: 'primary'};
const AUTO_FOCUS_OPTIONS = [true, false, 'dialog', 'first-tabbable', 'first-heading'];
const DELAY_MS = 2000;

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'dialog',
    keys: ['dialog-bg', 'dialog-title-color', 'dialog-description-color'],
  },
  {
    title: 'shape',
    kind: 'text',
    keys: ['dialog-border-radius', 'dialog-padding-desktop', 'dialog-padding-mobile'],
  },
  {
    title: 'spacing',
    kind: 'text',
    keys: ['modal-header-margin-bottom', 'modal-footer-gap', 'modal-footer-margin-top'],
  },
];

const openDialogWith = (content: NdwuModalContentComponent, config: NdwuDialogConfig): SbModalOpenFn => {
  return ({modal, injector}) => modal.openDialog(content, {...config, injector});
};

const dialogConfig = (args: DialogStoryArgs): NdwuDialogConfig => {
  return Object.fromEntries(
    Object.entries(args).filter(([key, value]) => key !== 'afterClosed' && value !== '' && value !== undefined),
  );
};

const changedConfig = (args: DialogStoryArgs): NdwuDialogConfig => {
  const defaults: Record<string, unknown> = {...NDWU_DIALOG_CONFIG_DEFAULTS};

  return Object.fromEntries(
    Object.entries(dialogConfig(args)).filter(([key, value]) => defaults[key] !== value),
  );
};

const meta: Meta<DialogStoryArgs> = {
  title: 'Core/Modal/Dialog',
  component: NdwuDialogContainerComponent,
  tags: ['autodocs'],
  decorators: [withModalOpener],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        // @dprint-ignore
        component: 'Modal dialog opened from code with `NdwuModalService`: `alert()`, `confirm()`, `openDialog()` with a component or `openTemplate()` with a template. The config sets the title, description, footer buttons, size and focus; `afterClosed$` emits the result. Content can replace the header and footer with `*ndwuModalHeader` / `*ndwuModalFooter`.',
      },
    },
  },
  argTypes: {
    title: {control: 'text', description: 'Title in the default header; also the accessible name'},
    description: {control: 'text', description: 'Text under the title; linked with `aria-describedby`'},
    buttons: {
      control: 'object',
      // @dprint-ignore
      description: 'Footer buttons: `label`, `variant`, `result` (closes with it) or `onClick(ref)` (does not close)',
    },
    width: {control: 'text', description: 'CSS width; empty = `auto`'},
    minWidth: {control: 'text', description: 'CSS min width; empty = `300px`'},
    maxWidth: {control: 'text', description: 'CSS max width; empty = `90vw`'},
    height: {control: 'text', description: 'CSS height; empty = grows with the content'},
    minHeight: {control: 'text', description: 'CSS min height'},
    maxHeight: {control: 'text', description: 'CSS max height; empty = `90vh`, then the body scrolls'},
    hasCloseButton: {control: 'boolean', description: 'Shows the close button in the header'},
    disableClose: {
      control: 'boolean',
      description: 'Escape and backdrop click do nothing; the close button is disabled',
    },
    trapFocus: {control: 'boolean', description: 'Keeps Tab inside the dialog'},
    restoreFocus: {control: 'boolean', description: 'Returns focus to the opener after closing'},
    isLoading: {
      control: 'boolean',
      description: 'Shows the spinner and sets `aria-busy`; change it with `setLoading()`',
    },
    autoFocus: {
      control: {type: 'select', labels: {true: 'true', false: 'false'}},
      options: AUTO_FOCUS_OPTIONS,
      // @dprint-ignore
      description: 'Initial focus: `first-heading` (title), `first-tabbable`, `dialog` (the dialog element), `true` (`cdkFocusInitial` element, else first tabbable), `false` (dialog element)',
    },
    closeButtonAriaLabel: {control: 'text', description: 'Accessible name of the close button'},
    ariaLabel: {
      control: 'text',
      description: 'Accessible name when there is no title (custom header or no header)',
    },
    ariaLabelledby: {control: false, description: 'Id of the element that names the dialog'},
    data: {control: false, description: 'Data for the content, injected with `NDWU_MODAL_DATA`'},
    id: {control: false, description: 'Modal id; generated when not set'},
    panelClass: {control: false, description: 'Class of the overlay pane'},
    backdropClass: {control: false, description: 'Class of the backdrop'},
    theme: {control: false, description: 'Theme of the dialog; defaults to the theme class on `body`'},
    stackingOnMobile: {
      control: false,
      description: 'How a dialog opened from another dialog animates on phones: `stack`, `replace` or `none`',
    },
    injector: {
      control: false,
      description: 'Parent injector of the content; pass a component injector to reach its providers and size',
    },
    afterClosed: afterClosedArgType,
  },
  args: {
    title: 'Dialog title',
    description: 'Text under the title.',
    buttons: [
      {label: 'Cancel', result: false},
      {label: 'OK', variant: 'primary', result: true},
    ],
    width: '',
    minWidth: '',
    maxWidth: '',
    height: '',
    minHeight: '',
    maxHeight: '',
    hasCloseButton: true,
    disableClose: false,
    trapFocus: true,
    restoreFocus: true,
    isLoading: false,
    autoFocus: 'first-heading',
    closeButtonAriaLabel: 'Close',
    ariaLabel: '',
  },
  render: (args) => {
    return {
      props: {
        afterClosed: args.afterClosed,
        open: openDialogWith(NdwuDialogContainerComponent, dialogConfig(args)),
      },
      template: modalOpener('Open dialog', 'open'),
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      source: {
        language: 'ts',
        transform: (_code: string, {args}: {args: DialogStoryArgs}) => {
          return modalSource('openDialog', changedConfig(args), 'NdwuDialogContainerComponent');
        },
      },
    },
  },
};

const ALERT_CONFIG: NdwuAlertModalConfig = {
  header: 'Operation successful',
  description: 'Your changes have been saved successfully.',
  buttonText: 'Got it',
};

const CONFIRM_CONFIG: NdwuConfirmModalConfig = {
  header: 'Delete item',
  description: 'Are you sure you want to delete this item? This action cannot be undone.',
  confirmText: 'Delete',
  cancelText: 'Cancel',
  confirmVariant: 'secondary-negative',
};

const openAlert: SbModalOpenFn = ({modal}) => modal.alert(ALERT_CONFIG);
const openConfirm: SbModalOpenFn = ({modal}) => modal.confirm(CONFIRM_CONFIG);

export const AlertAndConfirm: Story = {
  parameters: modalStoryParameters(
    modalSources(modalSource('alert', ALERT_CONFIG), modalSource('confirm', CONFIRM_CONFIG)),
    'System dialogs: `alert()` closes with `undefined`, `confirm()` with `true` or `false` (`undefined` after Escape). Their configs have no `injector`, so their buttons keep the default size.',
  ),
  decorators: [withRowLayout],
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openAlert, openConfirm},
      template: lines([modalOpener('Show alert', 'openAlert'), modalOpener('Delete item', 'openConfirm')]),
    };
  },
};

const FORM_TITLE = 'Contact form';

const FORM_CONFIG: NdwuDialogConfig = {
  title: FORM_TITLE,
  description: 'Enter your contact information below.',
  autoFocus: true,
};

const FORM_SOURCE = modalSource('openDialog', FORM_CONFIG, 'ContactFormComponent');

const openForm = openDialogWith(SbModalFormComponent, FORM_CONFIG);

export const WithForm: Story = {
  parameters: {
    ...modalStoryParameters(
      FORM_SOURCE,
      'The content component injects `NDWU_MODAL_REF`, puts its button into `*ndwuModalFooter` and closes with the form value. Content code: `.storybook/demos/modal-form.component.ts`.',
    ),
    sizes: FIELD_SIZES,
  },
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openForm},
      template: modalOpener('Open form dialog', 'openForm'),
    };
  },
};

const SLOTS_TEMPLATE = `<ng-template #slotsDialog let-modalRef="modalRef">
  <section *ndwuModalHeader>
    <h3>Template header</h3>
    <button ndwu-button variant="secondary" label="Dismiss" (click)="modalRef.close()"></button>
  </section>

  <div ndwuModalBody>
    <p>Opened with openTemplate(); the template uses *ndwuModalHeader, ndwuModalBody and *ndwuModalFooter.</p>
  </div>

  <div *ndwuModalFooter ndwuModalActions>
    <button ndwu-button variant="primary" label="Close template dialog" (click)="modalRef.close()"></button>
  </div>
</ng-template>`;

const SCROLLABLE_TEMPLATE = `<ng-template #scrollableDialog let-modalRef="modalRef">
  <div ndwuModalBody>
    <sb-modal-long-text />
  </div>

  <div *ndwuModalFooter ndwuModalActions>
    <button ndwu-button variant="secondary" label="Close" (click)="modalRef.close(false)"></button>
    <button ndwu-button variant="primary" label="Confirm" (click)="modalRef.close(true)"></button>
  </div>
</ng-template>`;

const SLOTS_CONFIG: NdwuDialogConfig = {
  ariaLabel: 'Template dialog',
  autoFocus: 'first-tabbable',
  hasCloseButton: false,
  width: '560px',
};

const SCROLLABLE_TEMPLATE_CONFIG: NdwuDialogConfig = {
  title: 'Template dialog with custom footer',
  description: 'Scrollable content rendered from an ng-template with footer actions defined in the same template.',
  autoFocus: 'first-tabbable',
  width: '80vw',
  maxWidth: '960px',
  height: '80vh',
};

// Builds the opener's open function: openTemplate() needs the template bound with [template] on sb-modal-opener and its ViewContainerRef
const openTemplateWith = (config: NdwuDialogConfig): SbModalOpenFn => {
  return ({modal, injector, viewContainerRef, template}) => {
    if (template === null) {
      throw new Error('sb-modal-opener: bind [template] to open a template dialog');
    }

    return modal.openTemplate(template, {type: 'dialog', viewContainerRef, config: {...config, injector}});
  };
};

const openSlots = openTemplateWith(SLOTS_CONFIG);
const openScrollableTemplate = openTemplateWith(SCROLLABLE_TEMPLATE_CONFIG);

// "Show code" of TemplateApi: a component source built from the same templates and configs the story renders.
// Backticks are escaped because the component `template` is itself a template literal;
// objectSource(config, 3) prints the config at the indent of `config:`.
const TEMPLATE_API_SOURCE = `@Component({
  imports: [
    NdwuButtonComponent,
    NdwuModalActionsDirective,
    NdwuModalBodyDirective,
    NdwuModalFooterDirective,
    NdwuModalHeaderDirective,
  ],
  template: \`
${SLOTS_TEMPLATE}

${SCROLLABLE_TEMPLATE}

<button ndwu-button label="Open template dialog" (click)="openSlots()"></button>
<button ndwu-button label="Open scrollable template dialog" (click)="openScrollable()"></button>
\`,
})
export class TemplateDialogExampleComponent {
  private readonly modalService = inject(NdwuModalService);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly slotsDialog = viewChild.required<TemplateRef<NdwuModalTemplateContext>>('slotsDialog');
  private readonly scrollableDialog = viewChild.required<TemplateRef<NdwuModalTemplateContext>>('scrollableDialog');

  protected openSlots(): void {
    this.modalService.openTemplate(this.slotsDialog(), {
      type: 'dialog',
      viewContainerRef: this.viewContainerRef,
      config: ${objectSource(SLOTS_CONFIG, 3)},
    });
  }

  protected openScrollable(): void {
    this.modalService.openTemplate(this.scrollableDialog(), {
      type: 'dialog',
      viewContainerRef: this.viewContainerRef,
      config: ${objectSource(SCROLLABLE_TEMPLATE_CONFIG, 3)},
    });
  }
}`;

export const TemplateApi: Story = {
  name: 'Template API',
  parameters: modalStoryParameters(
    TEMPLATE_API_SOURCE,
    '`openTemplate()` renders an `ng-template` in the dialog; the context gives `modalRef` and `data`. Slot directives work inside the template. The template needs `viewContainerRef`. `sb-modal-long-text` stands for your long content. Without a `title`, set `ariaLabel`.',
  ),
  decorators: [
    withRowLayout,
    moduleMetadata({
      imports: [
        NdwuButtonComponent,
        NdwuModalActionsDirective,
        NdwuModalBodyDirective,
        NdwuModalFooterDirective,
        NdwuModalHeaderDirective,
        SbModalLongTextComponent,
      ],
    }),
  ],
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openSlots, openScrollableTemplate},
      template: lines([
        SLOTS_TEMPLATE,
        SCROLLABLE_TEMPLATE,
        modalOpener('Open template dialog', 'openSlots', 'slotsDialog'),
        modalOpener('Open scrollable template dialog', 'openScrollableTemplate', 'scrollableDialog'),
      ]),
    };
  },
};

const CUSTOM_SLOTS_CONFIG: NdwuDialogConfig = {
  ariaLabel: 'Dialog with custom header and footer slots',
  autoFocus: 'first-heading',
  hasCloseButton: false,
  width: '560px',
};

const openCustomSlots = openDialogWith(SbModalCustomSlotsComponent, CUSTOM_SLOTS_CONFIG);

export const ComponentSlots: Story = {
  parameters: modalStoryParameters(
    modalSource('openDialog', CUSTOM_SLOTS_CONFIG, 'CustomSlotsComponent'),
    '`*ndwuModalHeader` and `*ndwuModalFooter` in the content render in the container header and footer, outside the scrolling body. Set `ariaLabel` (or `ariaLabelledby`) when the default title is replaced. Closes with `true` (Save) or `false`. Content code: `.storybook/demos/modal-custom-slots.component.ts` / `.html`.',
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openCustomSlots},
      template: modalOpener('Open dialog with custom slots', 'openCustomSlots'),
    };
  },
};

const USERS = [
  {id: 1, name: 'Alice Johnson', email: 'alice@example.com', role: 'Admin'},
  {id: 2, name: 'Bob Smith', email: 'bob@example.com', role: 'Editor'},
  {id: 3, name: 'Carol White', email: 'carol@example.com', role: 'Viewer'},
];

const RESULT_CONFIG: NdwuDialogConfig = {
  title: 'Select a user',
  description: 'Click on a user to select them.',
  width: '500px',
  buttons: USERS.map((user) => ({label: user.name, result: user})),
};

const openResult = openDialogWith(NdwuDialogContainerComponent, RESULT_CONFIG);

export const ReturningResult: Story = {
  parameters: modalStoryParameters(
    modalSource('openDialog', RESULT_CONFIG, 'NdwuDialogContainerComponent'),
    'A footer button with `result` closes the dialog with that value; `afterClosed$` emits it.',
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openResult},
      template: modalOpener('Select a user', 'openResult'),
    };
  },
};

const SCROLLABLE_CONFIG: NdwuDialogConfig = {
  title: 'Some long text',
  width: '80vw',
  buttons: [OK_BUTTON],
};

const openScrollable = openDialogWith(SbModalLongTextComponent, SCROLLABLE_CONFIG);

export const Scrollable: Story = {
  parameters: modalStoryParameters(
    modalSource('openDialog', SCROLLABLE_CONFIG, 'LongTextComponent'),
    'Content taller than `maxHeight` (`90vh` by default) scrolls inside the body; the header and footer stay.',
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openScrollable},
      template: modalOpener('Open long text', 'openScrollable'),
    };
  },
};

const GROWING_CONFIG: NdwuDialogConfig = {
  title: 'Auto height dialog',
  maxWidth: '520px',
  buttons: [CLOSE_BUTTON],
};

const openGrowing = openDialogWith(SbModalGrowingComponent, GROWING_CONFIG);

export const AutoHeight: Story = {
  parameters: modalStoryParameters(
    modalSource('openDialog', GROWING_CONFIG, 'GrowingContentComponent'),
    'Without `height` the dialog grows with its content up to `maxHeight`, then the body scrolls.',
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openGrowing},
      template: modalOpener('Open growing dialog', 'openGrowing'),
    };
  },
};

const SMALL_CONFIG: NdwuDialogConfig = {
  title: 'Small dialog',
  description: 'Content 250×160px.',
  width: '250px',
  minWidth: '250px',
  height: '160px',
  buttons: [CLOSE_BUTTON],
};

const NARROW_CONFIG: NdwuDialogConfig = {
  title: 'Narrow dialog',
  description: 'Width 300px, height 200px.',
  width: '300px',
  height: '200px',
  buttons: [CLOSE_BUTTON],
};

const WIDE_CONFIG: NdwuDialogConfig = {
  title: 'Wide dialog',
  description: 'This dialog takes up 80vw of the viewport width, capped at 1000px maximum.',
  width: '80vw',
  maxWidth: '1000px',
  buttons: [OK_BUTTON],
};

const openSmall = openDialogWith(NdwuDialogContainerComponent, SMALL_CONFIG);
const openNarrow = openDialogWith(NdwuDialogContainerComponent, NARROW_CONFIG);
const openWide = openDialogWith(SbModalLongTextComponent, WIDE_CONFIG);

export const Sizes: Story = {
  parameters: modalStoryParameters(
    modalSources(
      modalSource('openDialog', SMALL_CONFIG, 'NdwuDialogContainerComponent'),
      modalSource('openDialog', NARROW_CONFIG, 'NdwuDialogContainerComponent'),
      modalSource('openDialog', WIDE_CONFIG, 'LongTextComponent'),
    ),
    'Size fields take CSS lengths and set the content box: the dialog adds 24px padding left and right and 32px top and bottom, and `minWidth` defaults to 300px. On phones the dialog spans the full width at the bottom of the screen, as tall as its content; the size fields don\'t apply.',
  ),
  decorators: [withRowLayout],
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openSmall, openNarrow, openWide},
      template: lines([
        modalOpener('Small', 'openSmall'),
        modalOpener('Narrow', 'openNarrow'),
        modalOpener('Wide', 'openWide'),
      ]),
    };
  },
};

const AUTO_FOCUS_HEADING_CONFIG: NdwuDialogConfig = {
  title: 'Auto focus',
  description: 'The dialog header received focus automatically when this dialog opened.',
  autoFocus: 'first-heading',
  buttons: [CLOSE_BUTTON],
};

const NO_FOCUS_TRAP_CONFIG: NdwuDialogConfig = {
  title: 'No focus trap',
  description: 'Focus is not trapped. You can Tab outside this dialog.',
  trapFocus: false,
  buttons: [CLOSE_BUTTON],
};

const FIRST_TABBABLE_CONFIG: NdwuDialogConfig = {
  title: 'Auto focus first tabbable',
  description: 'Focus trap is active. The first tabbable element gets focus.',
  autoFocus: 'first-tabbable',
  buttons: [CLOSE_BUTTON],
};

const INITIAL_FOCUS_CONFIG: NdwuDialogConfig = {
  title: 'Custom focus',
  description: 'Focus trap is active. The "Close" button gets focus.',
  autoFocus: true,
};

const openAutoFocusHeading = openDialogWith(NdwuDialogContainerComponent, AUTO_FOCUS_HEADING_CONFIG);
const openNoFocusTrap = openDialogWith(NdwuDialogContainerComponent, NO_FOCUS_TRAP_CONFIG);
const openFirstTabbable = openDialogWith(NdwuDialogContainerComponent, FIRST_TABBABLE_CONFIG);
const openInitialFocus = openDialogWith(SbModalInitialFocusComponent, INITIAL_FOCUS_CONFIG);

export const FocusManagement: Story = {
  parameters: modalStoryParameters(
    modalSources(
      modalSource('openDialog', AUTO_FOCUS_HEADING_CONFIG, 'NdwuDialogContainerComponent'),
      modalSource('openDialog', NO_FOCUS_TRAP_CONFIG, 'NdwuDialogContainerComponent'),
      modalSource('openDialog', FIRST_TABBABLE_CONFIG, 'NdwuDialogContainerComponent'),
      modalSource('openDialog', INITIAL_FOCUS_CONFIG, 'InitialFocusComponent'),
    ),
    '`autoFocus` picks the first focus: the title (`first-heading`, default), the first tabbable element, or with `true` the element marked `cdkFocusInitial`. `trapFocus: false` lets Tab leave the dialog. `restoreFocus` returns focus to the opener. Content code of Custom focus: `.storybook/demos/modal-initial-focus.component.ts`.',
  ),
  decorators: [withRowLayout],
  render: (args) => {
    return {
      props: {
        afterClosed: args.afterClosed,
        openAutoFocusHeading,
        openNoFocusTrap,
        openFirstTabbable,
        openInitialFocus,
      },
      template: lines([
        modalOpener('Auto focus on header (default)', 'openAutoFocusHeading'),
        modalOpener('No focus trap', 'openNoFocusTrap'),
        modalOpener('Auto focus on first tabbable', 'openFirstTabbable'),
        modalOpener('Custom focus', 'openInitialFocus'),
      ]),
    };
  },
};

const LOADING_TITLE = 'Loading state';
const LOADING_DESCRIPTION = 'Click "Reload" to simulate an async operation with loading state.';

const reload = (ref: NdwuModalRef): void => {
  ref.setLoading(true);
  setTimeout(() => ref.setLoading(false), DELAY_MS);
};

const openLoading: SbModalOpenFn = ({modal, injector}) => {
  const ref = modal.openDialog(NdwuDialogContainerComponent, {
    title: LOADING_TITLE,
    description: LOADING_DESCRIPTION,
    isLoading: true,
    buttons: [
      {label: 'Close', result: null},
      {label: 'Reload', variant: 'primary', onClick: reload},
    ],
    injector,
  });

  const timerId = setTimeout(() => ref.setLoading(false), DELAY_MS);

  ref.afterClosed$.subscribe(() => clearTimeout(timerId));

  return ref;
};

const LOADING_SOURCE = `const ref = this.modalService.openDialog(NdwuDialogContainerComponent, {
  title: ${objectSource(LOADING_TITLE)},
  description: ${objectSource(LOADING_DESCRIPTION)},
  isLoading: true,
  buttons: [
    {label: 'Close', result: null},
    {
      label: 'Reload',
      variant: 'primary',
      onClick: (dialogRef) => {
        dialogRef.setLoading(true);
        setTimeout(() => dialogRef.setLoading(false), ${DELAY_MS});
      },
    },
  ],
});

const timerId = setTimeout(() => ref.setLoading(false), ${DELAY_MS});

ref.afterClosed$.subscribe(() => clearTimeout(timerId));`;

export const LoadingState: Story = {
  parameters: modalStoryParameters(
    LOADING_SOURCE,
    '`isLoading` and `setLoading()` show the spinner and set `aria-busy`. A button with `onClick` runs it and does not close the dialog.',
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openLoading},
      template: modalOpener('Simulate async', 'openLoading'),
    };
  },
};

const ASYNC_CONFIG: NdwuDialogConfig = {
  title: 'Loading dialog content',
  description: 'Title and description will update in 2 seconds.',
  buttons: [CLOSE_BUTTON],
};

const ASYNC_TITLE = 'Content loaded';
const ASYNC_DESCRIPTION = 'This title and description were set asynchronously after opening.';

const openAsync: SbModalOpenFn = ({modal, injector}) => {
  const ref = modal.openDialog(NdwuDialogContainerComponent, {...ASYNC_CONFIG, injector});
  const timerId = setTimeout(() => {
    ref.setTitle(ASYNC_TITLE);
    ref.setDescription(ASYNC_DESCRIPTION);
  }, DELAY_MS);

  ref.afterClosed$.subscribe(() => clearTimeout(timerId));

  return ref;
};

const ASYNC_SOURCE = `const ref = this.modalService.openDialog(NdwuDialogContainerComponent, ${
  objectSource(ASYNC_CONFIG)
});

const timerId = setTimeout(() => {
  ref.setTitle(${objectSource(ASYNC_TITLE)});
  ref.setDescription(${objectSource(ASYNC_DESCRIPTION)});
}, ${DELAY_MS});

ref.afterClosed$.subscribe(() => clearTimeout(timerId));`;

export const AsyncTitleAndDescription: Story = {
  parameters: modalStoryParameters(
    ASYNC_SOURCE,
    '`setTitle()` and `setDescription()` change the header of an open dialog, e.g. after data loads.',
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openAsync},
      template: modalOpener('Open async title/description dialog', 'openAsync'),
    };
  },
};

const CONFIRM_CLOSE_CONFIG: NdwuDialogConfig = {
  title: 'Confirm on close',
  description: 'Close, ×, Escape and a backdrop click ask first.',
};

const DELAYED_CLOSE_CONFIG: NdwuDialogConfig = {
  title: 'Delayed close',
  description: 'Turn on the delay, then close the dialog.',
};

const openConfirmClose = openDialogWith(SbModalConfirmCloseComponent, CONFIRM_CLOSE_CONFIG);
const openDelayedClose = openDialogWith(SbModalDelayedCloseComponent, DELAYED_CLOSE_CONFIG);

const CLOSE_HANDLER_SOURCE = `${
  modalSources(
    modalSource('openDialog', CONFIRM_CLOSE_CONFIG, 'ConfirmCloseComponent'),
    modalSource('openDialog', DELAYED_CLOSE_CONFIG, 'DelayedCloseComponent'),
  )
}

@Component({
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective],
  template: \`
<p>Closing this dialog asks for confirmation.</p>

<div *ndwuModalFooter ndwuModalActions>
  <button ndwu-button variant="primary" label="Close" (click)="modalRef.closeIfAllowed()"></button>
</div>
\`,
})
export class ConfirmCloseComponent {
  protected readonly modalRef = inject(NDWU_MODAL_REF);
  private readonly modalService = inject(NdwuModalService);

  constructor() {
    this.modalRef.setCloseHandler(() => {
      const confirmRef = this.modalService.confirm(${objectSource(SB_CLOSE_CONFIRM_CONFIG, 3)});

      return confirmRef.afterClosed$.pipe(
        map((result) => result === true),
        finalize(() => confirmRef.close()),
      );
    });
  }
}

@Component({
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective, NdwuProgressBarComponent],
  template: \`
<div role="status">
  @if (isClosing()) {
    <p>Closing…</p>
  }
</div>

@if (isClosing()) {
  <ndwu-progress-bar mode="indeterminate" label="Closing" />
}

<div *ndwuModalFooter ndwuModalActions>
  <button
    ndwu-button
    variant="secondary"
    [label]="isDelayed() ? 'Remove close delay' : 'Delay close'"
    (click)="toggleDelay()"
  ></button>
  <button ndwu-button variant="primary" label="Close" (click)="modalRef.closeIfAllowed()"></button>
</div>
\`,
})
export class DelayedCloseComponent {
  protected readonly modalRef = inject(NDWU_MODAL_REF);
  protected readonly isDelayed = signal(false);
  protected readonly isClosing = signal(false);

  constructor() {
    this.modalRef.setCloseHandler(() => {
      if (!this.isDelayed()) {
        return of(true);
      }

      this.isClosing.set(true);

      return timer(${SB_CLOSE_DELAY_MS}).pipe(map(() => true));
    });
  }

  protected toggleDelay(): void {
    if (this.isClosing()) {
      return;
    }

    this.isDelayed.update((isDelayed) => !isDelayed);
  }
}`;

export const ConfirmOnClose: Story = {
  parameters: modalStoryParameters(
    CLOSE_HANDLER_SOURCE,
    '`setCloseHandler()` runs before `closeIfAllowed()`, Escape, a backdrop click, × and config footer buttons without `onClick`; content buttons only when they call `closeIfAllowed()`. `true` closes. The handler may answer later: while it runs, more close requests are ignored. `close()` skips the handler and cancels a pending check. Content code: `.storybook/demos/modal-confirm-close.component.ts`, `.storybook/demos/modal-delayed-close.component.ts`.',
  ),
  decorators: [withRowLayout],
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openConfirmClose, openDelayedClose},
      template: lines([
        modalOpener('Confirm to close', 'openConfirmClose'),
        modalOpener('Delayed close', 'openDelayedClose'),
      ]),
    };
  },
};

const VIEWPORT_NOTE = 'Switch the Viewport toolbar to a mobile size on the story page, then open the dialog.';

const NESTED_CONFIG: NdwuDialogConfig<SbModalNestedData> = {
  title: 'Parent dialog',
  data: {level: 1},
};

const NESTED_STACK_CONFIG: NdwuDialogConfig<SbModalNestedData> = {...NESTED_CONFIG, stackingOnMobile: 'stack'};
const NESTED_NONE_CONFIG: NdwuDialogConfig<SbModalNestedData> = {...NESTED_CONFIG, stackingOnMobile: 'none'};

const openNested = openDialogWith(SbModalNestedComponent, NESTED_CONFIG);
const openNestedStack = openDialogWith(SbModalNestedComponent, NESTED_STACK_CONFIG);
const openNestedNone = openDialogWith(SbModalNestedComponent, NESTED_NONE_CONFIG);

const NESTED_SOURCE = `${
  modalSources(
    modalSource('openDialog', NESTED_CONFIG, 'NestedDialogComponent'),
    modalSource('openDialog', NESTED_STACK_CONFIG, 'NestedDialogComponent'),
    modalSource('openDialog', NESTED_NONE_CONFIG, 'NestedDialogComponent'),
  )
}

@Component({
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective],
  template: \`
@if (data.level === 1) {
  <p>This is the parent dialog. Open a nested dialog from here.</p>
} @else {
  <p>This dialog was opened from the dialog below.</p>
}

<div *ndwuModalFooter ndwuModalActions>
  <button ndwu-button variant="secondary" label="Open nested dialog" (click)="openNested()"></button>
  <button ndwu-button variant="primary" label="Close" (click)="modalRef.closeIfAllowed()"></button>
</div>
\`,
})
export class NestedDialogComponent {
  protected readonly modalRef = inject(NDWU_MODAL_REF);
  protected readonly data = inject<{level: number}>(NDWU_MODAL_DATA);

  private readonly modalService = inject(NdwuModalService);
  private readonly injector = inject(Injector);
  private childRef: NdwuModalRef | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.childRef?.close());
  }

  protected openNested(): void {
    const level = this.data.level + 1;

    this.childRef = this.modalService.openDialog(NestedDialogComponent, {
      title: \`Nested dialog (level \${level})\`,
      data: {level},
      stackingOnMobile: this.modalRef.config.stackingOnMobile ?? 'replace',
      injector: this.injector,
    });
  }
}`;

export const NestedDialogs: Story = {
  parameters: modalStoryParameters(
    NESTED_SOURCE,
    `A dialog opened from another dialog. \`stackingOnMobile\` changes only the phone animation: by default (\`replace\`) the parent collapses while the child fades in and comes back after it closes, \`stack\` keeps the parent expanded under the child, \`none\` opens and closes without animation. On wider screens the modes look the same. The mode is read from the dialog being opened, so the content passes its own \`stackingOnMobile\` and \`injector\` to the child. ${VIEWPORT_NOTE} Content code: \`.storybook/demos/modal-nested.component.ts\`.`,
  ),
  decorators: [withRowLayout],
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openNested, openNestedStack, openNestedNone},
      template: lines([
        modalOpener('Default (replace)', 'openNested'),
        modalOpener('Stack', 'openNestedStack'),
        modalOpener('None', 'openNestedNone'),
      ]),
    };
  },
};

const INJECTOR_TITLE = 'Custom injector';

const INJECTOR_CONFIG: NdwuDialogConfig = {title: INJECTOR_TITLE};

const openWithInjector = openDialogWith(SbModalInjectorComponent, INJECTOR_CONFIG);
const openWithoutInjector: SbModalOpenFn = ({modal}) => modal.openDialog(SbModalInjectorComponent, INJECTOR_CONFIG);

const INJECTOR_SOURCE = `@Injectable()
export class ScopedService {
  public readonly label = 'Story component provider';
}

@Component({
  providers: [ScopedService],
  imports: [NdwuButtonComponent],
  template: \`
<button ndwu-button label="With custom injector" (click)="openWithInjector()"></button>
<button ndwu-button label="With default injector" (click)="openWithoutInjector()"></button>
\`,
})
export class InjectorExampleComponent {
  private readonly modalService = inject(NdwuModalService);
  private readonly injector = inject(Injector);

  protected openWithInjector(): void {
    this.modalService.openDialog(ScopedContentComponent, {
      title: ${objectSource(INJECTOR_TITLE)},
      injector: this.injector,
    });
  }

  protected openWithoutInjector(): void {
    this.modalService.openDialog(ScopedContentComponent, ${objectSource(INJECTOR_CONFIG, 2)});
  }
}

export class ScopedContentComponent {
  protected readonly scopedService = inject(ScopedService, {optional: true});
}`;

export const CustomInjector: Story = {
  parameters: modalStoryParameters(
    INJECTOR_SOURCE,
    '`config.injector` is the parent injector of the content. With a component injector the content resolves that component\'s providers (here `ScopedService` from the story\'s `providers`); without it the root injector is used and the provider is missing. Content code: `.storybook/demos/modal-injector.component.ts`.',
  ),
  decorators: [withRowLayout, moduleMetadata({providers: [SbModalScopedService]})],
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openWithInjector, openWithoutInjector},
      template: lines([
        modalOpener('With custom injector', 'openWithInjector'),
        modalOpener('With default injector', 'openWithoutInjector'),
      ]),
    };
  },
};

const OVER_DRAWER_TITLE = 'Drawer';
const OVER_DRAWER_DESCRIPTION = 'Open a dialog on top of this drawer.';
const OPEN_ON_TOP_LABEL = 'Open dialog on top';

const OVER_DRAWER_DIALOG_CONFIG: NdwuDialogConfig = {
  title: 'Dialog over a drawer',
  description: 'Close it to return to the drawer.',
  buttons: [CLOSE_BUTTON],
};

const openDrawerWithDialog: SbModalOpenFn = ({modal, injector}) => {
  let dialogRef: NdwuModalRef | null = null;

  const drawerRef = modal.openDrawer(NdwuDrawerContainerComponent, {
    title: OVER_DRAWER_TITLE,
    description: OVER_DRAWER_DESCRIPTION,
    buttons: [
      {
        label: OPEN_ON_TOP_LABEL,
        variant: 'primary',
        onClick: () => {
          dialogRef = modal.openDialog(NdwuDialogContainerComponent, {...OVER_DRAWER_DIALOG_CONFIG, injector});
        },
      },
    ],
    injector,
  });

  drawerRef.afterClosed$.subscribe(() => dialogRef?.close());

  return {
    afterClosed$: drawerRef.afterClosed$,
    close: () => {
      dialogRef?.close();
      drawerRef.close();
    },
  };
};

const OVER_DRAWER_SOURCE = `let dialogRef: NdwuModalRef | null = null;

const drawerRef = this.modalService.openDrawer(NdwuDrawerContainerComponent, {
  title: ${objectSource(OVER_DRAWER_TITLE)},
  description: ${objectSource(OVER_DRAWER_DESCRIPTION)},
  buttons: [
    {
      label: ${objectSource(OPEN_ON_TOP_LABEL)},
      variant: 'primary',
      onClick: () => {
        dialogRef = this.modalService.openDialog(NdwuDialogContainerComponent, ${
  objectSource(OVER_DRAWER_DIALOG_CONFIG, 4)
});
      },
    },
  ],
});

drawerRef.afterClosed$.subscribe(() => dialogRef?.close());`;

export const DialogOverDrawer: Story = {
  parameters: modalStoryParameters(
    OVER_DRAWER_SOURCE,
    `A footer button with \`onClick\` opens a dialog over the drawer and does not close the drawer. On phones only dialogs take part in the switch animation, so the drawer stays in place under the dialog. Closing the drawer closes the dialog. ${VIEWPORT_NOTE}`,
  ),
  render: (args) => {
    return {
      props: {afterClosed: args.afterClosed, openDrawerWithDialog},
      template: modalOpener('Open drawer', 'openDrawerWithDialog'),
    };
  },
};

export const OpenedForAccessibility: Story = {
  ...WithForm,
  tags: ['!autodocs'],
  parameters: {
    ...modalStoryParameters(
      FORM_SOURCE,
      'Opens the form dialog in `play`, so the Accessibility panel checks it: `aria-modal`, the name from the title, focus kept inside. Not on the docs page: the dialog would cover it.',
    ),
    sizes: FIELD_SIZES,
  },
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Open form dialog'}));

    const dialog = await screen.findByRole('dialog', {name: FORM_TITLE});

    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement | null));

    await userEvent.tab({shift: true});

    await expect(dialog).toContainElement(document.activeElement as HTMLElement | null);
  },
};

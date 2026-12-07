import {signal} from '@angular/core';
import {FormControl, FormGroup} from '@angular/forms';
import {
  NDWU_SIZE,
  NdwuButtonComponent,
  NdwuFloatingLabelComponent,
  NdwuFormContainerComponent,
  NdwuFormFieldComponent,
  NdwuInputDirective,
  NdwuNotificationComponent,
  NdwuOption,
} from '@ndw-ui-kit/core';
import {
  NdwuCheckboxFieldComponent,
  NdwuInputFieldComponent,
  NdwuMultiSelectFieldComponent,
  NdwuRadioFieldComponent,
  NdwuScheduleEditorFieldComponent,
  NdwuSelectFieldComponent,
  NdwuToggleFieldComponent,
  NdwuValidators,
} from '@ndw-ui-kit/core/form-field';
import {NdwuScheduleInterval, NdwuScheduleValue} from '@ndw-ui-kit/core/widgets';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {SubmitArg, submitArgType, submitProps} from '@sb/helpers/story-form';
import {getStoryFormGroup, withFormControl} from '@sb/helpers/story-form-control';
import {withFormLayout} from '@sb/helpers/story-layout';

type Story = StoryObj<SubmitArg>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const SAVE_DELAY_MS = 1500;
const WORKDAY: NdwuScheduleInterval[] = [[540, 1080]];

const saving = signal(false);
const saved = signal(false);
let saveTimeout: ReturnType<typeof setTimeout> | undefined;

const SCHEDULE: NdwuScheduleValue = {
  mon: WORKDAY,
  tue: WORKDAY,
  wed: WORKDAY,
  thu: WORKDAY,
  fri: WORKDAY,
  sat: [],
  sun: [],
};

const CITY_OPTIONS: NdwuOption[] = [
  {value: 'berlin', label: 'Berlin'},
  {value: 'munich', label: 'Munich'},
  {value: 'hamburg', label: 'Hamburg'},
  {value: 'zurich', label: 'Zurich'},
  {value: 'vienna', label: 'Vienna'},
  {value: 'paris', label: 'Paris'},
  {value: 'london', label: 'London'},
  {value: 'new-york', label: 'New York'},
];

const COUNTRY_OPTIONS: NdwuOption[] = [
  {value: 'de', label: 'Germany'},
  {value: 'ch', label: 'Switzerland'},
  {value: 'at', label: 'Austria'},
  {value: 'fr', label: 'France'},
  {value: 'it', label: 'Italy'},
  {value: 'us', label: 'United States'},
  {value: 'gb', label: 'United Kingdom'},
  {value: 'nl', label: 'Netherlands'},
];

const SKILL_OPTIONS: NdwuOption[] = [
  {value: 'angular', label: 'Angular'},
  {value: 'react', label: 'React'},
  {value: 'vue', label: 'Vue'},
  {value: 'nodejs', label: 'Node.js'},
  {value: 'python', label: 'Python'},
  {value: 'java', label: 'Java'},
];

const ROLE_OPTIONS: NdwuOption[] = [
  {value: 'admin', label: 'Administrator'},
  {value: 'editor', label: 'Editor'},
  {value: 'viewer', label: 'Viewer'},
];

const LANGUAGE_OPTIONS: NdwuOption[] = [
  {value: 'en', label: 'English'},
  {value: 'de', label: 'Deutsch'},
  {value: 'fr', label: 'Français'},
  {value: 'it', label: 'Italiano'},
];

const TIMEZONE_OPTIONS: NdwuOption[] = [
  {value: 'utc', label: 'UTC'},
  {value: 'europe-berlin', label: 'Europe / Berlin'},
  {value: 'europe-london', label: 'Europe / London'},
  {value: 'us-eastern', label: 'US / Eastern'},
  {value: 'us-pacific', label: 'US / Pacific'},
  {value: 'asia-tokyo', label: 'Asia / Tokyo'},
];

const createProfileForm = () => new FormGroup({
  firstName: new FormControl('', {nonNullable: true, validators: [NdwuValidators.required('Enter your first name')]}),
  lastName: new FormControl('', {nonNullable: true, validators: [NdwuValidators.required('Enter your last name')]}),
  email: new FormControl('', {
    nonNullable: true,
    validators: [NdwuValidators.required('Enter your email'), NdwuValidators.email('Enter a valid email')],
  }),
  phone: new FormControl('', {nonNullable: true}),
  city: new FormControl('', {nonNullable: true}),
  country: new FormControl('de', {nonNullable: true, validators: [NdwuValidators.required('Choose a country')]}),
  skills: new FormControl<string[]>([], {
    nonNullable: true,
    validators: [NdwuValidators.required('Choose at least one skill')],
  }),
  role: new FormControl('editor', {nonNullable: true, validators: [NdwuValidators.required('Choose a role')]}),
  language: new FormControl('en', {nonNullable: true}),
  timezone: new FormControl('europe-berlin', {nonNullable: true}),
  darkMode: new FormControl(false, {nonNullable: true}),
  compactLayout: new FormControl(false, {nonNullable: true}),
  emailNotifications: new FormControl(true, {nonNullable: true}),
  pushNotifications: new FormControl(false, {nonNullable: true}),
  weeklyDigest: new FormControl(true, {nonNullable: true}),
  marketingEmails: new FormControl(false, {nonNullable: true}),
  schedule: new FormControl<NdwuScheduleValue>(SCHEDULE, {nonNullable: true}),
  termsAccepted: new FormControl(false, {
    nonNullable: true,
    validators: [NdwuValidators.requiredTrue('Accept the terms')],
  }),
});

const createSignInForm = () => new FormGroup({
  username: new FormControl('', {nonNullable: true, validators: [NdwuValidators.required('Enter your username')]}),
  password: new FormControl('', {nonNullable: true, validators: [NdwuValidators.required('Enter your password')]}),
});

const OVERVIEW_TEMPLATE = `<form [formGroup]="form" (ngSubmit)="save()">
  <ndwu-form-container>
    @if (saved()) {
      <ndwu-notification variant="success" message="Profile saved" />
    }
    <section>
      <h3>Personal information</h3>
      <ndwu-input-field formControlName="firstName" label="First name" placeholder="John" ndwuRequired />
      <ndwu-input-field formControlName="lastName" label="Last name" placeholder="Doe" ndwuRequired />
      <ndwu-input-field formControlName="email" label="Email" placeholder="john.doe@example.com" ndwuRequired />
      <ndwu-input-field formControlName="phone" label="Phone" placeholder="+1 (555) 123-4567" />
      <ndwu-select-field formControlName="city" label="City" placeholder="Choose a city" [options]="cityOptions" />
    </section>
    <section>
      <h3>Account</h3>
      <ndwu-select-field formControlName="country" label="Country" [options]="countryOptions" ndwuRequired />
      <ndwu-multi-select-field formControlName="skills" label="Skills" placeholder="Choose skills" [options]="skillOptions" ndwuRequired />
    </section>
    <section role="group" aria-label="Role">
      <h3>Role</h3>
      <ndwu-radio-field formControlName="role" [options]="roleOptions" />
    </section>
    <section>
      <h3>Preferences</h3>
      <ndwu-select-field formControlName="language" label="Language" [options]="languageOptions" />
      <ndwu-select-field formControlName="timezone" label="Time zone" [options]="timezoneOptions" />
      <ndwu-toggle-field formControlName="darkMode" label="Dark mode" secondaryText="Use the dark theme" />
      <ndwu-toggle-field formControlName="compactLayout" label="Compact layout" secondaryText="Use a compact form layout" />
    </section>
    <section>
      <h3>Notifications</h3>
      <ndwu-checkbox-field formControlName="emailNotifications" label="Email notifications" secondaryText="Receive notifications by email" />
      <ndwu-checkbox-field formControlName="pushNotifications" label="Push notifications" secondaryText="Receive push notifications" />
      <ndwu-checkbox-field formControlName="weeklyDigest" label="Weekly digest" secondaryText="Receive a weekly summary" />
      <ndwu-checkbox-field formControlName="marketingEmails" label="Marketing emails" secondaryText="Receive marketing messages" />
    </section>
    <section>
      <h3>Schedule</h3>
      <ndwu-schedule-editor-field formControlName="schedule" mode="full" forceLayout="desktop" />
    </section>
    <ndwu-checkbox-field formControlName="termsAccepted" label="I accept the terms of service" ndwuRequired />
    <div>
      <button ndwu-button type="button" variant="secondary" label="Reset" (click)="reset()"></button>
      <button ndwu-button type="submit" label="Save" [loading]="saving()"></button>
    </div>
  </ndwu-form-container>
</form>`;

const AUTOFILL_TEMPLATE = `<ndwu-form-container>
  <form [formGroup]="fieldForm" (submit)="submit($event)">
    <h3>ndwu-input-field + Angular forms</h3>
    <ndwu-input-field formControlName="username" label="Username" ndwuRequired />
    <ndwu-input-field formControlName="password" type="password" label="Password" showPasswordIconLabel="Show password" hidePasswordIconLabel="Hide password" ndwuRequired />
    <div>
      <button ndwu-button type="submit" label="Sign in"></button>
    </div>
  </form>
  <form [formGroup]="compoundForm" (submit)="submit($event)">
    <h3>input[ndwuInput] + Angular forms</h3>
    <ndwu-form-field>
      <ndwu-floating-label label="Username" />
      <input ndwuInput formControlName="username" name="username" type="text" autocomplete="username" />
    </ndwu-form-field>
    <ndwu-form-field>
      <ndwu-floating-label label="Password" />
      <input ndwuInput formControlName="password" name="password" type="password" autocomplete="current-password" />
    </ndwu-form-field>
    <div>
      <button ndwu-button type="submit" label="Sign in"></button>
    </div>
  </form>
  <form (submit)="submit($event)">
    <h3>input[ndwuInput] without Angular forms</h3>
    <ndwu-form-field>
      <ndwu-floating-label label="Username" />
      <input ndwuInput name="username" type="text" autocomplete="username" />
    </ndwu-form-field>
    <ndwu-form-field>
      <ndwu-floating-label label="Password" />
      <input ndwuInput name="password" type="password" autocomplete="current-password" />
    </ndwu-form-field>
    <div>
      <button ndwu-button type="submit" label="Sign in"></button>
    </div>
  </form>
</ndwu-form-container>`;

const meta: Meta<SubmitArg> = {
  title: 'Examples/User Profile Form',
  tags: ['autodocs'],
  decorators: [
    withFormControl,
    moduleMetadata({
      imports: [
        NdwuButtonComponent,
        NdwuCheckboxFieldComponent,
        NdwuFloatingLabelComponent,
        NdwuFormContainerComponent,
        NdwuFormFieldComponent,
        NdwuInputDirective,
        NdwuInputFieldComponent,
        NdwuMultiSelectFieldComponent,
        NdwuNotificationComponent,
        NdwuRadioFieldComponent,
        NdwuScheduleEditorFieldComponent,
        NdwuSelectFieldComponent,
        NdwuToggleFieldComponent,
      ],
    }),
    withFormLayout,
  ],
  parameters: {
    sizes: SIZES,
    controls: {disable: true},
    docs: {
      description: {
        component: [
          'A profile form made of kit fields inside one `ndwu-form-container`, which passes the Size toolbar value',
          'to every field. All fields sit in one reactive `FormGroup` with `NdwuValidators`.',
        ].join(' '),
      },
    },
  },
};

export default meta;

export const Overview: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Save marks every control as touched and shows the errors; a valid form saves for 1.5 s',
          'and shows a success notification. Reset restores the initial values.',
          'The terms checkbox shows only the invalid state, no message.',
        ].join(' '),
      },
    },
  },
  render: () => {
    const form = getStoryFormGroup('user-profile-form-overview', createProfileForm);

    return {
      props: {
        form,
        saving,
        saved,
        cityOptions: CITY_OPTIONS,
        countryOptions: COUNTRY_OPTIONS,
        skillOptions: SKILL_OPTIONS,
        roleOptions: ROLE_OPTIONS,
        languageOptions: LANGUAGE_OPTIONS,
        timezoneOptions: TIMEZONE_OPTIONS,
        save: () => {
          saved.set(false);
          form.markAllAsTouched();

          if (form.invalid) {
            return;
          }

          saving.set(true);

          saveTimeout = setTimeout(() => {
            saving.set(false);
            saved.set(true);
          }, SAVE_DELAY_MS);
        },
        reset: () => {
          clearTimeout(saveTimeout);
          form.reset();
          saving.set(false);
          saved.set(false);
        },
      },
      template: OVERVIEW_TEMPLATE,
    };
  },
};

export const Autofill: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Browser autofill on `ndwu-input-field` and on `input[ndwuInput]` with `ndwu-floating-label`:',
          'submit any form once and let the browser save the credentials, then reload the page without clicking',
          'anything; the floating labels must move up over the autofilled values.',
          'Submit logs the form entries to Actions and keeps the page from navigating.',
          'The first form logs `[]`: `ndwu-input-field` sets no `name` on its input,',
          'so the browser finds the fields by `type`.',
        ].join(' '),
      },
    },
  },
  argTypes: {submit: submitArgType},
  render: (args) => ({
    props: {
      ...submitProps(args),
      fieldForm: getStoryFormGroup('user-profile-form-autofill-field', createSignInForm),
      compoundForm: getStoryFormGroup('user-profile-form-autofill-compound', createSignInForm),
    },
    template: AUTOFILL_TEMPLATE,
  }),
};

`NdwuValidators` from `@ndw-ui-kit/core/form-field` wrap Angular's `Validators` and add a translation key,
`errorLabel`, to each error, so the `-field`s show a message. Angular still validates, and the error names and fields
stay Angular's, so `control.hasError('minlength')` keeps working.

| Validator | Error name | Default key | Placeholders |
|---|---|---|---|
| `NdwuValidators.required()` | `required` | `ndwu.validation.required` | none |
| `NdwuValidators.requiredTrue()` | `required` | `ndwu.validation.required-true` | none |
| `NdwuValidators.email()` | `email` | `ndwu.validation.email` | none |
| `NdwuValidators.min(min)` | `min` | `ndwu.validation.min` | `min`, `actual` |
| `NdwuValidators.max(max)` | `max` | `ndwu.validation.max` | `max`, `actual` |
| `NdwuValidators.minLength(n)` | `minlength` | `ndwu.validation.min-length` | `requiredLength`, `actualLength` |
| `NdwuValidators.maxLength(n)` | `maxlength` | `ndwu.validation.max-length` | `requiredLength`, `actualLength` |
| `NdwuValidators.pattern(p)` | `pattern` | `ndwu.validation.pattern` | `requiredPattern`, `actualValue` |
| Custom message: last argument of any factory, `NdwuValidators.maxLength(10, 'signup.nick-long')` | as above | the given key | as above |
| `ndwuWrapValidator(validator, key)` | the validator's | the given key | the validator's error fields |

The default keys are exported as `NDWU_VALIDATION_ERROR_LABEL`. Add them to the app translations, or the field shows
the raw key. Placeholders are the error fields: `"Enter at least {{requiredLength}} characters"`.

Don't put Angular's `required`, `email`, `minlength`, `maxlength` or `pattern` attributes on ndwu fields: their
directives replace the `NdwuValidators` errors. `ndwuRequired` marks the field as required and doesn't validate, so add
a validator to the control.

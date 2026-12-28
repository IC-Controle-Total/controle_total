import { defineMessages } from 'react-intl';

export default defineMessages({
  required: {
    id: 'cboard.components.Account.validation.required',
    defaultMessage: 'Required'
  },
  invalidEmail: {
    id: 'cboard.components.Account.validation.invalidEmail',
    defaultMessage: 'Enter a valid email address.'
  },
  passwordsDoNotMatch: {
    id: 'cboard.components.Account.validation.passwordsDoNotMatch',
    defaultMessage: 'Passwords do not match.'
  },
  acceptTerms: {
    id: 'cboard.components.Account.validation.acceptTerms',
    defaultMessage: 'Accept the Terms and Privacy Policy to continue.'
  },
  passwordMinLength: {
    id: 'cboard.components.Account.validation.passwordMinLength',
    defaultMessage: 'Password must contain at least 6 characters.'
  },
  newPasswordRequired: {
    id: 'cboard.components.Account.validation.newPasswordRequired',
    defaultMessage: 'Enter your new password.'
  },
  passwordRepeatRequired: {
    id: 'cboard.components.Account.validation.passwordRepeatRequired',
    defaultMessage: 'Repeat your new password.'
  }
});

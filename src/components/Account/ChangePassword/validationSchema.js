import * as yup from 'yup';
import validationMessages from '../Account.validation.messages';

const validationSchema = intl =>
  yup.object().shape({
    password: yup
      .string()
      .min(6, intl.formatMessage(validationMessages.passwordMinLength))
      .required(intl.formatMessage(validationMessages.newPasswordRequired)),
    passwordRepeat: yup
      .string()
      .oneOf(
        [yup.ref('password'), null],
        intl.formatMessage(validationMessages.passwordsDoNotMatch)
      )
      .required(intl.formatMessage(validationMessages.passwordRepeatRequired))
  });

export default validationSchema;

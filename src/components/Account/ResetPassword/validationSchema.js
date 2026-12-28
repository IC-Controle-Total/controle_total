import * as yup from 'yup';
import validationMessages from '../Account.validation.messages';

const validationSchema = intl =>
  yup.object().shape({
    email: yup
      .string()
      .email(intl.formatMessage(validationMessages.invalidEmail))
      .required(intl.formatMessage(validationMessages.required))
  });

export default validationSchema;

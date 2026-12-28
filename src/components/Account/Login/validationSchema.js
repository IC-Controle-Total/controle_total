import * as yup from 'yup';
import validationMessages from '../Account.validation.messages';

const validationSchema = intl => {
  const required = intl.formatMessage(validationMessages.required);
  return yup.object().shape({
    email: yup
      .string()
      .email(intl.formatMessage(validationMessages.invalidEmail))
      .required(required),
    password: yup.string().required(required)
  });
};

export default validationSchema;

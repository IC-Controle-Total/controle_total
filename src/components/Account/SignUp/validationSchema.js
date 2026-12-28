import * as yup from 'yup';
import validationMessages from '../Account.validation.messages';

const validationSchema = intl => {
  const required = intl.formatMessage(validationMessages.required);
  const passwordsDoNotMatch = intl.formatMessage(
    validationMessages.passwordsDoNotMatch
  );

  return yup.object().shape({
    password: yup
      .string()
      .required(required)
      .oneOf([yup.ref('passwordConfirm'), null], passwordsDoNotMatch),
    passwordConfirm: yup
      .string()
      .required(required)
      .oneOf([yup.ref('password'), null], passwordsDoNotMatch),
    name: yup.string().required(required),
    email: yup
      .string()
      .email(intl.formatMessage(validationMessages.invalidEmail))
      .required(required),
    isTermsAccepted: yup
      .bool()
      .oneOf([true], intl.formatMessage(validationMessages.acceptTerms))
  });
};

export default validationSchema;

import { signUpWithEmail } from '../../../services/supabaseAuth';

export async function signUp(formValues) {
  const data = await signUpWithEmail(formValues);
  return {
    success: true,
    needsEmailConfirmation: !data.session
  };
}

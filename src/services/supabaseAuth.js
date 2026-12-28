import { isSupabaseConfigured, supabase } from './supabase';

const PUBLIC_APP_URL = 'https://controle-total-three.vercel.app';

const getPublicAppUrl = path => new URL(path, `${PUBLIC_APP_URL}/`).toString();

const requireSupabase = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  return supabase;
};

export async function signInWithEmail(email, password) {
  const { data, error } = await requireSupabase().auth.signInWithPassword({
    email,
    password
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail({ name, email, password }) {
  const { data, error } = await requireSupabase().auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo: getPublicAppUrl('/')
    }
  });
  if (error) throw error;
  return data;
}

export async function requestPasswordReset(email) {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: getPublicAppUrl('/reset-password')
  });
  if (error) throw error;
  return { success: true };
}

export async function updatePassword(password) {
  const { data, error } = await requireSupabase().auth.updateUser({ password });
  if (error) throw error;
  return data;
}

export async function updateSupabaseProfile({ email, name, birthdate }) {
  const { data, error } = await requireSupabase().auth.updateUser({
    email,
    data: { name, birthdate }
  });
  if (error) throw error;
  return data.user;
}

export async function signOutLocally() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function getCachedSession() {
  const client = requireSupabase();
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

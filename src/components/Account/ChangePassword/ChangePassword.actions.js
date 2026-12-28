import { updatePassword } from '../../../services/supabaseAuth';
import {
  STORE_PASSWORD_API_FAILURE,
  STORE_PASSWORD_API_STARTED,
  STORE_PASSWORD_API_SUCCESS
} from './ChangePassword.constants';

export function storePasswordApiStarted() {
  return {
    type: STORE_PASSWORD_API_STARTED
  };
}

export function storePasswordApiFailure(message) {
  return {
    type: STORE_PASSWORD_API_FAILURE,
    message
  };
}

export function storePasswordApiSuccess(board) {
  return {
    type: STORE_PASSWORD_API_SUCCESS,
    board
  };
}

export function storePassword(password) {
  return async dispatch => {
    try {
      dispatch(storePasswordApiStarted());
      await updatePassword(password);
      const result = { success: true };
      dispatch(storePasswordApiSuccess(result));
      return result;
    } catch (err) {
      dispatch(storePasswordApiFailure(err.message));
      return Promise.reject({ message: err.message });
    }
  };
}

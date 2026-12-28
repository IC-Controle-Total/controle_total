import { requestPasswordReset } from '../../../services/supabaseAuth';
import {
  FORGOT_API_FAILURE,
  FORGOT_API_STARTED,
  FORGOT_API_SUCCESS
} from './ResetPassword.constants';

export function forgotApiStarted() {
  return {
    type: FORGOT_API_STARTED
  };
}

export function forgotApiFailure(message) {
  return {
    type: FORGOT_API_FAILURE,
    message
  };
}

export function forgotApiSuccess(board) {
  return {
    type: FORGOT_API_SUCCESS,
    board
  };
}

export function forgot({ email }) {
  return async dispatch => {
    try {
      dispatch(forgotApiStarted());
      const res = await requestPasswordReset(email);
      dispatch(forgotApiSuccess(res));
      return Promise.resolve(res);
    } catch (err) {
      dispatch(forgotApiFailure(err.message));
      return Promise.reject({ message: err.message });
    }
  };
}

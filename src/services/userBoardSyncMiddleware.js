import {
  ADD_BOARDS,
  CREATE_BOARD,
  CREATE_TILE,
  DELETE_BOARD,
  DELETE_TILES,
  EDIT_TILES,
  IMPORT_BOARDS,
  REPLACE_BOARD,
  UPDATE_BOARD
} from '../components/Board/Board.constants';
import {
  ADD_BOARD_COMMUNICATOR,
  ADD_DEFAULT_BOARD_INCLUDED,
  CREATE_COMMUNICATOR,
  DELETE_BOARD_COMMUNICATOR,
  DELETE_COMMUNICATOR,
  EDIT_COMMUNICATOR,
  IMPORT_COMMUNICATOR,
  REPLACE_BOARD_COMMUNICATOR,
  UPDATE_DEFAULT_BOARDS_INCLUDED
} from '../components/Communicator/Communicator.constants';
import { LOGOUT } from '../components/Account/Login/Login.constants';
import { saveUserBoardData } from './userBoardData';

const syncableActions = new Set([
  ADD_BOARDS,
  CREATE_BOARD,
  CREATE_TILE,
  DELETE_BOARD,
  DELETE_TILES,
  EDIT_TILES,
  IMPORT_BOARDS,
  REPLACE_BOARD,
  UPDATE_BOARD,
  ADD_BOARD_COMMUNICATOR,
  ADD_DEFAULT_BOARD_INCLUDED,
  CREATE_COMMUNICATOR,
  DELETE_BOARD_COMMUNICATOR,
  DELETE_COMMUNICATOR,
  EDIT_COMMUNICATOR,
  IMPORT_COMMUNICATOR,
  REPLACE_BOARD_COMMUNICATOR,
  UPDATE_DEFAULT_BOARDS_INCLUDED
]);

export default function createUserBoardSyncMiddleware() {
  let timeoutId;
  let syncInProgress = false;
  let syncRequested = false;

  return store => {
    const sync = async () => {
      const state = store.getState();
      const user = state.app.userData;
      if (
        !user ||
        user.authProvider !== 'supabase' ||
        (typeof navigator !== 'undefined' && !navigator.onLine)
      ) {
        return;
      }

      if (syncInProgress) {
        syncRequested = true;
        return;
      }

      syncInProgress = true;
      try {
        do {
          syncRequested = false;
          const latestState = store.getState();
          const latestUser = latestState.app.userData;
          if (
            latestUser?.authProvider !== 'supabase' ||
            (typeof navigator !== 'undefined' && !navigator.onLine)
          ) {
            return;
          }

          await saveUserBoardData(latestUser.id, {
            boards: latestState.board.boards,
            communicators: latestState.communicator.communicators,
            activeCommunicatorId: latestState.communicator.activeCommunicatorId
          });
        } while (syncRequested);
      } catch (error) {
        console.error('Unable to sync boards to Supabase:', error.message);
      } finally {
        syncInProgress = false;
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', sync);
    }

    return next => action => {
      const currentUser = store.getState().app.userData;
      if (
        syncableActions.has(action.type) &&
        currentUser?.authProvider === 'supabase' &&
        typeof navigator !== 'undefined' &&
        !navigator.onLine
      ) {
        return action;
      }

      const result = next(action);

      if (action.type === LOGOUT) {
        clearTimeout(timeoutId);
        syncRequested = false;
        return result;
      }

      if (syncableActions.has(action.type)) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(sync, 800);
      }

      return result;
    };
  };
}

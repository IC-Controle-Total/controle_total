import { LOGIN_SUCCESS, LOGOUT } from './Login.constants';
import { importBoards } from '../../Board/Board.actions';
import {
  changeVoice,
  changePitch,
  changeRate,
  changeElevenLabsApiKey,
  getVoices
} from '../../../providers/SpeechProvider/SpeechProvider.actions';
import {
  setUnloggedUserLocation,
  enableAllTours,
  updateNavigationSettings
} from '../../App/App.actions';
import { getVoiceURI } from '../../../i18n';
import { isCordova, isElectron } from '../../../cordova-util';
import tts from '../../../providers/SpeechProvider/tts';
import {
  loadUserBoardData,
  saveUserBoardData
} from '../../../services/userBoardData';
import {
  signInWithEmail,
  signOutLocally
} from '../../../services/supabaseAuth';

export function loginSuccess(payload) {
  return dispatch => {
    dispatch({
      type: LOGIN_SUCCESS,
      payload
    });
    if (payload.isFirstLogin) dispatch(enableAllTours());

    if (isCordova() && !isElectron()) {
      try {
        window.FirebasePlugin.setUserId(payload.id);
      } catch (err) {
        console.error(err);
      }
    }
    if (!isCordova() && typeof window?.gtag === 'function')
      window.gtag('set', { user_id: payload.id });
  };
}

export function logout() {
  if (isCordova() && !isElectron())
    try {
      window.FirebasePlugin.setUserId(undefined);
    } catch (err) {
      console.error(err);
    }

  if (!isCordova() && typeof window?.gtag === 'function') {
    window.gtag('set', { user_id: null });
  }

  return async dispatch => {
    try {
      await signOutLocally();
    } catch (error) {
      console.warn('Supabase local sign-out could not complete:', error);
    }
    dispatch(updateNavigationSettings({ improvePhraseActive: false }));
    dispatch(setUnloggedUserLocation(null));
    dispatch(logoutSuccess());
  };
}

function logoutSuccess() {
  return {
    type: LOGOUT
  };
}

export function login({ email, password }) {
  const setAVoice = async ({ loginData, dispatch, getState }) => {
    const elevenLabsApiKey = loginData?.settings?.speech?.elevenLabsApiKey;

    if (elevenLabsApiKey) {
      dispatch(changeElevenLabsApiKey(elevenLabsApiKey));
      tts.initElevenLabsInstance(elevenLabsApiKey);
      await dispatch(getVoices());
    }

    const {
      language: { lang: appLang },
      speech: {
        voices,
        options: { lang: deviceVoiceLang, voiceURI: deviceVoiceUri }
      }
    } = getState(); //ATENTION speech options on DB is under Speech directly. on state is under options
    const emptyVoiceString = 'empty voices';
    const appLanguageCode = appLang?.substring(0, 2);
    const deviceVoiceLanguageCode = deviceVoiceLang?.substring(0, 2);

    if (voices.length) {
      const uris = voices.map(v => {
        return v.voiceURI;
      });

      if (loginData.settings?.speech) {
        const userVoiceUri = loginData.settings.speech.voiceURI; //ATENTION speech options on DB is under Speech directly. on state is under options

        const userVoiceLanguage = voices.filter(
          voice => voice.voiceURI === userVoiceUri
        )[0]?.lang;

        const userVoiceLanguageCode = userVoiceLanguage?.substring(0, 2);

        if (
          userVoiceUri &&
          appLanguageCode === userVoiceLanguageCode &&
          uris.includes(userVoiceUri)
        ) {
          if (userVoiceUri !== deviceVoiceUri) {
            dispatch(changeVoice(userVoiceUri, userVoiceLanguage));
          }
          if (loginData.settings.speech.pitch) {
            dispatch(changePitch(loginData.settings.speech.pitch));
          }
          if (loginData.settings.speech.rate) {
            dispatch(changeRate(loginData.settings.speech.rate));
          }
          return;
        }
      }

      if (
        deviceVoiceUri &&
        deviceVoiceLanguageCode === appLanguageCode &&
        uris.includes(deviceVoiceUri)
      ) {
        return;
      }

      const defaultVoiceUri = getVoiceURI(appLang, voices);

      if (defaultVoiceUri === emptyVoiceString) {
        dispatch(changeVoice(emptyVoiceString, ''));
        return;
      }
      //if the api stored voice is unavailable. Set default voice
      const defaultVoiceLanguage = voices.filter(
        voice => voice.voiceURI === defaultVoiceUri
      )[0]?.lang;
      dispatch(changeVoice(defaultVoiceUri, defaultVoiceLanguage));
      return;
    }
    if (deviceVoiceLang === null) {
      dispatch(changeVoice(emptyVoiceString, ''));
      return;
    }
  };

  return async (dispatch, getState) => {
    try {
      const data = await signInWithEmail(email, password);
      const { user } = data;
      const remoteData = await loadUserBoardData(user.id);
      const remoteCommunicators = [...remoteData.communicators].sort(
        (first, second) =>
          first.id === remoteData.activeCommunicatorId
            ? 1
            : second.id === remoteData.activeCommunicatorId
            ? -1
            : 0
      );
      const currentBoards = getState().board.boards;
      const mergedBoards = new Map(
        currentBoards.map(board => [board.id, board])
      );
      remoteData.boards.forEach(board => mergedBoards.set(board.id, board));
      const currentCommunicators = getState().communicator.communicators;
      const mergedCommunicators = new Map(
        currentCommunicators.map(communicator => [
          communicator.id,
          communicator
        ])
      );
      remoteData.communicators.forEach(communicator =>
        mergedCommunicators.set(communicator.id, communicator)
      );
      const activeCommunicatorId =
        remoteData.activeCommunicatorId ||
        getState().communicator.activeCommunicatorId;

      await saveUserBoardData(user.id, {
        boards: Array.from(mergedBoards.values()),
        communicators: Array.from(mergedCommunicators.values()),
        activeCommunicatorId
      });
      dispatch(importBoards(Array.from(mergedBoards.values())));

      const loginData = {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || '',
        provider: 'supabase',
        authProvider: 'supabase',
        settings: {},
        communicators: remoteCommunicators,
        isFirstLogin: false
      };

      dispatch(loginSuccess(loginData));
      await setAVoice({ loginData, dispatch, getState });
    } catch (e) {
      return Promise.reject({ message: e.message });
    }
  };
}

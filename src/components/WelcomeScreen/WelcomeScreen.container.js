import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { FormattedMessage, injectIntl } from 'react-intl';
import { withStyles } from '@material-ui/core/styles';
import Button from '@material-ui/core/Button';
import Link from '@material-ui/core/Link';
import CloseIcon from '@material-ui/icons/Close';
import IconButton from '../UI/IconButton';

import messages from './WelcomeScreen.messages';
import { finishFirstVisit } from '../App/App.actions';
import Login from '../Account/Login';
import SignUp from '../Account/SignUp';
import ResetPassword from '../Account/ResetPassword';
import CboardLogo from './CboardLogo/CboardLogo.component';
import './WelcomeScreen.css';
import {
  isCordova,
  isAndroid,
  isIOS,
  manageKeyboardEvents
} from '../../cordova-util';

// Cordova path cannot be absolute
const backgroundImage = isCordova()
  ? './images/bg/waves.png'
  : '/images/bg/waves.png';

const styles = theme => ({
  root: {},
  WelcomeScreen: {
    height: '100%',
    padding: '1.5rem',
    position: 'relative',
    color: '#eceff1',
    overflow: 'auto',
    backgroundColor:
      'linear-gradient(to right, rgb(45, 22, 254), rgb(141, 92, 255))',
    background: `url(${backgroundImage}) no-repeat center center fixed, linear-gradient(to right, rgb(45, 22, 254), rgb(141, 92, 255))`,
    backgroundSize: 'cover'
  }
});

export class WelcomeScreen extends Component {
  state = {
    activeView: '',
    keyboard: { isKeyboardOpen: false, keyboardHeight: undefined },
    dialogWithKeyboardStyle: {
      dialogStyle: {},
      dialogContentStyle: {}
    }
  };

  static propTypes = {
    finishFirstVisit: PropTypes.func.isRequired,
    heading: PropTypes.string,
    text: PropTypes.string,
    onClose: PropTypes.func,
    classes: PropTypes.object.isRequired
  };

  handleKeyboardDidShow = event => {
    this.setState({
      keyboard: { isKeyboardOpen: true, keyboardHeight: event.keyboardHeight }
    });
  };

  handleKeyboardDidHide = () => {
    this.setState({
      keyboard: { isKeyboardOpen: false, keyboardHeight: null }
    });
  };

  handleActiveView = activeView => {
    this.setState({
      activeView
    });
  };

  onResetPasswordClick = () => {
    this.resetActiveView();
    this.handleActiveView('forgot');
  };

  resetActiveView = () => {
    this.setState({
      activeView: ''
    });
  };

  updateDialogStyle() {
    if (!(isAndroid() || isIOS())) return;
    const { isKeyboardOpen, keyboardHeight } = this.state.keyboard;
    if (isKeyboardOpen) {
      const KEYBOARD_MARGIN_TOP = 30;
      const DEFAULT_KEYBOARD_SPACE = 310;
      const keyboardSpace = keyboardHeight
        ? keyboardHeight + KEYBOARD_MARGIN_TOP
        : DEFAULT_KEYBOARD_SPACE;
      return {
        dialogStyle: {
          marginBottom: `${keyboardSpace}px`
        },
        dialogContentStyle: {
          maxHeight: `calc(92vh - ${keyboardSpace}px)`,
          overflow: 'scroll'
        }
      };
    }
    return null;
  }

  componentDidUpdate(prevProps, prevState) {
    if (!(isAndroid() || isIOS())) return;
    const { isKeyboardOpen: wasKeyboardOpen } = prevState.keyboard;
    const { isKeyboardOpen } = this.state.keyboard;
    if (wasKeyboardOpen !== isKeyboardOpen) {
      this.setState({
        dialogWithKeyboardStyle: this.updateDialogStyle()
      });
    }
  }

  componentDidMount() {
    if (!(isAndroid() || isIOS())) return;
    manageKeyboardEvents({
      onShow: this.handleKeyboardDidShow,
      onHide: this.handleKeyboardDidHide
    });
  }
  componentWillUnmount() {
    if (!(isAndroid() || isIOS())) return;
    manageKeyboardEvents({
      onShow: this.handleKeyboardDidShow,
      onHide: this.handleKeyboardDidHide,
      removeEvent: true
    });
  }

  render() {
    const { finishFirstVisit, onClose, classes, heading, text } = this.props;
    const { activeView, dialogWithKeyboardStyle } = this.state;
    const isBrandedAuthScreen = Boolean(heading);

    return (
      <div
        className={`${classes.WelcomeScreen}${
          isBrandedAuthScreen ? ' ControleTotalAuth__welcome' : ''
        }`}
      >
        <div className="WelcomeScreen__container">
          {onClose && (
            <IconButton label="close" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          )}
          <div className="WelcomeScreen__logo">
            {isBrandedAuthScreen ? (
              <div className="ControleTotalAuth__brand">
                <p className="ControleTotalAuth__eyebrow">
                  Comunicação alternativa
                </p>
                <h1>{heading}</h1>
                <p className="ControleTotalAuth__description">
                  Ferramenta para apoiar a comunicação com autonomia, no seu
                  ritmo.
                </p>
              </div>
            ) : (
              <CboardLogo />
            )}
          </div>
          <footer className="WelcomeScreen__footer">
            {isBrandedAuthScreen && (
              <div className="ControleTotalAuth__actionsIntro">
                <p className="ControleTotalAuth__actionsEyebrow">
                  Sua comunicação, sempre por perto
                </p>
                <h2>Bem-vindo ao Controle Total</h2>
                <p>{text}</p>
              </div>
            )}
            <Button
              className="WelcomeScreen__button WelcomeScreen__button--login"
              variant="contained"
              onClick={() => this.handleActiveView('login')}
            >
              <FormattedMessage {...messages.login} />
            </Button>
            <Button
              className="WelcomeScreen__button WelcomeScreen__button--signup"
              variant="contained"
              color="primary"
              onClick={() => this.handleActiveView('signup')}
            >
              <FormattedMessage {...messages.signUp} />
            </Button>

            {!onClose && (
              <Button
                className="WelcomeScreen__button WelcomeScreen__button--skip"
                onClick={finishFirstVisit}
                style={{
                  color: '#fff',
                  margin: '1em auto 0 auto',
                  textShadow: '0px 0px 6px black'
                }}
              >
                <FormattedMessage {...messages.skipForNow} />
              </Button>
            )}
          </footer>
          {!isBrandedAuthScreen && (
            <div className="WelcomeScreen__links">
              <Link
                href="https://www.cboard.io/privacy/"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
              >
                <FormattedMessage {...messages.privacy} />
              </Link>
              <Link
                href="https://www.cboard.io/terms-of-use/"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
              >
                <FormattedMessage {...messages.terms} />
              </Link>
            </div>
          )}
        </div>
        <Login
          isDialogOpen={activeView === 'login'}
          onResetPasswordClick={this.onResetPasswordClick}
          onClose={this.resetActiveView}
          dialogWithKeyboardStyle={dialogWithKeyboardStyle}
        />
        <ResetPassword
          isDialogOpen={activeView === 'forgot'}
          onClose={this.resetActiveView}
        />
        <SignUp
          isDialogOpen={activeView === 'signup'}
          onClose={this.resetActiveView}
          dialogWithKeyboardStyle={dialogWithKeyboardStyle}
        />
      </div>
    );
  }
}

const mapDispatchToProps = {
  finishFirstVisit
};

export default connect(
  null,
  mapDispatchToProps
)(injectIntl(withStyles(styles, { withTheme: true })(WelcomeScreen)));

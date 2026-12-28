import React, { Component } from 'react';
import PropTypes from 'prop-types';
import Helmet from 'react-helmet';
import { Route, Switch, Redirect } from 'react-router-dom';
import classNames from 'classnames';

import ChangePassword from '../Account/ChangePassword';
import AuthScreen, { PrivateRoute, RedirectIfLogged } from '../AuthScreen';
import BoardContainer from '../Board';
import PremiumRequiredModal from '../PremiumFeature/PremiumRequiredModal';
import Notifications from '../Notifications';
import NotFound from '../NotFound';
import Settings from '../Settings';
// import WelcomeScreen from '../WelcomeScreen'; // <-- Comentei aqui, pois não vamos usar na raiz agora
import Analytics from '../Analytics';
import './App.css';
import LoginRequiredModal from '../LoggedInFeature/LoginRequiredModal';
import Home from '../Home/Home.component';

export class App extends Component {
  static propTypes = {
    /**
     * App language direction
     */
    dir: PropTypes.string.isRequired,
    /**
     * If 'true', user first visit
     */
    isFirstVisit: PropTypes.bool,
    /**
     * If 'true', user is logged in
     */
    isLogged: PropTypes.bool,
    /**
     * If 'true', user is downloading a new lang
     */
    isDownloadingLang: PropTypes.bool,
    /**
     * App language
     */
    lang: PropTypes.string.isRequired,
    /**
     * If 'true', dark mode is enabled
     */
    dark: PropTypes.bool
  };

  render() {
    const {
      lang,
      dir,
      // isFirstVisit, // <-- Não precisamos mais testar isso para a raiz
      isLogged,
      dark,
      isDownloadingLang
    } = this.props;

    return (
      <div className={classNames('App', { 'is-dark': dark })}>
        <Helmet>
          <html lang={lang} dir={dir} />
        </Helmet>

        <Notifications />
        <Switch>
          <RedirectIfLogged
            component={AuthScreen}
            isLogged={isLogged}
            path="/login-signup"
            to="/"
          />
          <PrivateRoute
            path="/settings"
            component={Settings}
            isLogged={isLogged}
          />
          <PrivateRoute
            path="/analytics"
            component={Analytics}
            isLogged={isLogged}
          />
          <Route path="/reset-password" component={ChangePassword} />
          <PrivateRoute
            path="/board/:id"
            component={BoardContainer}
            isLogged={isLogged}
          />

          {isDownloadingLang && (
            <Route exact path={'/'}>
              <Redirect to={'/settings/language'} />
            </Route>
          )}

          <PrivateRoute exact path="/" component={Home} isLogged={isLogged} />

          <Route component={NotFound} />
        </Switch>
        <PremiumRequiredModal />
        <LoginRequiredModal />
      </div>
    );
  }
}

export default App;

import React from 'react';
import { connect } from 'react-redux';
import VoiceRecorder from './VoiceRecorder.component';
import { isLoggedInUser } from '../../helpers';

const VoiceRecorderContainer = props => <VoiceRecorder {...props} />;

const mapStateToProps = ({ app: { userData } }, ownProps) => ({
  ...ownProps,
  user: isLoggedInUser(userData) ? userData : null
});

export default connect(mapStateToProps)(VoiceRecorderContainer);

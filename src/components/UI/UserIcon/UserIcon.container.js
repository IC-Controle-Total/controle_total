import React from 'react';
import { connect } from 'react-redux';
import UserIcon from './UserIcon.component';
import { isLoggedInUser } from '../../../helpers';

const UserIconContainer = props => <UserIcon {...props} />;

const mapStateToProps = ({ app: { userData } }, ownProps) => ({
  ...ownProps,
  user: isLoggedInUser(userData) ? userData : null
});

export default connect(mapStateToProps)(UserIconContainer);

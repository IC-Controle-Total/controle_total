import React from 'react';
import PropTypes from 'prop-types';
import { intlShape } from 'react-intl';

import DialogContent from '@material-ui/core/DialogContent';

import { DEFAULT_BOARDS } from '../../../../helpers';
import DefaultBoardOption from './DefaultBoardOption';
import { Grid } from '@material-ui/core';

const defaultBoardsEntries = [['advanced', DEFAULT_BOARDS.advanced]];

const DefaultBoardsGallery = ({ onOptionClick, intl }) => {
  return (
    <DialogContent>
      <Grid container spacing={2} alignItems="stretch">
        {defaultBoardsEntries.map(([defaultBoardName, boards]) => {
          //   Always first board is root board?
          if (boards?.length <= 1) return null;
          const rootBoard = boards[0];
          return (
            <Grid item xs={12} key={defaultBoardName}>
              <DefaultBoardOption
                onClick={() => onOptionClick(defaultBoardName)}
                rootBoard={rootBoard}
                intl={intl}
              />
            </Grid>
          );
        })}
      </Grid>
    </DialogContent>
  );
};

DefaultBoardsGallery.propTypes = {
  onOptionClick: PropTypes.func.isRequired,
  intl: intlShape.isRequired
};

export default DefaultBoardsGallery;

import PropTypes from 'prop-types';
import { createActionsFromDefinitions } from '../../actions/lib/actions';

interface AiWorkspaceActionsType {
  togglePanel: () => void;
  resize: (width: number) => void;
  catchUp: (pastedContext: string) => void;
  draftReply: (pastedContext: string, instruction?: string) => void;
  saveSettings: (settings: {
    aiApiBaseUrl?: string;
    aiApiKey?: string;
    aiModel?: string;
  }) => void;
  clearResult: () => void;
}

export const aiWorkspaceActions =
  createActionsFromDefinitions<AiWorkspaceActionsType>(
    {
      togglePanel: {},
      resize: {
        width: PropTypes.number.isRequired,
      },
      catchUp: {
        pastedContext: PropTypes.string,
      },
      draftReply: {
        pastedContext: PropTypes.string,
        instruction: PropTypes.string,
      },
      saveSettings: {
        settings: PropTypes.object.isRequired,
      },
      clearResult: {},
    },
    PropTypes.checkPropTypes,
  );

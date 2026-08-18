import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import localStorage from 'mobx-localstorage';
import type { Actions } from '../../actions/lib/actions';
import {
  AI_PANEL_MIN_WIDTH,
  DEFAULT_AI_API_BASE_URL,
  DEFAULT_AI_MODEL,
  DEFAULT_AI_PANEL_WIDTH,
} from '../../config';
import { ifUndefined } from '../../jsUtils';
import { createActionBindings } from '../utils/ActionBinding';
import FeatureStore from '../utils/FeatureStore';
import { aiWorkspaceActions } from './actions';
import {
  buildCatchUpMessages,
  buildDraftReplyMessages,
  snapshotServices,
} from './context';
import { createChatCompletion } from './openaiClient';

const debug = require('../../preload-safe-debug')(
  'Ferdium:feature:aiWorkspace:store',
);

export default class AiWorkspaceStore extends FeatureStore {
  @observable stores: any = null;

  @observable isFeatureActive = false;

  @observable isRunning = false;

  @observable lastResult = '';

  @observable lastError = '';

  @observable lastMode: 'catchUp' | 'draft' | '' = '';

  actions: Actions | undefined;

  constructor() {
    super();
    makeObservable(this);
  }

  @computed get width() {
    const width = ifUndefined<number>(
      this.panelSettings.width,
      DEFAULT_AI_PANEL_WIDTH,
    );
    return width < AI_PANEL_MIN_WIDTH ? AI_PANEL_MIN_WIDTH : width;
  }

  @computed get isPanelVisible() {
    return ifUndefined<boolean>(this.panelSettings.isPanelVisible, false);
  }

  @computed get panelSettings() {
    return localStorage.getItem('aiWorkspace') || {};
  }

  @computed get config() {
    const app = this.stores?.settings?.app || {};
    return {
      baseUrl: ifUndefined<string>(app.aiApiBaseUrl, DEFAULT_AI_API_BASE_URL),
      apiKey: ifUndefined<string>(app.aiApiKey, ''),
      model: ifUndefined<string>(app.aiModel, DEFAULT_AI_MODEL),
    };
  }

  @computed get hasApiKey() {
    return Boolean(this.config.apiKey.trim());
  }

  @action start(stores, actions) {
    debug('AiWorkspaceStore::start');
    this.stores = stores;
    this.actions = actions;

    this._registerActions(
      createActionBindings([
        [aiWorkspaceActions.togglePanel, this._togglePanel],
        [aiWorkspaceActions.resize, this._resize],
        [aiWorkspaceActions.catchUp, this._catchUp],
        [aiWorkspaceActions.draftReply, this._draftReply],
        [aiWorkspaceActions.saveSettings, this._saveSettings],
        [aiWorkspaceActions.clearResult, this._clearResult],
      ]),
    );

    this.isFeatureActive = true;
  }

  @action stop() {
    super.stop();
    this.isFeatureActive = false;
  }

  _updatePanelSettings = changes => {
    localStorage.setItem('aiWorkspace', {
      ...this.panelSettings,
      ...changes,
    });
  };

  @action _togglePanel = () => {
    this._updatePanelSettings({
      isPanelVisible: !this.isPanelVisible,
    });
  };

  @action _resize = ({ width }: { width: number }) => {
    this._updatePanelSettings({ width });
  };

  @action _clearResult = () => {
    this.lastResult = '';
    this.lastError = '';
    this.lastMode = '';
  };

  @action _saveSettings = ({
    settings,
  }: {
    settings: {
      aiApiBaseUrl?: string;
      aiApiKey?: string;
      aiModel?: string;
    };
  }) => {
    if (!this.actions) {
      return;
    }
    this.actions.settings.update({
      type: 'app',
      data: settings,
    });
  };

  _serviceSnapshots() {
    const all = this.stores?.services?.all;
    return snapshotServices(Array.isArray(all) ? all : []);
  }

  async _run(mode: 'catchUp' | 'draft', messages) {
    if (this.isRunning) {
      return;
    }

    runInAction(() => {
      this.isRunning = true;
      this.lastError = '';
      this.lastMode = mode;
    });

    try {
      const text = await createChatCompletion(this.config, messages);
      runInAction(() => {
        this.lastResult = text;
      });
    } catch (error) {
      runInAction(() => {
        this.lastError =
          error instanceof Error ? error.message : String(error);
        this.lastResult = '';
      });
    } finally {
      runInAction(() => {
        this.isRunning = false;
      });
    }
  }

  _catchUp = ({ pastedContext }: { pastedContext?: string } = {}) => {
    return this._run(
      'catchUp',
      buildCatchUpMessages({
        services: this._serviceSnapshots(),
        pastedContext: pastedContext || '',
      }),
    );
  };

  _draftReply = ({
    pastedContext,
    instruction,
  }: {
    pastedContext?: string;
    instruction?: string;
  } = {}) => {
    return this._run(
      'draft',
      buildDraftReplyMessages({
        services: this._serviceSnapshots(),
        pastedContext: pastedContext || '',
        instruction,
      }),
    );
  };
}

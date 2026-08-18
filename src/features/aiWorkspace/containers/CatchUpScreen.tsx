import { inject, observer } from 'mobx-react';
import { Component, type ReactElement } from 'react';
import ErrorBoundary from '../../../components/util/ErrorBoundary';
import type { RealStores } from '../../../stores';
import { aiWorkspaceStore } from '..';
import { aiWorkspaceActions } from '../actions';
import CatchUpPanel from '../components/CatchUpPanel';
import { snapshotServices } from '../context';

interface IProps {
  stores?: RealStores;
}

@inject('stores', 'actions')
@observer
class CatchUpScreen extends Component<IProps> {
  render(): ReactElement | null {
    if (!aiWorkspaceStore.isFeatureActive) {
      return null;
    }

    const { baseUrl, apiKey, model } = aiWorkspaceStore.config;
    const services = snapshotServices(this.props.stores?.services?.all || []);

    return (
      <ErrorBoundary>
        <CatchUpPanel
          isVisible={aiWorkspaceStore.isPanelVisible}
          width={aiWorkspaceStore.width}
          isRunning={aiWorkspaceStore.isRunning}
          lastResult={aiWorkspaceStore.lastResult}
          lastError={aiWorkspaceStore.lastError}
          hasApiKey={aiWorkspaceStore.hasApiKey}
          services={services}
          baseUrl={baseUrl}
          apiKey={apiKey}
          model={model}
          onClose={() => aiWorkspaceActions.togglePanel()}
          onResize={width => aiWorkspaceActions.resize({ width })}
          onCatchUp={pastedContext =>
            aiWorkspaceActions.catchUp({ pastedContext })
          }
          onDraftReply={(pastedContext, instruction) =>
            aiWorkspaceActions.draftReply({ pastedContext, instruction })
          }
          onSaveSettings={settings =>
            aiWorkspaceActions.saveSettings({ settings })
          }
        />
      </ErrorBoundary>
    );
  }
}

export default CatchUpScreen;

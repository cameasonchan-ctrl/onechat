import AiWorkspaceStore from './store';

export const aiWorkspaceStore = new AiWorkspaceStore();

export default function initAiWorkspace(
  stores: { aiWorkspace?: any },
  actions: any,
) {
  // eslint-disable-next-line no-param-reassign
  stores.aiWorkspace = aiWorkspaceStore;
  aiWorkspaceStore.start(stores, actions);
}

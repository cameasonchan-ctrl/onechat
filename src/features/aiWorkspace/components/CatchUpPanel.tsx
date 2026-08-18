import { mdiClose, mdiCreation } from '@mdi/js';
import MdiIcon from '@mdi/react';
import { observer } from 'mobx-react';
import {
  Component,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  createRef,
} from 'react';
import {
  type WrappedComponentProps,
  defineMessages,
  injectIntl,
} from 'react-intl';
import withStyles, { type WithStylesProps } from 'react-jss';
import Button from '../../../components/ui/button';
import { AI_PANEL_MIN_WIDTH } from '../../../config';
import type { ServiceSnapshot } from '../context';

const messages = defineMessages({
  title: {
    id: 'aiWorkspace.panel.title',
    defaultMessage: 'Catch me up',
  },
  subtitle: {
    id: 'aiWorkspace.panel.subtitle',
    defaultMessage: 'OneChat assistant',
  },
  honestNote: {
    id: 'aiWorkspace.panel.honestNote',
    defaultMessage:
      'OneChat cannot read WhatsApp, Slack, or other webview contents. Paste or type the messages you want summarized or answered. Unread counts below come from the desktop app only.',
  },
  noServices: {
    id: 'aiWorkspace.panel.noServices',
    defaultMessage: 'No services added yet.',
  },
  contextLabel: {
    id: 'aiWorkspace.panel.contextLabel',
    defaultMessage: 'Paste messages or selected text',
  },
  contextPlaceholder: {
    id: 'aiWorkspace.panel.contextPlaceholder',
    defaultMessage:
      'Paste the thread, notification, or notes you want help with…',
  },
  instructionLabel: {
    id: 'aiWorkspace.panel.instructionLabel',
    defaultMessage: 'Optional tone for a draft reply',
  },
  instructionPlaceholder: {
    id: 'aiWorkspace.panel.instructionPlaceholder',
    defaultMessage: 'e.g. short and friendly, in English',
  },
  catchUp: {
    id: 'aiWorkspace.panel.catchUp',
    defaultMessage: 'Catch me up',
  },
  draftReply: {
    id: 'aiWorkspace.panel.draftReply',
    defaultMessage: 'Draft a reply',
  },
  settingsTitle: {
    id: 'aiWorkspace.panel.settingsTitle',
    defaultMessage: 'AI settings (stored only on this machine)',
  },
  baseUrl: {
    id: 'aiWorkspace.panel.baseUrl',
    defaultMessage: 'OpenAI-compatible base URL',
  },
  apiKey: {
    id: 'aiWorkspace.panel.apiKey',
    defaultMessage: 'API key',
  },
  model: {
    id: 'aiWorkspace.panel.model',
    defaultMessage: 'Model',
  },
  saveSettings: {
    id: 'aiWorkspace.panel.saveSettings',
    defaultMessage: 'Save settings',
  },
  missingKey: {
    id: 'aiWorkspace.panel.missingKey',
    defaultMessage:
      'Add an API key below before running Catch me up or Draft a reply.',
  },
  resultLabel: {
    id: 'aiWorkspace.panel.resultLabel',
    defaultMessage: 'Assistant',
  },
  close: {
    id: 'aiWorkspace.panel.close',
    defaultMessage: 'Close assistant',
  },
  unread: {
    id: 'aiWorkspace.panel.unread',
    defaultMessage: '{direct} direct / {indirect} indirect',
  },
});

const styles = (theme: any) => ({
  root: {
    background: theme.colorBackground,
    position: 'relative',
    borderLeft: [1, 'solid', theme.todos?.todosLayer?.borderLeftColor || '#ddd'],
    zIndex: 300,
    display: 'flex',
    flexDirection: 'column',
    minWidth: AI_PANEL_MIN_WIDTH,
    transform: ({ isVisible, width }: { isVisible: boolean; width: number }) =>
      `translateX(${isVisible ? 0 : width}px)`,
  },
  hidden: {
    borderLeftWidth: 0,
    pointerEvents: 'none',
  },
  resizeHandler: {
    position: 'absolute',
    left: 0,
    marginLeft: -5,
    width: 10,
    zIndex: 400,
    cursor: 'col-resize',
    top: 0,
    bottom: 0,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottom: [1, 'solid', theme.inputBorder || '#ddd'],
    gap: 8,
  },
  headerText: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: 700,
    margin: 0,
  },
  subtitle: {
    fontSize: 11,
    opacity: 0.7,
    margin: 0,
  },
  closeButton: {
    background: 'none',
    border: 0,
    cursor: 'pointer',
    color: 'inherit',
    padding: 4,
  },
  body: {
    flex: 1,
    overflowY: 'auto',
    padding: 14,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  note: {
    fontSize: 12,
    lineHeight: 1.4,
    opacity: 0.85,
    margin: 0,
  },
  serviceList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  serviceRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
    fontSize: 12,
  },
  serviceName: {
    fontWeight: 600,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  muted: {
    opacity: 0.55,
  },
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    marginBottom: 4,
  },
  textarea: {
    width: '100%',
    minHeight: 110,
    resize: 'vertical',
    font: 'inherit',
    padding: 8,
    borderRadius: 6,
    border: [1, 'solid', theme.inputBorder || '#ccc'],
    background: theme.inputBackground || 'transparent',
    color: 'inherit',
  },
  input: {
    width: '100%',
    font: 'inherit',
    padding: '6px 8px',
    borderRadius: 6,
    border: [1, 'solid', theme.inputBorder || '#ccc'],
    background: theme.inputBackground || 'transparent',
    color: 'inherit',
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  result: {
    whiteSpace: 'pre-wrap',
    fontSize: 13,
    lineHeight: 1.45,
    margin: 0,
  },
  error: {
    color: theme.brandDanger || '#c0392b',
    fontSize: 13,
    margin: 0,
    whiteSpace: 'pre-wrap',
  },
  settings: {
    borderTop: [1, 'solid', theme.inputBorder || '#ddd'],
    paddingTop: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
});

interface IProps extends WrappedComponentProps, WithStylesProps<typeof styles> {
  isVisible: boolean;
  width: number;
  isRunning: boolean;
  lastResult: string;
  lastError: string;
  hasApiKey: boolean;
  services: ServiceSnapshot[];
  baseUrl: string;
  apiKey: string;
  model: string;
  onClose: () => void;
  onResize: (width: number) => void;
  onCatchUp: (pastedContext: string) => void;
  onDraftReply: (pastedContext: string, instruction: string) => void;
  onSaveSettings: (settings: {
    aiApiBaseUrl: string;
    aiApiKey: string;
    aiModel: string;
  }) => void;
}

interface IState {
  pastedContext: string;
  instruction: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  isDragging: boolean;
  dragWidth: number;
}

@observer
class CatchUpPanel extends Component<IProps, IState> {
  private node = createRef<HTMLDivElement>();

  constructor(props: IProps) {
    super(props);
    this.state = {
      pastedContext: '',
      instruction: '',
      baseUrl: props.baseUrl,
      apiKey: props.apiKey,
      model: props.model,
      isDragging: false,
      dragWidth: props.width,
    };
  }

  componentDidUpdate(prevProps: IProps): void {
    if (
      prevProps.baseUrl !== this.props.baseUrl ||
      prevProps.apiKey !== this.props.apiKey ||
      prevProps.model !== this.props.model
    ) {
      this.setState({
        baseUrl: this.props.baseUrl,
        apiKey: this.props.apiKey,
        model: this.props.model,
      });
    }
  }

  startResize = (event: ReactMouseEvent<HTMLDivElement>): void => {
    event.preventDefault();
    this.setState({ isDragging: true, dragWidth: this.props.width });
    document.addEventListener('mousemove', this.onDrag);
    document.addEventListener('mouseup', this.stopResize);
  };

  onDrag = (event: MouseEvent): void => {
    if (!this.node.current) {
      return;
    }
    const bounds = this.node.current.getBoundingClientRect();
    const nextWidth = Math.max(
      AI_PANEL_MIN_WIDTH,
      bounds.right - event.clientX,
    );
    this.setState({ dragWidth: nextWidth });
  };

  stopResize = (): void => {
    document.removeEventListener('mousemove', this.onDrag);
    document.removeEventListener('mouseup', this.stopResize);
    if (this.state.isDragging) {
      this.props.onResize(this.state.dragWidth);
    }
    this.setState({ isDragging: false });
  };

  render(): ReactElement {
    const {
      classes,
      isVisible,
      intl,
      isRunning,
      lastResult,
      lastError,
      hasApiKey,
      services,
      onClose,
      onCatchUp,
      onDraftReply,
      onSaveSettings,
    } = this.props;
    const width = this.state.isDragging ? this.state.dragWidth : this.props.width;

    return (
      <div
        ref={this.node}
        className={`${classes.root}${isVisible ? '' : ` ${classes.hidden}`}`}
        style={{ width }}
      >
        <div
          className={classes.resizeHandler}
          onMouseDown={this.startResize}
        />
        <div className={classes.header}>
          <div className={classes.headerText}>
            <p className={classes.title}>
              <MdiIcon path={mdiCreation} size={0.8} />{' '}
              {intl.formatMessage(messages.title)}
            </p>
            <p className={classes.subtitle}>
              {intl.formatMessage(messages.subtitle)}
            </p>
          </div>
          <button
            type="button"
            className={classes.closeButton}
            onClick={onClose}
            aria-label={intl.formatMessage(messages.close)}
          >
            <MdiIcon path={mdiClose} size={0.9} />
          </button>
        </div>
        <div className={classes.body}>
          <p className={classes.note}>
            {intl.formatMessage(messages.honestNote)}
          </p>
          {services.length === 0 ? (
            <p className={classes.note}>
              {intl.formatMessage(messages.noServices)}
            </p>
          ) : (
            <ul className={classes.serviceList}>
              {services.map(service => (
                <li
                  key={`${service.name}-${service.recipeId || 'custom'}`}
                  className={`${classes.serviceRow}${
                    service.isEnabled ? '' : ` ${classes.muted}`
                  }`}
                >
                  <span className={classes.serviceName}>{service.name}</span>
                  <span>
                    {intl.formatMessage(messages.unread, {
                      direct: service.unreadDirect,
                      indirect: service.unreadIndirect,
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div>
            <label className={classes.label} htmlFor="onechat-ai-context">
              {intl.formatMessage(messages.contextLabel)}
            </label>
            <textarea
              id="onechat-ai-context"
              className={classes.textarea}
              value={this.state.pastedContext}
              placeholder={intl.formatMessage(messages.contextPlaceholder)}
              onChange={event =>
                this.setState({ pastedContext: event.target.value })
              }
            />
          </div>
          <div>
            <label className={classes.label} htmlFor="onechat-ai-instruction">
              {intl.formatMessage(messages.instructionLabel)}
            </label>
            <input
              id="onechat-ai-instruction"
              className={classes.input}
              value={this.state.instruction}
              placeholder={intl.formatMessage(messages.instructionPlaceholder)}
              onChange={event =>
                this.setState({ instruction: event.target.value })
              }
            />
          </div>
          {!hasApiKey && (
            <p className={classes.error}>
              {intl.formatMessage(messages.missingKey)}
            </p>
          )}
          <div className={classes.actions}>
            <Button
              label={intl.formatMessage(messages.catchUp)}
              buttonType="primary"
              busy={isRunning}
              disabled={isRunning || !hasApiKey}
              onClick={() => onCatchUp(this.state.pastedContext)}
            />
            <Button
              label={intl.formatMessage(messages.draftReply)}
              buttonType="secondary"
              busy={isRunning}
              disabled={isRunning || !hasApiKey}
              onClick={() =>
                onDraftReply(this.state.pastedContext, this.state.instruction)
              }
            />
          </div>
          {lastError ? <p className={classes.error}>{lastError}</p> : null}
          {lastResult ? (
            <div>
              <span className={classes.label}>
                {intl.formatMessage(messages.resultLabel)}
              </span>
              <p className={classes.result}>{lastResult}</p>
            </div>
          ) : null}
          <div className={classes.settings}>
            <span className={classes.label}>
              {intl.formatMessage(messages.settingsTitle)}
            </span>
            <label className={classes.label} htmlFor="onechat-ai-baseurl">
              {intl.formatMessage(messages.baseUrl)}
            </label>
            <input
              id="onechat-ai-baseurl"
              className={classes.input}
              value={this.state.baseUrl}
              onChange={event => this.setState({ baseUrl: event.target.value })}
            />
            <label className={classes.label} htmlFor="onechat-ai-key">
              {intl.formatMessage(messages.apiKey)}
            </label>
            <input
              id="onechat-ai-key"
              className={classes.input}
              type="password"
              autoComplete="off"
              value={this.state.apiKey}
              onChange={event => this.setState({ apiKey: event.target.value })}
            />
            <label className={classes.label} htmlFor="onechat-ai-model">
              {intl.formatMessage(messages.model)}
            </label>
            <input
              id="onechat-ai-model"
              className={classes.input}
              value={this.state.model}
              onChange={event => this.setState({ model: event.target.value })}
            />
            <Button
              label={intl.formatMessage(messages.saveSettings)}
              buttonType="secondary"
              onClick={() =>
                onSaveSettings({
                  aiApiBaseUrl: this.state.baseUrl,
                  aiApiKey: this.state.apiKey,
                  aiModel: this.state.model,
                })
              }
            />
          </div>
        </div>
      </div>
    );
  }
}

export default injectIntl(
  withStyles(styles, { injectTheme: true })(CatchUpPanel),
);

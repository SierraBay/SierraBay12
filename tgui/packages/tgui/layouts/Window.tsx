/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

import {
  ComponentProps,
  PropsWithChildren,
  ReactNode,
  useEffect,
  useLayoutEffect,
} from 'react';
import { Box } from 'tgui-core/components';
import { UI_DISABLED, UI_INTERACTIVE } from 'tgui-core/constants';
import { BooleanLike, classes } from 'tgui-core/react';
import { decodeHtmlEntities } from 'tgui-core/string';

import { backendSuspendStart, globalStore, useBackend } from '../backend';
import { useDebug } from '../debug';
import {
  dragStartHandler,
  recallWindowGeometry,
  resizeStartHandler,
  setWindowKey,
} from '../drag';
import { createLogger } from '../logging';
import { Layout } from './Layout';
import { TitleBar } from './TitleBar';

const logger = createLogger('Window');
const DEFAULT_SIZE: [number, number] = [400, 600];

type Props = Partial<{
  buttons: ReactNode;
  canClose: BooleanLike;
  height: number;
  theme: string;
  title: string;
  width: number;
}> &
  PropsWithChildren;

export const Window = (props: Props) => {
  const {
    canClose = true,
    theme,
    title,
    children,
    buttons,
    width,
    height,
  } = props;

  const { config, suspended, suspending } = useBackend();
  const { debugLayout = false } = useDebug();
  useLayoutEffect(() => {
    if (!suspended && !suspending) {
      Byond.winset(Byond.windowId, { 'is-visible': false });
    }
  }, [config.ref, suspended]);

  const { window: windowConfig } = config;
  useEffect(() => {
    if (suspended || suspending) {
      return;
    }

    let active = true;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    const isCurrent = () => {
      const current = useBackend();
      return (
        active &&
        !current.suspended &&
        !current.suspending &&
        current.config.ref === config.ref
      );
    };
    const options = {
      ...windowConfig,
      size: windowConfig?.size ?? DEFAULT_SIZE,
    };
    if (width && height) {
      options.size = [width, height];
    }
    if (windowConfig?.key) {
      setWindowKey(windowConfig.key);
    }
    Byond.winset(Byond.windowId, { 'can-close': Boolean(canClose) });
    void recallWindowGeometry(options, isCurrent).then(() => {
      if (isCurrent()) {
        showTimer = setTimeout(() => {
          if (isCurrent()) {
            Byond.winset(Byond.windowId, { 'is-visible': true });
          }
        });
      }
    });
    return () => {
      active = false;
      clearTimeout(showTimer);
    };
  }, [
    config.ref,
    windowConfig?.key,
    windowConfig?.scale,
    canClose,
    width,
    height,
    suspended,
    suspending,
  ]);

  const dispatch = globalStore.dispatch;
  const fancy = config.window?.fancy;

  // Determine when to show dimmer
  const showDimmer =
    config.user &&
    (config.user.observer
      ? config.status < UI_DISABLED
      : config.status < UI_INTERACTIVE);

  return suspended ? null : (
    <Layout className="Window" theme={theme}>
      <TitleBar
        title={title || decodeHtmlEntities(config.title)}
        status={config.status}
        fancy={fancy}
        onDragStart={dragStartHandler}
        onClose={() => {
          logger.log('pressed close');
          dispatch(backendSuspendStart());
        }}
        canClose={canClose}
      >
        {buttons}
      </TitleBar>
      <div className={classes(['Window__rest', debugLayout && 'debug-layout'])}>
        {!suspended && children}
        {showDimmer && <div className="Window__dimmer" />}
      </div>
      {!!fancy && (
        <>
          <div
            className="Window__resizeHandle__e"
            onPointerDown={resizeStartHandler(1, 0)}
          />
          <div
            className="Window__resizeHandle__s"
            onPointerDown={resizeStartHandler(0, 1)}
          />
          <div
            className="Window__resizeHandle__se"
            onPointerDown={resizeStartHandler(1, 1)}
          />
        </>
      )}
    </Layout>
  );
};

type ContentProps = Partial<{
  className: string;
  fitted: boolean;
  scrollable: boolean;
  vertical: boolean;
}> &
  ComponentProps<typeof Box> &
  PropsWithChildren;

const WindowContent = (props: ContentProps) => {
  const { className, fitted, children, ...rest } = props;

  return (
    <Layout.Content
      className={classes(['Window__content', className])}
      {...rest}
    >
      {(fitted && children) || (
        <div className="Window__contentPadding">{children}</div>
      )}
    </Layout.Content>
  );
};

Window.Content = WindowContent;

/**
 * @file
 * @copyright 2020 Aleksej Komarov
 * @license MIT
 */

// Themes
import './styles/main.scss';
import './styles/themes/light.scss';
import './styles/themes/ntos.scss';
import './styles/themes/syndicate.scss';
import './styles/themes/paradise.scss';

import { perf } from 'common/perf';
import { combineReducers } from 'common/redux';
import { setupHotReloading } from 'tgui-dev-server/link/client.cjs';
import { setupGlobalEvents } from 'tgui/events';
import { captureExternalLinks } from 'tgui/links';
import { createRenderer } from 'tgui/renderer';
import { configureStore, StoreProvider } from 'tgui/store';
import { audioMiddleware, audioReducer } from './audio';
import { chatMiddleware, chatReducer } from './chat';
import { gameMiddleware, gameReducer } from './game';
import { setupPanelFocusHacks } from './panelFocus';
import { pingMiddleware, pingReducer } from './ping';
import { settingsMiddleware, settingsReducer } from './settings';
import { telemetryMiddleware } from './telemetry';

perf.mark('inception', window.performance?.timing?.navigationStart);
perf.mark('init');

const store = configureStore({
  reducer: combineReducers({
    audio: audioReducer,
    chat: chatReducer,
    game: gameReducer,
    ping: pingReducer,
    settings: settingsReducer,
  }),
  middleware: {
    pre: [
      chatMiddleware,
      pingMiddleware,
      telemetryMiddleware,
      settingsMiddleware,
      audioMiddleware,
      gameMiddleware,
    ],
  },
});

const renderApp = createRenderer(() => {
  const { Panel } = require('./Panel');
  return (
    <StoreProvider store={store}>
      <Panel />
    </StoreProvider>
  );
});

const setupApp = () => {
  // Delay setup
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupApp);
    return;
  }

  setupGlobalEvents({
    ignoreWindowFocus: true,
  });
  setupPanelFocusHacks();
  captureExternalLinks();

  // Re-render UI on store updates
  store.subscribe(renderApp);

  // Dispatch incoming messages as store actions
  Byond.subscribe((type, payload) => store.dispatch({ type, payload }));

  // Switch to browseroutput via SierraBay12's BYOND 516 pane selector,
  // falling back to direct visibility toggles on legacy skins.
  Byond.winget('legacy_output_selector', 'type')
    .then((type) => {
      if (type) {
        Byond.winset('legacy_output_selector', {
          left: 'output_browser',
        });
      } else {
        Byond.winset('output', {
          'is-visible': false,
          'is-disabled': true,
        });
        Byond.winset('browseroutput', {
          'is-visible': true,
          'is-disabled': false,
          pos: '0x0',
          size: '0x0',
        });
        Byond.winget('output').then((output) => {
          Byond.winset('browseroutput', {
            size: output.size,
          });
        });
      }
    })
    .catch(() => {
      Byond.winset('legacy_output_selector', {
        left: 'output_browser',
      });
    });

  // Enable hot module reloading
  if (module.hot) {
    setupHotReloading();
    module.hot.accept(
      [
        './audio',
        './chat',
        './game',
        './Notifications',
        './Panel',
        './ping',
        './settings',
        './telemetry',
      ],
      () => {
        renderApp();
      }
    );
  }
};

setupApp();

import { scenarios } from './scenarios';

// Enumerate the same file layouts as the router without loading modules here.
const interfaceFiles = require.context(
  '../packages/tgui/interfaces',
  true,
  /^\.\/[^/]+(?:\/index)?\.[jt]sx$/,
  'weak'
);
const interfaces = Array.from(
  new Set(
    interfaceFiles
      .keys()
      .map((file) => file.replace(/^\.\/|(?:\/index)?\.[jt]sx$/g, ''))
  )
).sort((a, b) => a.localeCompare(b));

const origin = location.origin;
const params = new URLSearchParams(location.search);
const requestedInterface = params.get('interface');
const requestedScenario = params.get('scenario');
const selection = interfaces.includes(requestedInterface)
  ? 'interface:' + requestedInterface
  : 'scenario:' +
    (Object.hasOwn(scenarios, requestedScenario)
      ? requestedScenario
      : Object.keys(scenarios)[0]);
const storageKey = (name) => 'tgui-preview:payload:' + name;
const defaultPayload = '{\n  "data": {}\n}';

const getPreview = (value) => {
  const [kind, name] = value.split(':');
  if (kind === 'scenario') {
    return { kind, name, ...scenarios[name] };
  }
  return {
    kind,
    name,
    interface: name,
    label: name,
    hint: 'Enter test data if this interface needs it. Actions appear in the log.',
    size: [520, 600],
    createSession: () => ({
      initial: JSON.parse(
        sessionStorage.getItem(storageKey(name)) ?? defaultPayload
      ),
      act: () => undefined,
    }),
  };
};

const validatePayload = (text) => {
  const payload = JSON.parse(text);
  const isRecord = (value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value);
  if (!isRecord(payload)) {
    throw new Error('The initial update must be a JSON object.');
  }
  for (const field of ['data', 'static_data', 'config']) {
    if (Object.hasOwn(payload, field) && !isRecord(payload[field])) {
      throw new Error(field + ' must be a JSON object.');
    }
  }
  return payload;
};

const setupShell = () => {
  const select = document.getElementById('previews');
  const reset = document.getElementById('reset');
  const hint = document.getElementById('hint');
  const viewport = document.getElementById('viewport');
  const messages = document.getElementById('messages');
  const form = document.getElementById('payload-form');
  const payloadInput = document.getElementById('payload');
  const payloadError = document.getElementById('payload-error');
  let frame;

  const openPreview = () => {
    const preview = getPreview(select.value);
    const query = new URLSearchParams({ [preview.kind]: preview.name });
    const url = new URL(location.href);
    url.search = query;
    history.replaceState(null, '', url);
    hint.textContent = preview.hint;
    form.hidden = preview.kind !== 'interface';
    payloadInput.value =
      sessionStorage.getItem(storageKey(preview.name)) ?? defaultPayload;
    payloadError.textContent = '';
    messages.replaceChildren();
    frame = document.createElement('iframe');
    frame.title = preview.label;
    [frame.width, frame.height] = preview.size;
    frame.src = '/window?' + query;
    viewport.replaceChildren(frame);
  };

  const interfaceOptions = document.createElement('optgroup');
  interfaceOptions.label = 'Interfaces';
  for (const name of interfaces) {
    interfaceOptions.append(new Option(name, 'interface:' + name));
  }
  const scenarioOptions = document.createElement('optgroup');
  scenarioOptions.label = 'Scenarios';
  for (const [id, scenario] of Object.entries(scenarios)) {
    scenarioOptions.append(new Option(scenario.label, 'scenario:' + id));
  }
  select.append(interfaceOptions, scenarioOptions);

  form.onsubmit = (event) => {
    event.preventDefault();
    try {
      const { name } = getPreview(select.value);
      const payload = validatePayload(payloadInput.value);
      sessionStorage.setItem(
        storageKey(name),
        JSON.stringify(payload, null, 2)
      );
      openPreview();
    } catch (error) {
      payloadError.textContent = error.message;
    }
  };

  window.addEventListener('message', (event) => {
    if (event.origin !== origin || event.source !== frame?.contentWindow) {
      return;
    }
    const { direction, type, payload } = event.data;
    const entry = document.createElement('li');
    entry.textContent = `${direction} ${type}`;
    if (payload !== undefined) {
      const details = document.createElement('pre');
      details.textContent = JSON.stringify(payload, null, 2);
      entry.append(details);
    }
    messages.prepend(entry);
    if (messages.childElementCount > 50) {
      messages.lastElementChild.remove();
    }
  });

  select.value = selection;
  select.onchange = openPreview;
  reset.onclick = openPreview;
  select.disabled = reset.disabled = hint.hidden = false;
  document.getElementById('workspace').hidden = false;
  openPreview();
};

const setupBridge = () => {
  const preview = getPreview(selection);
  const session = preview.createSession();
  const pending = new Map();
  const log = (direction, type, payload) => {
    window.parent.postMessage({ direction, type, payload }, origin);
  };
  const receive = (type, payload) => {
    log('←', type, payload);
    // A response arrives after the client has finished sending the message.
    queueMicrotask(() => Byond.injectMessage(type, payload));
  };
  const act = (type, payload) => {
    log('→', type, payload);
    const update = session.act(type.slice(4), payload);
    if (update) {
      receive('update', update);
    } else {
      log('←', 'No simulated update');
    }
  };

  Byond.winget = async (id, property) => (property === 'pos' ? '0,0' : '');
  Byond.topic = ({ type, payload: json }) => {
    if (typeof type !== 'string') {
      return;
    }
    const payload = json === undefined ? undefined : Byond.parseJson(json);
    if (type === 'ready') {
      const { config, ...initial } = session.initial;
      receive('update', {
        ...initial,
        config: {
          title: preview.interface,
          status: 2,
          client: { ckey: 'preview' },
          user: { name: 'Preview Crew', observer: false },
          ...config,
          interface: preview.interface,
          window: {
            key: selection,
            fancy: true,
            size: preview.size,
            ...config?.window,
          },
        },
      });
    } else if (type === 'suspend') {
      receive('suspend');
    } else if (type.startsWith('act/')) {
      act(type, payload);
    } else if (type === 'oversizedPayloadRequest') {
      const { id, type: action, chunkCount } = payload;
      pending.set(id, { action, chunkCount, chunks: [] });
      receive('oversizePayloadResponse', { id, allow: true });
    } else if (type === 'payloadChunk') {
      const { id, index, chunk } = payload;
      const request = pending.get(id);
      const allow = request?.chunks.length === index;
      receive('acknowlegePayloadChunk', { id, index, allow });
      if (allow) {
        request.chunks.push(chunk);
        if (request.chunks.length === request.chunkCount) {
          pending.delete(id);
          act(request.action, Byond.parseJson(request.chunks.join('')));
        }
      }
    }
  };
};

if (location.pathname === '/window') {
  setupBridge();
} else {
  setupShell();
}

import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosCrewMonitor,
  NtosCrewMonitorData,
} from '../interfaces/NtosCrewMonitor';

let mockData: NtosCrewMonitorData;
const mockAct = jest.fn();

jest.mock('../backend', () => ({
  useBackend: () => ({ data: mockData, act: mockAct }),
}));

jest.mock('../layouts/Window', () => {
  const Window = ({ children, theme }) => (
    <div data-theme={theme}>{children}</div>
  );
  Window.Content = ({ children }) => <div>{children}</div>;
  return { Window };
});

const binary = {
  ref: 'binary',
  name: 'Crewmate',
  assignment: 'Passenger',
  rank: 'Passenger',
  sensor_type: 1,
  alert: 1 as const,
  area: '',
  x: -1,
  y: -1,
  z: -1,
};

const tracking = {
  ...binary,
  ref: 'tracking',
  name: '<b>Alex &amp; Robin</b>',
  assignment: 'Medical Technician',
  rank: 'Medical Technician',
  sensor_type: 3,
  area: 'Sickbay',
  x: 17,
  y: 32,
  z: 2,
  pulse: 76,
  true_pulse: 2,
  pressure: '115/75',
  oxygenation: 'low',
  bodytemp: 36.5,
};

describe('NtosCrewMonitor', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = () => act(() => root.render(<NtosCrewMonitor />));
  const click = (label: string) => {
    const button = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find(
      (element) =>
        element.textContent === label ||
        element.getAttribute('aria-label') === label,
    );
    expect(button).toBeDefined();
    act(() => button?.click());
  };

  beforeEach(() => {
    mockAct.mockClear();
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_hasheader: false,
      host_z: 2,
      decks: [
        { z: 1, number: 4, image: 'sierra-1.png' },
        { z: 2, number: 3, image: 'sierra-2.png' },
        { z: 3, number: 2, image: 'sierra-3.png' },
        { z: 4, number: 1, image: null },
      ],
      is_ai: true,
      crewmembers: [binary, tracking],
    };
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('renders sensor tiers and only tracks location signals as an AI', () => {
    render();

    expect(
      container.querySelector('[data-theme="ntos_terminal"]'),
    ).not.toBeNull();
    expect(container.textContent).toContain('Medical issue detected');
    expect(container.textContent).toContain('Alex & Robin');
    expect(container.textContent).toContain('76 bpm');
    expect(container.textContent).toContain('115/75 (low oxygenation)');
    expect(container.textContent).toContain('36.5 °C');
    expect(container.textContent).toContain('Sickbay, Deck 3 (17, 32)');

    const buttons = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).filter((element) => element.textContent === 'Track');
    expect(buttons).toHaveLength(2);
    act(() => buttons[0].click());
    expect(mockAct).not.toHaveBeenCalled();
    act(() => buttons[1].click());
    expect(mockAct).toHaveBeenCalledWith('track', { ref: 'tracking' });

    mockData.is_ai = false;
    render();
    expect(container.textContent).not.toMatch(/\bTrack\b/);
  });

  test('shows synthetic charge and withholds location from vital-only sensors', () => {
    mockData.crewmembers = [
      {
        ...binary,
        sensor_type: 2,
        pulse: 'N/A',
        charge: 0,
        charge_span: 'bad',
      },
    ];
    render();

    expect(container.textContent).toContain('Charge');
    expect(container.textContent).toContain('0%');
    expect(container.textContent).toContain('Not Available');
    expect(container.textContent).not.toContain('Sickbay');

    mockData.crewmembers[0].charge = 'No cell';
    render();
    expect(container.textContent).toContain('No cell');
    expect(container.textContent).not.toContain('No cell%');
  });

  test('uses the host deck by default and switches deck, zoom, and view locally', () => {
    render();
    click('Map');

    const mapImage = () => container.querySelector('img');
    const marker = () => container.querySelector('[aria-label*="Sickbay"]');
    expect(
      Array.from(
        container.querySelectorAll('.Button[aria-label^="Deck "]'),
      ).map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Deck 1', 'Deck 2', 'Deck 3', 'Deck 4']);
    expect(mapImage()?.getAttribute('src')).toBe('sierra-2.png');
    expect(mapImage()?.alt).toBe('Map of deck 3');
    expect(marker()).not.toBeNull();
    const fittedTransform = mapImage()?.parentElement?.style.transform;
    expect(fittedTransform).toBe('translate(-35.9375%, -60.15625%)');
    const viewport = container.querySelector(
      '[aria-label="Interactive deck map"]',
    );
    act(() => {
      viewport?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
    });
    expect(mapImage()?.parentElement?.style.transform).not.toBe(
      fittedTransform,
    );
    click('Zoom in');
    expect(container.textContent).toContain('150%');
    click('Fit deck');
    expect(container.textContent).toContain('100%');
    expect(mapImage()?.parentElement?.style.transform).toBe(fittedTransform);

    click('Deck 2');
    expect(mapImage()?.getAttribute('src')).toBe('sierra-3.png');
    expect(marker()).toBeNull();

    click('Deck 4');
    expect(mapImage()?.getAttribute('src')).toBe('sierra-1.png');
    expect(marker()).toBeNull();
    expect(container.textContent).toContain('No tracking signals on this deck');

    click('Deck 1');
    expect(mapImage()).toBeNull();
    expect(container.textContent).toContain('No map image is available');
    click('List');
    expect(container.textContent).toContain('Sickbay, Deck 3 (17, 32)');
    expect(mockAct).not.toHaveBeenCalled();
  });

  test('finds a signal in the list and opens its deck centered on the wearer', () => {
    mockData.host_z = 1;
    mockData.is_ai = false;
    mockData.crewmembers = [{ ...binary, alert: 0 }, tracking];
    render();

    click('Alerts (1)');
    expect(container.textContent).not.toContain('Crewmate');
    click('Alerts (1)');
    expect(container.textContent).toContain('Crewmate');

    const input = container.querySelector('input')!;
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set?.call(input, 'sickbay');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.textContent).not.toContain('Crewmate');

    click('Show on map');
    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe('sierra-2.png');
    expect(image?.parentElement?.style.transform).toBe(
      'translate(-6.4453125%, -87.6953125%)',
    );
    expect(container.textContent).toContain('Alex & Robin');
    expect(container.textContent).toContain('Sickbay (17, 32)');
    expect(mockAct).not.toHaveBeenCalled();
  });

  test('shows empty states for missing signals and maps', () => {
    mockData.crewmembers = [];
    mockData.decks = [];
    render();
    expect(container.textContent).toContain('No active suit sensors in range');
    click('Map');
    expect(container.textContent).toContain('No deck maps are configured');
  });
});

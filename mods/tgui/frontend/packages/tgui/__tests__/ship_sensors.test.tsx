import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { ShipSensors } from '../interfaces/ShipSensors';

let mockData: any;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  (globalThis as any).Byond = {
    IS_LTE_IE10: false,
    IS_LTE_IE8: false,
    windowId: 'tgui-window-1',
    winset: jest.fn(),
  };
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => <div>{props.children}</div>;
  Window.Content = Window;
  return { Window };
});

describe('ShipSensors', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('renders missing sensor suite state and link button', () => {
    mockData = {
      allowchange: true,
      viewing: false,
      muted: false,
      sound_off: false,
      status: 'MISSING',
      range: 'N/A',
      on: false,
      heat: 0,
      critical_heat: 50,
    };

    act(() => root.render(<ShipSensors />));

    expect(container.textContent).toContain('Not linked');
    expect(container.textContent).toContain('Temperature unavailable');
    expect(container.querySelector('[role="meter"]')).toBeNull();
    expect(container.textContent).toContain('No contacts detected');
    expect(container.textContent).toContain('No scan recorded');

    const linkBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Link sensor suite'),
    ) as HTMLElement;
    expect(linkBtn).toBeTruthy();
    linkBtn.click();
    expect(mockAct).toHaveBeenCalledWith('link');

    const powerBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Off'),
    ) as HTMLElement;
    expect(powerBtn).toBeTruthy();
    expect(powerBtn.className).toContain('Button--disabled');
  });

  test('renders contacts, sanitized scan html, and triggers actions', () => {
    mockData = {
      allowchange: true,
      viewing: true,
      muted: true,
      sound_off: true,
      status: 'OK',
      range: 5,
      on: true,
      heat: 40,
      critical_heat: 50,
      known_contacts: [
        {
          name: 'SEV Torch',
          color: '#00ff00',
          ref: '0x123',
          bearing: 90,
        },
      ],
      unknown_contacts: [
        {
          name: 'Alpha-420',
          progress: 60,
          bearing: 180,
          variability: 15,
        },
      ],
      last_scan: {
        name: 'SEV Torch',
        location: '10,12',
        data: [
          'Mass: 1200 tons.<br><b>It is broadcasting a distress signal.</b>',
        ],
      },
    };

    act(() => root.render(<ShipSensors />));

    expect(container.textContent).toContain(
      'Critical temperature. Switch off sensors or reduce power',
    );
    expect(container.textContent).toContain('SEV Torch');
    expect(container.textContent).toContain('Bearing 90°');
    expect(container.textContent).toContain('Bearing 180° ± 15°');
    expect(container.textContent).toContain('Trace 60%');
    expect(
      container
        .querySelector('[role="progressbar"]')
        ?.getAttribute('aria-valuenow'),
    ).toBe('60');
    expect(
      container.querySelector('[role="meter"]')?.getAttribute('aria-valuetext'),
    ).toBe('80% of temperature limit');
    expect(container.querySelector('b')?.textContent).toBe(
      'It is broadcasting a distress signal.',
    );

    const scanBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Scan'),
    ) as HTMLElement;
    scanBtn.click();
    expect(mockAct).toHaveBeenCalledWith('scan', { ref: '0x123' });

    const printBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.includes('Print'),
    ) as HTMLElement;
    printBtn.click();
    expect(mockAct).toHaveBeenCalledWith('print');

    const soundBtn = container.querySelector<HTMLElement>(
      '[aria-label="Mute alert sound"]',
    )!;
    expect(soundBtn.getAttribute('aria-pressed')).toBe('true');
    soundBtn.click();
    expect(mockAct).toHaveBeenCalledWith('sound_off');
  });

  test('hides restricted controls and status when allowchange is false', () => {
    mockData = {
      allowchange: false,
      viewing: false,
      muted: false,
      sound_off: false,
      status: 'OK',
      range: 3,
      on: true,
    };

    act(() => root.render(<ShipSensors />));

    expect(container.textContent).not.toContain('Power');
    expect(container.textContent).not.toContain('Range');
    expect(container.textContent).not.toContain('Temperature');
    expect(container.textContent).toContain('Sector map view');
    expect(container.textContent).toContain('Contact readout');
  });
});

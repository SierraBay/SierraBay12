import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { AtmosAlert, type AtmosAlertData } from '../interfaces/AtmosAlert';

let mockData: Partial<AtmosAlertData>;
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
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('AtmosAlert', () => {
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

  test('renders nominal status when no alerts are active', () => {
    mockData = {
      priority_alarms: [],
      minor_alarms: [],
    };

    act(() => {
      root.render(<AtmosAlert />);
    });

    expect(container.textContent).toContain('All Systems Nominal');
    expect(container.textContent).toContain('No priority alerts detected.');
    expect(container.textContent).toContain('No minor alerts detected.');
  });

  test('renders priority and minor alerts and triggers clear_alarm', () => {
    mockData = {
      priority_alarms: [{ name: 'Atmospherics', ref: '0x1001' }],
      minor_alarms: [{ name: 'Hydroponics', ref: '0x1002' }],
    };

    act(() => {
      root.render(<AtmosAlert />);
    });

    expect(container.textContent).toContain('2 Active');
    expect(container.textContent).toContain('Atmospherics');
    expect(container.textContent).toContain('Hydroponics');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const resetButtons = buttons.filter((el) =>
      el.textContent?.includes('Reset'),
    );
    expect(resetButtons).toHaveLength(2);

    act(() => {
      (resetButtons[0] as HTMLElement).click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear_alarm', { ref: '0x1001' });

    act(() => {
      (resetButtons[1] as HTMLElement).click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear_alarm', { ref: '0x1002' });
  });
});

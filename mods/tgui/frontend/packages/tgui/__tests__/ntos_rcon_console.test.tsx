import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosRconConsole,
  type NtosRconConsoleData,
} from '../interfaces/NtosRconConsole';

let mockData: Partial<NtosRconConsoleData>;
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

describe('NtosRconConsole', () => {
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

  const findButton = (label: string) =>
    Array.from(container.querySelectorAll('.Button')).find((el) =>
      el.textContent?.includes(label),
    ) as HTMLElement | undefined;

  test('renders empty device notices and visibility toggles', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      smes_info: [],
      breaker_info: [],
      hide_smes: 0,
      hide_smes_details: 0,
      hide_breakers: 0,
    };

    act(() => {
      root.render(<NtosRconConsole />);
    });

    expect(container.textContent).toContain(
      'No connected SMES units detected!',
    );
    expect(container.textContent).toContain(
      'No connected Breaker Boxes detected!',
    );

    act(() => {
      findButton('SMES Readings')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('hide_smes');

    act(() => {
      findButton('SMES Controls')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('hide_smes_details');

    act(() => {
      findButton('Breakers')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('hide_breakers');
  });

  test('renders hidden notices when sections are hidden', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      smes_info: [],
      breaker_info: [],
      hide_smes: 1,
      hide_smes_details: 0,
      hide_breakers: 1,
    };

    act(() => {
      root.render(<NtosRconConsole />);
    });

    expect(container.textContent).toContain('SMES readings hidden.');
    expect(container.textContent).toContain('Breaker readings hidden.');
  });

  test('renders SMES and breaker controls and dispatches actions', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      hide_smes: 0,
      hide_smes_details: 0,
      hide_breakers: 0,
      smes_info: [
        {
          RCON_tag: 'SMES_MAIN_1',
          charge: 82,
          input_set: 1,
          input_val: 100,
          input_load: 85.5,
          output_set: 0,
          output_val: 50,
          output_load: 0,
        },
      ],
      breaker_info: [
        {
          RCON_tag: 'BRK_ENG',
          enabled: 1,
          update_locked: 0,
        },
      ],
    };

    act(() => {
      root.render(<NtosRconConsole />);
    });

    expect(container.textContent).toContain('SMES_MAIN_1');
    expect(container.textContent).toContain('82%');
    expect(container.textContent).toContain('100 kW');
    expect(container.textContent).toContain('Load: 85.5 kW');
    expect(container.textContent).toContain('50 kW');
    expect(container.textContent).toContain('BRK_ENG');
    expect(container.textContent).toContain('ENABLED');

    act(() => {
      findButton('AUTO')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('smes_in_toggle', {
      tag: 'SMES_MAIN_1',
    });

    act(() => {
      findButton('100 kW')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('smes_in_set', {
      tag: 'SMES_MAIN_1',
    });

    act(() => {
      findButton('OFFLINE')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('smes_out_toggle', {
      tag: 'SMES_MAIN_1',
    });

    act(() => {
      findButton('50 kW')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('smes_out_set', {
      tag: 'SMES_MAIN_1',
    });

    act(() => {
      findButton('Toggle')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('toggle_breaker', {
      tag: 'BRK_ENG',
    });
  });
});

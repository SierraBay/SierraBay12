import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosTerminal,
  type NtosTerminalData,
} from '../interfaces/NtosTerminal';

let mockData: Partial<NtosTerminalData>;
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

describe('NtosTerminal', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    Element.prototype.scrollIntoView = jest.fn();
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

  test('renders empty terminal prompt and quick action buttons', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_hasheader: 0,
      name: 'Terminal',
      computer_name: 'laptop',
      is_remote: 0,
      history: [],
    };

    act(() => {
      root.render(<NtosTerminal />);
    });

    expect(container.textContent).toContain('Shell Output');
    expect(container.textContent).toContain('NTOS Terminal ready.');

    act(() => {
      findButton('man')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('submit', { input: 'man' });

    act(() => {
      findButton('clear')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('submit', { input: 'clear' });

    act(() => {
      findButton('exit')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('submit', { input: 'exit' });
  });

  test('renders history output and remote session label', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_hasheader: 0,
      name: 'Remote Terminal',
      computer_name: 'bridge console',
      is_remote: 1,
      history: ['> man', 'The following commands are available.', 'clear'],
    };

    act(() => {
      root.render(<NtosTerminal />);
    });

    expect(container.textContent).toContain('Remote Session');
    expect(container.textContent).toContain('> man');
    expect(container.textContent).toContain(
      'The following commands are available.',
    );
    expect(container.textContent).toContain('clear');
  });
});

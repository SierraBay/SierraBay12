import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosRndMissionTracker,
  NtosRndMissionTrackerData,
} from '../interfaces/NtosRndMissionTracker';

let mockData: NtosRndMissionTrackerData;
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
    useSharedState: (_key: string, defaultValue: any) => [
      defaultValue,
      jest.fn(),
    ],
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props: any) => (
    <div data-theme={props.theme} data-title={props.title}>
      {props.children}
    </div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosRndMissionTracker', () => {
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

  test('renders active and rewarded missions and triggers print_missions', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      has_missions: true,
      missions: [
        {
          title: 'Retrieve Bio Sample',
          corp_name: 'Vey-Med',
          site_name: 'Lar Maria',
          mission_type: 'Сложный',
          status: 'Доступен',
          state: 1,
          objectives: [
            {
              description: 'Scan the artifact',
              status: 'Выполнено',
              completed: true,
            },
            {
              description: 'Deliver sample',
              status: '0/1',
              completed: false,
            },
          ],
        },
        {
          title: 'Recover Black Box',
          corp_name: 'NanoTrasen',
          site_name: 'Errant Pisces',
          mission_type: 'Простой',
          status: 'Выполнен',
          state: 4,
          objectives: [
            {
              description: 'Should stay hidden',
              status: 'Выполнено',
              completed: true,
            },
          ],
        },
      ],
    };

    act(() => {
      root.render(<NtosRndMissionTracker />);
    });

    expect(container.textContent).toContain('Корпоративные контракты');
    expect(container.textContent).toContain('Retrieve Bio Sample');
    expect(container.textContent).toContain('Vey-Med');
    expect(container.textContent).toContain('Lar Maria');
    expect(container.textContent).toContain('Сложный');
    expect(container.textContent).toContain('Задача');
    expect(container.textContent).toContain('Прогресс');
    expect(container.textContent).toContain('Scan the artifact');
    expect(container.textContent).toContain('Deliver sample');
    expect(container.textContent).toContain('0/1');
    expect(container.textContent).toContain('Recover Black Box');
    expect(container.textContent).toContain('Выполнен');
    expect(container.textContent).not.toContain('Should stay hidden');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const printBtn = buttons.find((el) =>
      el.textContent?.includes('Печать'),
    ) as HTMLElement;
    act(() => {
      printBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('print_missions');
  });

  test('renders empty notice when there are no missions', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      has_missions: false,
      missions: [],
    };

    act(() => {
      root.render(<NtosRndMissionTracker />);
    });

    expect(container.textContent).toContain(
      'Контрактов нет. Контракты генерируются при обнаружении заброшенных объектов в системе.',
    );
  });
});

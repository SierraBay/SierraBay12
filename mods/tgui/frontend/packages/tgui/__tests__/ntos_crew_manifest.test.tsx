import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosCrewManifest,
  NtosCrewManifestData,
} from '../interfaces/NtosCrewManifest';

let mockData: NtosCrewManifestData;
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
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosCrewManifest', () => {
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

  test('renders departments, ranks, and triggers print action', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      station_name: 'SEV Torch',
      has_printer: true,
      departments: [
        {
          id: 'command',
          name: 'Heads of Staff',
          entries: [
            {
              name: 'Jane Doe',
              rank: 'Commanding Officer',
              status: 'Active',
              mil_rank: 'CAPT',
              mil_rank_title: 'Captain, Fleet',
              mil_rank_job_prefix: false,
            },
          ],
        },
        {
          id: 'security',
          name: 'Security',
          entries: [
            {
              name: 'John Smith',
              rank: 'Master-at-Arms',
              status: 'Stored',
              mil_rank: 'PO1',
              mil_rank_title: 'Petty Officer First Class, Fleet',
              mil_rank_job_prefix: true,
            },
          ],
        },
        {
          id: 'silicon',
          name: 'Silicon',
          entries: [
            {
              name: 'TORCH-AI',
              rank: 'Artificial Intelligence',
              status: '',
              mil_rank: null,
              mil_rank_title: null,
              mil_rank_job_prefix: false,
            },
          ],
        },
      ],
    };

    act(() => {
      root.render(<NtosCrewManifest />);
    });

    expect(container.textContent).toContain('Total personnel: 3');
    expect(container.textContent).toContain('Heads of Staff');
    expect(container.textContent).toContain('CAPT Jane Doe');
    expect(container.textContent).toContain('PO1 Master-at-Arms');
    expect(container.textContent).toContain('TORCH-AI');
    expect(container.textContent).toContain('Artificial Intelligence');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const printBtn = buttons.find((el) =>
      el.textContent?.includes('Print'),
    ) as HTMLElement;
    act(() => {
      printBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('print');

    const hideStoredBtn = buttons.find((el) =>
      el.textContent?.includes('Hide Stored'),
    ) as HTMLElement;
    act(() => {
      hideStoredBtn.click();
    });
    expect(container.textContent).toContain('Showing 2 of 3 personnel');
    expect(container.textContent).not.toContain('John Smith');
  });

  test('renders empty notice when no records exist', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      has_printer: false,
      departments: [],
    };

    act(() => {
      root.render(<NtosCrewManifest />);
    });

    expect(container.textContent).toContain(
      'No crew records are currently registered.',
    );

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const printBtn = buttons.find((el) =>
      el.textContent?.includes('Print'),
    ) as HTMLElement;
    act(() => {
      printBtn.click();
    });
    expect(mockAct).not.toHaveBeenCalled();
  });
});

import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosCrewRecords } from '../interfaces/NtosCrewRecords';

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
    useSharedState: (_key: string, defaultValue: any) => [
      defaultValue,
      jest.fn(),
    ],
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosCrewRecords', () => {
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

  test('renders crew records list and triggers selection and search actions', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      creation: 1,
      dnasearch: 1,
      fingersearch: 1,
      all_records: [
        { id: 101, name: 'Jane Doe', rank: 'Chief Engineer', milrank: 'Lt.' },
        {
          id: 102,
          name: 'John Smith',
          rank: 'Security Officer',
          milrank: 'Ens.',
        },
      ],
    };

    act(() => {
      root.render(<NtosCrewRecords />);
    });

    expect(container.textContent).toContain('Available Records (2)');
    expect(container.textContent).toContain('Jane Doe');
    expect(container.textContent).toContain('Chief Engineer');
    expect(container.textContent).toContain('John Smith');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const janeButton = buttons.find((el) =>
      el.textContent?.includes('Jane Doe'),
    ) as HTMLElement;
    act(() => {
      janeButton.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_active', { id: 101 });

    const newBtn = buttons.find((el) =>
      el.textContent?.includes('New Record'),
    ) as HTMLElement;
    act(() => {
      newBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('new_record');

    const dnaBtn = buttons.find((el) =>
      el.textContent?.includes('DNA Search'),
    ) as HTMLElement;
    act(() => {
      dnaBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('search', { field: 'DNA' });
  });

  test('renders active record details, mugshots, violations, and edit actions', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      uid: 101,
      has_printer: true,
      pic_edit: 1,
      photo_front: 'AAAA',
      photo_side: 'BBBB',
      fields: [
        {
          ID: 1,
          name: 'Name',
          value: 'Jane Doe',
          access: 1,
          access_edit: 1,
          can_edit: 1,
          needs_big_box: 0,
          ignore_value: 0,
        },
        {
          ID: 2,
          name: 'Medical Record',
          value: 'Healthy',
          access: 1,
          access_edit: 0,
          can_edit: 1,
          needs_big_box: 1,
          ignore_value: 0,
        },
        {
          ID: 3,
          name: 'Exploitable Information',
          value: 'Secret',
          access: 0,
          access_edit: 0,
          can_edit: 1,
          needs_big_box: 1,
          ignore_value: 0,
        },
      ],
      can_view_violations: 1,
      violations: [
        {
          type: 'Fine',
          charges: 'Speeding',
          status: 'Active',
          authorized_by: 'Warden',
          issued: '12:00',
        },
      ],
    };

    act(() => {
      root.render(<NtosCrewRecords />);
    });

    expect(container.textContent).toContain('Jane Doe');
    expect(container.textContent).toContain('Medical Record');
    expect(container.textContent).toContain('Healthy');
    expect(container.textContent).not.toContain('Secret');
    expect(container.textContent).toContain('Violations');
    expect(container.textContent).toContain('Speeding');

    const imgs = Array.from(container.querySelectorAll('img'));
    expect(imgs.length).toBe(2);
    expect(imgs[0].getAttribute('src')).toBe('data:image/png;base64,AAAA');
    expect(imgs[1].getAttribute('src')).toBe('data:image/png;base64,BBBB');

    const buttons = Array.from(container.querySelectorAll('.Button'));
    const printBtn = buttons.find((el) =>
      el.textContent?.includes('Print Record'),
    ) as HTMLElement;
    act(() => {
      printBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('print_active');

    const backBtn = buttons.find((el) =>
      el.textContent?.includes('Back to List'),
    ) as HTMLElement;
    act(() => {
      backBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear_active');
  });

  test('renders pencode logos inside crew record fields and apostrophes in names', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      uid: 202,
      fields: [
        {
          ID: 1,
          name: 'Name',
          value: "Lou O'Neil",
          access: 1,
          access_edit: 0,
          can_edit: 0,
          needs_big_box: 0,
          ignore_value: 0,
        },
        {
          ID: 2,
          name: 'Employment Record',
          value: '<center><img src="ntlogo.png"></center><br>Certified staff.',
          access: 1,
          access_edit: 0,
          can_edit: 0,
          needs_big_box: 1,
          ignore_value: 0,
        },
      ],
    };

    act(() => {
      root.render(<NtosCrewRecords />);
    });

    expect(container.textContent).toContain("Lou O'Neil");
    const logoImg = container.querySelector('.PencodeContent img');
    expect(logoImg).not.toBeNull();
    expect(logoImg?.getAttribute('src')).toBe('ntlogo.png');
  });
});

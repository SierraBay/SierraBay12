import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosNtTransfer,
  type NtosNtTransferData,
} from '../interfaces/NtosNtTransfer';

let mockData: Partial<NtosNtTransferData>;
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

describe('NtosNtTransfer', () => {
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

  test('renders error state and clears it', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      error: 'Incorrect Password',
    };

    act(() => {
      root.render(<NtosNtTransfer />);
    });

    expect(container.textContent).toContain('Incorrect Password');
    act(() => {
      findButton('Clear')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('PRG_reset');
  });

  test('renders available servers and starts download or opens upload menu', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      servers: [
        { uid: 12, filename: 'report.txt', size: 4, haspassword: 1 },
      ],
    };

    act(() => {
      root.render(<NtosNtTransfer />);
    });

    expect(container.textContent).toContain('report.txt');
    expect(container.textContent).toContain('4 GQ');
    expect(container.textContent).toContain('Enabled');

    act(() => {
      findButton('Download')!.click();
      findButton('Send File')!.click();
    });

    expect(mockAct).toHaveBeenCalledWith('PRG_downloadfile', { uid: 12 });
    expect(mockAct).toHaveBeenCalledWith('PRG_uploadmenu');
  });

  test('renders upload menu and respects locked files', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      upload_menu: 1,
      upload_haspassword: 0,
      upload_filelist: [
        { uid: 5, filename: 'notes.txt', size: 2, unsendable: 0 },
        { uid: 6, filename: 'secret.prg', size: 8, unsendable: 1 },
      ],
    };

    act(() => {
      root.render(<NtosNtTransfer />);
    });

    expect(container.textContent).toContain('notes.txt');
    expect(container.textContent).toContain('Locked');

    const lockedBtn = findButton('Locked');
    expect(lockedBtn?.classList.contains('Button--disabled')).toBe(true);

    act(() => {
      findButton('Select')!.click();
      findButton('Set Password')!.click();
      findButton('Return')!.click();
    });

    expect(mockAct).toHaveBeenCalledWith('PRG_uploadfile', { uid: 5 });
    expect(mockAct).toHaveBeenCalledWith('PRG_setpassword');
    expect(mockAct).toHaveBeenCalledWith('PRG_reset');
  });

  test('renders uploading and downloading states accurately', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      uploading: 1,
      upload_uid: 77,
      upload_clients: 2,
      upload_haspassword: 1,
      upload_filename: 'archive.dat',
    };

    act(() => {
      root.render(<NtosNtTransfer />);
    });

    expect(container.textContent).toContain('archive.dat');
    expect(container.textContent).toContain('Enabled');
    expect(container.textContent).toContain('2');

    act(() => {
      findButton('Exit Server')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('PRG_reset');

    mockAct.mockClear();
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      downloading: 1,
      download_name: 'archive.dat',
      download_progress: 5,
      download_size: 10,
      download_netspeed: 2,
    };

    act(() => {
      root.render(<NtosNtTransfer />);
    });

    expect(container.textContent).toContain('5 / 10 GQ');
    expect(container.textContent).toContain('2 GQ/s');

    act(() => {
      findButton('Abort Download')!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('PRG_reset');
  });
});

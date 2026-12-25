import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosNetDownloader } from '../interfaces/NtosNetDownloader';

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
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosNetDownloader', () => {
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

  test('renders repository categories, active download, queue, hacked section, and triggers download/queue/abort actions', () => {
    mockData = {
      PC_stationtime: '12:34',
      PC_hasheader: 1,
      PC_showexitprogram: 1,
      PC_activeprogram: 'ntndownloader',
      error: null,
      downloadname: 'emailc',
      downloaddesc: 'Email Client',
      downloadsize: 16,
      downloadspeed: 4,
      downloadcompletion: 8.5,
      disk_used: 32,
      disk_size: 128,
      hackedavailable: 1,
      downloads_queue: ['news'],
      downloadable_programs: [
        {
          category: 'Communication',
          programs: [
            {
              filename: 'emailc',
              filedesc: 'Email Client',
              fileinfo: 'Send and receive mail',
              size: 16,
              icon: 'mail-closed',
              installed: 0,
            },
            {
              filename: 'ntnrc',
              filedesc: 'Chat Client',
              fileinfo: 'NTNet relay chat',
              size: 12,
              icon: 'comment',
              installed: 0,
            },
          ],
        },
        {
          category: 'Office',
          programs: [
            {
              filename: 'news',
              filedesc: 'Newscaster',
              fileinfo: 'Station news feed',
              size: 8,
              icon: 'image',
              installed: 0,
            },
            {
              filename: 'wordprocessor',
              filedesc: 'NanoWord',
              fileinfo: 'Text editor',
              size: 6,
              icon: 'file',
              installed: 1,
            },
          ],
        },
      ],
      hacked_programs: [
        {
          filename: 'revelation',
          filedesc: 'Revelation',
          fileinfo: 'Self-destruct payload',
          size: 32,
          icon: 'home',
          installed: 0,
        },
      ],
    };

    act(() => root.render(<NtosNetDownloader />));

    expect(container.textContent).toContain('Download Running');
    expect(container.textContent).toContain('8.5 GQ / 16 GQ');
    expect(container.textContent).toContain('4 GQ/s');
    expect(container.textContent).toContain('Downloads Queue (1)');
    expect(container.textContent).toContain('Newscaster (news)');
    expect(container.textContent).toContain('*UNKNOWN* software repository');
    expect(container.textContent).toContain('Revelation');

    const buttons = Array.from(
      container.querySelectorAll('.Button'),
    ) as HTMLElement[];

    const abortBtn = buttons.find((b) => b.textContent?.includes('Abort'))!;
    abortBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PRG_abortdownload');

    const removeBtn = buttons.find((b) => b.querySelector('.fa-times'))!;
    removeBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PRG_removequeued', {
      filename: 'news',
    });

    const queueButtons = buttons.filter((b) =>
      b.textContent?.includes('Queue'),
    );
    // ntnrc & revelation have active "Queue", news has disabled "Queued"
    const ntnrcQueueBtn = queueButtons.find(
      (b) =>
        b.textContent?.trim() === 'Queue' &&
        !b.className.includes('Button--disabled'),
    )!;
    ntnrcQueueBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PRG_downloadfile', {
      filename: 'ntnrc',
    });

    const installedBtn = buttons.find((b) =>
      b.textContent?.includes('Installed'),
    )!;
    expect(installedBtn.className).toContain('Button--disabled');
  });

  test('renders error reset, empty standby state, and zero disk cleanly', () => {
    mockData = {
      PC_hasheader: 1,
      error: 'I/O ERROR - Unable to save file.',
      downloadname: null,
      downloaddesc: null,
      downloadsize: 0,
      downloadspeed: 0,
      downloadcompletion: 0,
      disk_used: 0,
      disk_size: 0,
      hackedavailable: 0,
      hacked_programs: [],
      downloadable_programs: [],
      downloads_queue: [],
    };

    act(() => root.render(<NtosNetDownloader />));

    expect(container.textContent).toContain('No Downloads In Progress');
    expect(container.textContent).toContain('Standing by...');
    expect(container.textContent).toContain('The queue is currently empty.');
    expect(container.textContent).toContain('No storage available');
    expect(container.textContent).toContain('I/O ERROR - Unable to save file.');
    expect(container.textContent).toContain(
      'No compatible software available in NTNet repository.',
    );

    const resetBtn = Array.from(container.querySelectorAll('.Button')).find(
      (b) => b.textContent?.trim() === 'RESET',
    ) as HTMLElement;
    resetBtn.click();
    expect(mockAct).toHaveBeenCalledWith('PRG_reseterror');
  });
});

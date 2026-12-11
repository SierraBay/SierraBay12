import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import {
  NtosLibrary,
  type NtosLibraryData,
} from '../interfaces/NtosLibrary';

let mockData: Partial<NtosLibraryData>;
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

describe('NtosLibrary', () => {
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

  test('renders error state and resets', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      error: 'Unable to contact External Archive.',
    };

    act(() => {
      root.render(<NtosLibrary />);
    });

    expect(container.textContent).toContain(
      'Unable to contact External Archive.',
    );

    const resetBtn = findButton('Reset');
    expect(resetBtn).toBeDefined();
    act(() => {
      resetBtn!.click();
    });
    expect(mockAct).toHaveBeenCalledWith('reseterror');
  });

  test('renders catalog, triggers sorting, scanner, and view actions', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      scanner: 0,
      sort_by: 'id',
      book_list: [
        {
          id: 42,
          title: 'Guide to Compactors',
          author: 'J. Doe',
          category: 'Reference',
        },
      ],
    };

    act(() => {
      root.render(<NtosLibrary />);
    });

    expect(container.textContent).toContain('Not Connected');
    expect(container.textContent).toContain('Guide to Compactors');
    expect(container.textContent).toContain('J. Doe');
    expect(container.textContent).toContain('42');

    const rowViewBtn = Array.from(container.querySelectorAll('.Button')).find(
      (el) => el.textContent?.trim() === 'View',
    ) as HTMLElement | undefined;
    expect(rowViewBtn).toBeDefined();

    act(() => {
      findButton('Title')!.click();
      findButton('Connect to Scanner')!.click();
      findButton('View by USBN')!.click();
      findButton('Upload from Scanner')!.click();
      rowViewBtn!.click();
    });

    expect(mockAct).toHaveBeenCalledWith('sortby', { sort: 'title' });
    expect(mockAct).toHaveBeenCalledWith('connectscanner');
    expect(mockAct).toHaveBeenCalledWith('viewid');
    expect(mockAct).toHaveBeenCalledWith('uploadbook');
    expect(mockAct).toHaveBeenCalledWith('viewbook', { id: 42 });
  });

  test('renders current book with sanitized content and triggers close/print', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      current_book: {
        id: 7,
        title: 'Safe Reading',
        author: 'A. Writer',
        category: 'Fiction',
        content: '<b>Hello</b><script>alert(1)</script>',
      },
    };

    act(() => {
      root.render(<NtosLibrary />);
    });

    expect(container.textContent).toContain('Safe Reading');
    expect(container.textContent).toContain('A. Writer');
    expect(container.textContent).toContain('Hello');
    expect(container.querySelector('script')).toBeNull();

    act(() => {
      findButton('Print')!.click();
      findButton('Close')!.click();
    });

    expect(mockAct).toHaveBeenCalledWith('printbook');
    expect(mockAct).toHaveBeenCalledWith('closebook');
  });
});

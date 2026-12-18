import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { NtosMunitions, NtosMunitionsData } from '../interfaces/NtosMunitions';

const mockAct = jest.fn();
let mockData: NtosMunitionsData;

jest.mock('../backend', () => ({
  useBackend: () => ({ data: mockData, act: mockAct }),
}));

jest.mock('../layouts/Window', () => {
  const Window = (props: any) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosMunitions', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockAct.mockClear();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function render() {
    act(() => root.render(<NtosMunitions />));
  }

  function clickButton(label: string) {
    const button = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find((el) => el.textContent?.trim() === label);
    expect(button).toBeDefined();
    act(() => button!.click());
  }

  test('renders firing and loading bays and dispatches actions', () => {
    mockData = {
      PC_hasheader: false,
      PC_device_theme: 'ntos',
      authenticated: true,
      armers: [
        {
          ref: 'armer_1',
          display_name: 'Port Torpedo Tube',
          has_payload: true,
          payload_data: 'HE Missile',
          loading: false,
          arming: false,
          firing: false,
        },
      ],
      loaders: [
        {
          ref: 'loader_1',
          display_name: 'Magazine Loader',
          has_payload: false,
          payload_data: null,
          loading: true,
        },
      ],
    };
    render();

    clickButton('HE Missile');
    clickButton('ARM');
    expect(mockAct).toHaveBeenNthCalledWith(1, 'configure', {
      target: 'armer_1',
    });
    expect(mockAct).toHaveBeenNthCalledWith(2, 'arm', { target: 'armer_1' });

    mockData.armers![0].arming = true;
    render();
    clickButton('FIRE');
    expect(mockAct).toHaveBeenNthCalledWith(3, 'fire', { target: 'armer_1' });
  });

  test('shows access denied when unauthenticated', () => {
    mockData = { PC_hasheader: false, authenticated: false };
    render();
    expect(container.textContent).toContain('ACCESS DENIED');
  });
});

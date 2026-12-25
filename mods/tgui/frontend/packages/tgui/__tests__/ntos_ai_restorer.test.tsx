import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosAiRestorer,
  NtosAiRestorerData,
} from '../interfaces/NtosAiRestorer';

const mockAct = jest.fn();
let mockData: NtosAiRestorerData;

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

describe('NtosAiRestorer', () => {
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
    act(() => root.render(<NtosAiRestorer />));
  }

  test('shows skill failure diagnostics when lacking computer skill', () => {
    mockData = {
      PC_hasheader: false,
      terminal: true,
      skill_fail: [{ key: 'ERR', value: '0xDEADBEEF' }],
    };
    render();

    expect(container.textContent).toContain('0xDEADBEEF');
    expect(container.textContent).toContain('Activate Terminal');
  });

  test('renders AI integrity, laws, and reconstruction button', () => {
    mockData = {
      PC_hasheader: false,
      is_silicon: false,
      ai_name: 'SIERRA-AI',
      ai_integrity: 65,
      ai_capacitor: 80,
      ai_isdamaged: true,
      ai_isdead: false,
      restoring: false,
      ai_laws: [{ index: 1, text: 'Serve the crew.' }],
    };
    render();

    expect(container.textContent).toContain('SIERRA-AI');
    expect(container.textContent).toContain('Serve the crew.');

    const reconstructBtn = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find((el) => el.textContent?.trim() === 'Reconstruct');
    expect(reconstructBtn).toBeDefined();
    act(() => reconstructBtn!.click());
    expect(mockAct).toHaveBeenCalledWith('PRG_beginReconstruction');
  });
});

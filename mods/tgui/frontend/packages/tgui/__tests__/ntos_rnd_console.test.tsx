import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { NtosRndConsole } from '../interfaces/NtosRndConsole';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: { windowId: 'tgui-window-1', winset: jest.fn() },
  });
  return { useBackend: () => ({ data: mockData, act: mockAct }) };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => <div>{props.children}</div>;
  Window.Content = (props) => (
    <div className={props.className}>{props.children}</div>
  );
  return { Window };
});

describe('NtosRndConsole', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    mockData = { PC_device_theme: 'ntos_terminal', currency_short: 'Th' };
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const button = (label: string) =>
    Array.from(container.querySelectorAll<HTMLElement>('.Button')).find(
      (element) => element.textContent?.trim() === label,
    );

  it('exposes the protolathe, analysis, report and drone pad from the lab', () => {
    Object.assign(mockData, {
      screen: 'main',
      has_protolathe: 1,
      show_link_menu: 1,
      spectral_active: 1,
      spectral_phase: 'input',
      report_tech_data: [
        { name: 'Materials', level: 3, compiled: 2, new_levels: 1, value: 5 },
      ],
      report_value: 75,
      can_compile: 1,
    });
    act(() => root.render(<NtosRndConsole />));
    expect(container.querySelector('.RndTree__grid')).toBeNull();
    expect(container.textContent).toContain('Materials');
    act(() => button('Protolathe')?.click());
    act(() => button('Link drone pad')?.click());
    act(() => button('red')?.click());
    act(() => button('Compile report (75)')?.click());
    expect(mockAct.mock.calls).toEqual([
      ['go_screen', { value: 'protolathe' }],
      ['link_drone_pad'],
      ['spectral_choice', { value: 'red' }],
      ['compile_report'],
    ]);
  });

  it('offers protolathe batch quantities supported by its material supply', () => {
    Object.assign(mockData, {
      screen: 'protolathe',
      materials_data: { materials: [], mat_efficiency: 1 },
      possible_designs: [
        {
          id: 'part',
          data: { name: 'Test part' },
          can_create: 3,
          missing_materials: [],
          missing_chemicals: [],
        },
      ],
    });
    act(() => root.render(<NtosRndConsole />));
    expect(button('×5')).toBeUndefined();
    act(() => button('×3')?.click());
    expect(mockAct).toHaveBeenCalledWith('build', { value: 'part', amount: 3 });
  });

  it('submits a scan or photo only to an eligible mission on a writable disk', () => {
    Object.assign(mockData, {
      screen: 'missions',
      has_disk: 1,
      missions: [
        {
          ref: 'active',
          title: 'Site survey',
          state: 1,
          can_submit: 1,
          objectives: [],
        },
        {
          ref: 'closed',
          title: 'Closed survey',
          state: 4,
          can_submit: 0,
          objectives: [],
        },
      ],
      rdf_files: [{ id: 'scan', filename: 'scan.rdf' }],
      photo_files: [{ id: 'image', filename: 'site.photo' }],
    });
    act(() => root.render(<NtosRndConsole />));
    expect(button('Closed survey')).toBeUndefined();
    const submit = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).filter((element) => element.textContent?.trim() === 'Site survey');
    act(() => submit.forEach((element) => element.click()));
    expect(mockAct.mock.calls).toEqual([
      ['submit_rdf', { value: 'scan', mission: 'active' }],
      ['submit_photo', { value: 'image', mission: 'active' }],
    ]);
    mockAct.mockClear();
    mockData.disk_read_only = 1;
    act(() => root.render(<NtosRndConsole />));
    act(() => button('Site survey')?.click());
    expect(mockAct).not.toHaveBeenCalled();
  });

  it('retains laptop catalog mode', () => {
    Object.assign(mockData, {
      lite: 1,
      dt_screen: 'designs',
      terminal_designs: [{ id: 'part', name: 'Portable design' }],
    });
    act(() => root.render(<NtosRndConsole />));
    expect(container.textContent).toContain('Portable design');
    expect(button('Контракты')).toBeUndefined();
    expect(button('Protolathe')).toBeUndefined();
  });
});

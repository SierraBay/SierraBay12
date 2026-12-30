import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { BodyScanner } from '../interfaces/BodyScanner';
import { BorgHypo } from '../interfaces/BorgHypo';
import { ChemMaster } from '../interfaces/ChemMaster';
import { CryoCell } from '../interfaces/CryoCell';
import { Sleeper } from '../interfaces/Sleeper';

let mockData: Record<string, unknown>;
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

jest.mock('../layouts', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('Medical machinery', () => {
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

  const click = (text: string) => act(() => findButton(text)!.click());

  test('sleeper caps injections and operates pump separately from dialysis', () => {
    mockData = {
      power: 1,
      occupant: 'Patient',
      dead: 0,
      skill_check: 1,
      filtering: 1,
      pump: 0,
      capacity: 60,
      beaker: 60,
      stasis: 1,
      settings: [1, 2, 5],
      reagents: [{ name: 'Dexalin', amount: 15 }],
    };
    act(() => root.render(<Sleeper />));
    expect(container.firstElementChild?.getAttribute('data-theme')).toBe(
      'medical',
    );
    click('10 u');
    expect(mockAct).not.toHaveBeenCalled();
    click('5 u');
    expect(mockAct).toHaveBeenCalledWith('chemical', {
      chemical: 'Dexalin',
      amount: 5,
    });
    click('Stomach pump');
    expect(mockAct).toHaveBeenCalledWith('pump');
    click('Dialysis');
    expect(mockAct).toHaveBeenCalledWith('filter');
  });

  test('sleeper handles empty chamber, missing beaker, full beaker, low skill, and deceased patient', () => {
    mockData = {
      power: 1,
      occupant: null,
      dead: 0,
      skill_check: 1,
      filtering: 0,
      pump: 0,
      capacity: null,
      beaker: -1,
      stasis: 1,
      settings: [1, 2, 5, 10],
      reagents: [{ name: 'Dexalin' }],
    };
    act(() => root.render(<Sleeper />));
    expect(container.textContent).toContain('Chamber empty');
    expect(container.textContent).toContain('No beaker loaded');
    expect(container.textContent).toContain('Insert a collection beaker');
    click('Dialysis');
    click('5 u');
    expect(mockAct).not.toHaveBeenCalled();

    mockData = {
      ...mockData,
      occupant: 'Patient',
      dead: 1,
      filtering: 1,
      pump: 0,
      capacity: 60,
      beaker: 0,
      reagents: [{ name: 'Dexalin', amount: 0 }],
    };
    act(() => root.render(<Sleeper />));
    expect(container.textContent).toContain('Collection beaker full');
    expect(container.textContent).toContain('Patient is deceased');
    click('Stomach pump');
    click('5 u');
    expect(mockAct).not.toHaveBeenCalled();
    // Active dialysis can still be turned off when beaker is full.
    click('Dialysis');
    expect(mockAct).toHaveBeenCalledWith('filter');

    mockData = { ...mockData, skill_check: 0 };
    act(() => root.render(<Sleeper />));
    expect(container.textContent).toContain(
      'Basic medical training required for dialysis and pumping.',
    );
  });

  test('cryo distinguishes empty and absent beakers', () => {
    mockData = {
      cellTemperature: 150,
      cellTemperatureStatus: 'good',
      beakerVolume: 0,
      capacity: 50,
      fast_stasis_mult: 0.8,
      slow_stasis_mult: 1.25,
    };
    act(() => root.render(<CryoCell />));
    expect(container.textContent).toContain('0 / 50 u');
    click('Low');
    expect(mockAct).toHaveBeenCalledWith('goFast');
    mockData.capacity = null;
    act(() => root.render(<CryoCell />));
    expect(container.textContent).toContain('No beaker loaded');
  });

  test('display selects the actual record and never exposes console commands', () => {
    mockData = { scans: [{ name: 'Patient', time: '12:00', id: 'record' }] };
    act(() => root.render(<BodyScanner />));
    click('View');
    expect(mockAct).toHaveBeenCalledWith('view', { index: 1, id: 'record' });
    expect(findButton('Print')).toBeUndefined();
  });

  test('console sends tab selection and filters unsafe markup', () => {
    mockData = {
      header: '<b>Patient</b><img onerror="bad()">',
      details: 'Vitals',
      active_tab: 'vitals',
    };
    act(() => root.render(<BodyScanner />));
    expect(container.querySelector('img')).toBeNull();
    act(() =>
      Array.from(container.querySelectorAll<HTMLElement>('.Tabs__Tab'))
        .find((tab) => tab.textContent === 'Organs')!
        .click(),
    );
    expect(mockAct).toHaveBeenCalledWith('set_tab', { tab: 'organs' });
  });

  test('hypo selects synthesizer or equipped bottle', () => {
    mockData = {
      capacity: 30,
      synthReagents: [{ name: 'Dexalin', volume: 15 }],
      bottles: [{ name: 'Saline', volume: 10, capacity: 50, id: 'b' }],
    };
    act(() => root.render(<BorgHypo />));
    click('Dexalin');
    expect(mockAct).toHaveBeenCalledWith('select', { selected: 'Dexalin' });
    click('Saline');
    expect(mockAct).toHaveBeenCalledWith('select', { selected: 'b' });
  });

  test('ChemMaster transfers by reference and retains blister production', () => {
    const mix = {
      volume: 12,
      capacity: 120,
      chemicals: [{ id: 'r', volume: 12, name: 'Water' }],
    };
    mockData = {
      buffer: mix,
      container: mix,
      pills: [],
      bottles: [],
      slots: 4,
      pillDosage: 30,
      blisterDosage: 30,
      bottleDosage: 60,
      maxPill: 30,
      maxBlister: 30,
      maxBottle: 60,
      maxCount: 20,
    };
    act(() => root.render(<ChemMaster />));
    click('All');
    expect(mockAct).toHaveBeenCalledWith('add', { id: 'r', value: 12 });
    click('Create blister');
    expect(mockAct).toHaveBeenCalledWith('createkonvalutka');
    mockData.condiments = 1;
    act(() => root.render(<ChemMaster />));
    expect(findButton('Create pill')).toBeUndefined();
    expect(findButton('Create condiment')).toBeDefined();
  });
});

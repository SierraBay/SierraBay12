import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { EmergencyOxygenPump } from '../interfaces/EmergencyOxygenPump';
import { GasExtractor } from '../interfaces/GasExtractor';
import { GasFreezer } from '../interfaces/GasFreezer';
import { GasPump } from '../interfaces/GasPump';
import { OmniFilter } from '../interfaces/OmniFilter';
import { OmniMixer } from '../interfaces/OmniMixer';
import { OutletInjector } from '../interfaces/OutletInjector';
import { OxygenRegenerator } from '../interfaces/OxygenRegenerator';
import { PressureRegulator } from '../interfaces/PressureRegulator';
import { VentPumpConfig } from '../interfaces/VentPumpConfig';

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

describe('Atmospheric components', () => {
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

  const click = (label: string) => act(() => findButton(label)!.click());

  test('GasPump toggles power and renders flow/load', () => {
    mockData = {
      on: true,
      pressure_set: 101.3,
      max_pressure: 4500,
      default_pressure: 101.3,
      last_flow_rate: 12.5,
      last_power_draw: 500,
      max_power_draw: 30000,
    };
    act(() => root.render(<GasPump />));
    expect(container.textContent).toContain('30000 W');
    click('On');
    expect(mockAct).toHaveBeenCalledWith('power');
  });

  test('PressureRegulator toggles valve and switches regulation mode', () => {
    mockData = {
      on: false,
      flowing: false,
      pressure_set: 101.3,
      max_pressure: 4500,
      default_pressure: 101.3,
      input_pressure: 200,
      output_pressure: 100,
      regulate_mode: 2,
      set_flow_rate: 200,
      max_flow_rate: 500,
      last_flow_rate: 0,
    };
    act(() => root.render(<PressureRegulator />));
    expect(container.textContent).toContain('Valve Closed');
    click('Closed');
    expect(mockAct).toHaveBeenCalledWith('toggle_valve');
    click('Input');
    expect(mockAct).toHaveBeenCalledWith('regulate_mode', { mode: 1 });
  });

  test('OxygenRegenerator displays phase and sets power level', () => {
    mockData = {
      on: true,
      power_setting: 2,
      gas_processed: 0.5,
      air1_pressure: 100,
      air2_pressure: 100,
      tank_pressure: 500,
      target_pressure: 1013,
      phase: 'processing',
      co2: 40,
      o2: 60,
    };
    act(() => root.render(<OxygenRegenerator />));
    expect(container.textContent).toContain('Processing');
    expect(container.textContent).toContain('60%');
    click('4');
    expect(mockAct).toHaveBeenCalledWith('set_power', { value: 4 });
  });

  test('OmniFilter enters configure mode and switches gas filter', () => {
    mockData = {
      power: false,
      config: true,
      has_output: true,
      set_flow_rate: 200,
      last_flow_rate: 0,
      max_flow_rate: 200,
      gas_modes: ['None', 'Oxygen', 'Nitrogen'],
      ports: [
        { dir: 'North', mode: 'in', filter_type: null },
        { dir: 'South', mode: 'out', filter_type: null },
        { dir: 'East', mode: 'filter', filter_type: 'Oxygen' },
      ],
    };
    act(() => root.render(<OmniFilter />));
    click('Nitrogen');
    expect(mockAct).toHaveBeenCalledWith('switch_filter', {
      dir: 'East',
      gas: 'Nitrogen',
    });
  });

  test('OmniMixer toggles concentration lock while configuring', () => {
    mockData = {
      power: false,
      config: true,
      has_output: true,
      input_count: 2,
      set_flow_rate: 200,
      last_flow_rate: 0,
      max_flow_rate: 200,
      ports: [
        { dir: 'North', mode: 'in', concentration: 50, con_lock: false },
        { dir: 'South', mode: 'in', concentration: 50, con_lock: false },
        { dir: 'East', mode: 'out', concentration: 100, con_lock: false },
      ],
    };
    act(() => root.render(<OmniMixer />));
    expect(container.textContent).toContain('North');
    click('Configure');
    expect(mockAct).toHaveBeenCalledWith('configure');
  });

  test('GasFreezer toggles power and sets preset temperature', () => {
    mockData = {
      on: true,
      cooling: true,
      pressure: 101,
      temperature: 200,
      temperature_class: 'average',
      target: 150,
      minimum: 0,
      maximum: 793,
      power: 100,
    };
    act(() => root.render(<GasFreezer />));
    expect(container.textContent).toContain('Cooling');
    click('90 K');
    expect(mockAct).toHaveBeenCalledWith('target', { value: 90 });
    click('40%');
    expect(mockAct).toHaveBeenCalledWith('power_level', { value: 40 });
  });

  test('GasExtractor switches mode when clicking External', () => {
    mockData = {
      on: true,
      id: 'ext_1',
      target_pressure: 101.3,
      max_pressure: 4500,
      external_mode: false,
      frequency: 1439,
      last_flow_rate: 10,
    };
    act(() => root.render(<GasExtractor />));
    expect(container.textContent).toContain('143.9 MHz');
    click('External');
    expect(mockAct).toHaveBeenCalledWith('toggle_mode');
  });

  test('OutletInjector toggles power and sets max flow rate', () => {
    mockData = {
      on: false,
      id: 'inj_1',
      frequency: 1439,
      flow_rate: 50,
      max_flow_rate: 700,
      last_flow_rate: 0,
    };
    act(() => root.render(<OutletInjector />));
    click('Max');
    expect(mockAct).toHaveBeenCalledWith('set_flow_rate', { value: 'max' });
    click('Off');
    expect(mockAct).toHaveBeenCalledWith('power');
  });

  test('VentPumpConfig shows welded warning and toggles direction', () => {
    mockData = {
      name: 'vent pump',
      releasing: true,
      welded: true,
    };
    act(() => root.render(<VentPumpConfig />));
    expect(container.textContent).toContain('Releasing');
    expect(container.textContent).toContain('welded shut');
    click('Toggle');
    expect(mockAct).toHaveBeenCalledWith('toggle_mode');
  });

  test('EmergencyOxygenPump disables controls when tank is missing', () => {
    mockData = {
      tank_installed: false,
      tank_pressure: 0,
      release_pressure: 0,
      default_release_pressure: 101,
      max_release_pressure: 304,
      mask_connected: false,
    };
    act(() => root.render(<EmergencyOxygenPump />));
    expect(container.textContent).toContain('No Tank');
    expect(container.textContent).toContain('Stowed');
    expect(mockAct).not.toHaveBeenCalled();
  });
});

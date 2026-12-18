import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosAccessDecrypter,
  NtosAccessDecrypterData,
} from '../interfaces/NtosAccessDecrypter';
import { NtosDos, NtosDosData } from '../interfaces/NtosDos';
import {
  NtosRevelation,
  NtosRevelationData,
} from '../interfaces/NtosRevelation';

const mockAct = jest.fn();
let mockData: any;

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

describe('Antagonist NTOS programs', () => {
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

  function clickButton(label: string) {
    const button = Array.from(
      container.querySelectorAll<HTMLElement>('.Button'),
    ).find((el) => el.textContent?.trim() === label);
    expect(button).toBeDefined();
    act(() => button!.click());
  }

  test('NtosAccessDecrypter selects target access and handles running state', () => {
    const decrypterData: NtosAccessDecrypterData = {
      PC_hasheader: false,
      PC_device_theme: 'syndicate',
      has_cpu: true,
      has_card_slot: true,
      has_card: true,
      regions: [
        {
          name: 'Engineering',
          regid: 4,
          accesses: [
            {
              desc: 'Atmospherics',
              ref: 'ACCESS_ATMOS',
              allowed: 0,
              blocked: 0,
            },
            {
              desc: 'ID Computer',
              ref: 'ACCESS_CHANGE_ID',
              allowed: 0,
              blocked: 1,
            },
          ],
        },
      ],
    };
    mockData = decrypterData;
    act(() => root.render(<NtosAccessDecrypter />));
    expect(container.querySelector('[data-theme="syndicate"]')).not.toBeNull();
    clickButton('Atmospherics');
    expect(mockAct).toHaveBeenCalledWith('PRG_execute', {
      access: 'ACCESS_ATMOS',
    });

    mockData = {
      ...decrypterData,
      running: true,
      progress: 150,
      target_progress: 300,
      rate: 2.5,
      dos_strings: ['101010'],
    };
    act(() => root.render(<NtosAccessDecrypter />));
    expect(container.textContent).toContain('2.5 PHash/s');
    clickButton('Abort');
    expect(mockAct).toHaveBeenCalledWith('PRG_reset');
  });

  test('NtosDos targets relay and executes attack', () => {
    const dosData: NtosDosData = {
      PC_hasheader: false,
      PC_device_theme: 'syndicate',
      relays: [{ id: 1, operable: true }],
      focus: 1,
    };
    mockData = dosData;
    act(() => root.render(<NtosDos />));
    clickButton('Execute');
    expect(mockAct).toHaveBeenCalledWith('PRG_execute');
  });

  test('NtosRevelation arms and activates after confirmation', () => {
    const revData: NtosRevelationData = {
      PC_hasheader: false,
      PC_device_theme: 'syndicate',
      armed: false,
      filedesc: 'Revelation',
    };
    mockData = revData;
    act(() => root.render(<NtosRevelation />));
    clickButton('Arm');
    expect(mockAct).toHaveBeenCalledWith('PRG_arm');

    mockData = { ...revData, armed: true };
    act(() => root.render(<NtosRevelation />));
    clickButton('Activate');
    clickButton('Confirm Overload?');
    expect(mockAct).toHaveBeenCalledWith('PRG_activate');
  });
});

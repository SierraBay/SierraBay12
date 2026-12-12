import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosArcadeClassic,
  NtosArcadeClassicData,
} from '../interfaces/NtosArcadeClassic';

let mockData: NtosArcadeClassicData;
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
  const Window = (props: any) => (
    <div data-theme={props.theme} data-title={props.title}>
      {props.children}
    </div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

describe('NtosArcadeClassic', () => {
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

  const clickButton = (label: string) => {
    const button = Array.from(container.querySelectorAll('div, button')).find(
      (el) => el.textContent?.trim() === label && el.className.includes('Button'),
    ) as HTMLElement | undefined;
    expect(button).toBeTruthy();
    act(() => {
      button!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };

  test('renders stats, enemy name, and triggers combat actions', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      player_health: 24,
      player_mana: 8,
      player_max_health: 30,
      player_max_mana: 10,
      enemy_health: 37,
      enemy_mana: 18,
      enemy_max_health: 45,
      enemy_max_mana: 20,
      enemy_name: 'the Dread King  Murdertron',
      gameover: false,
      information: 'A new game has started!',
    };

    act(() => {
      root.render(<NtosArcadeClassic />);
    });

    expect(container.textContent).toContain('Enemy');
    expect(container.textContent).toContain('the Dread King Murdertron');
    expect(container.textContent).toContain('24');
    expect(container.textContent).toContain('8');
    expect(container.textContent).toContain('37');
    expect(container.textContent).toContain('18');
    expect(container.textContent).not.toContain('24 / 30');
    expect(container.textContent).not.toContain('8 / 10');
    expect(container.textContent).toContain('A new game has started!');

    const themed = container.querySelector('[data-theme="ntos_darkmode"]');
    expect(themed).toBeTruthy();
    expect(themed?.getAttribute('data-title')).toBe(
      'Defeat the Dread King Murdertron',
    );

    clickButton('Attack');
    expect(mockAct).toHaveBeenCalledWith('attack');

    clickButton('Heal');
    expect(mockAct).toHaveBeenCalledWith('heal');

    clickButton('Regain Mana');
    expect(mockAct).toHaveBeenCalledWith('regain_mana');
  });

  test('renders victory state and disables combat actions on gameover', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      player_health: 12,
      player_mana: 4,
      enemy_health: 0,
      enemy_mana: 5,
      enemy_name: 'the Dread King Murdertron',
      gameover: true,
      information: 'Congratulations! You have defeated the Dread King Murdertron!',
    };

    act(() => {
      root.render(<NtosArcadeClassic />);
    });

    expect(container.textContent).toContain('Victory!');
    expect(container.textContent).toContain(
      'Congratulations! You have defeated the Dread King Murdertron!',
    );

    clickButton('Attack');
    clickButton('Heal');
    clickButton('Regain Mana');
    expect(mockAct).not.toHaveBeenCalled();

    const newGameButtons = Array.from(
      container.querySelectorAll('div, button'),
    ).filter(
      (el) =>
        el.textContent?.trim() === 'New Game' &&
        el.className.includes('Button'),
    );
    expect(newGameButtons.length).toBeGreaterThan(0);
    act(() => {
      newGameButtons[0].dispatchEvent(
        new MouseEvent('click', { bubbles: true }),
      );
    });
    expect(mockAct).toHaveBeenCalledWith('new_game');
  });

  test('renders defeat state when player health or mana hits zero', () => {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_programheaders: [],
      player_health: 0,
      player_mana: 3,
      enemy_health: 20,
      enemy_mana: 10,
      enemy_name: 'Lord Crushulon',
      gameover: true,
      information: 'You have been defeated by Lord Crushulon!',
    };

    act(() => {
      root.render(<NtosArcadeClassic />);
    });

    expect(container.textContent).toContain('Game Over!');
    expect(container.textContent).toContain(
      'You have been defeated by Lord Crushulon!',
    );
  });
});

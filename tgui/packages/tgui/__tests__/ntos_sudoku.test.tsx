import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import {
  NtosSudoku,
  NtosSudokuData,
  SudokuCell,
} from '../interfaces/NtosSudoku';

let mockData: NtosSudokuData;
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
    useSharedState: (_key: string, defaultValue: any) => [
      defaultValue,
      jest.fn(),
    ],
  };
});

jest.mock('../layouts/Window', () => {
  const Window = (props: any) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

function buildSampleGrid(): SudokuCell[] {
  const cells: SudokuCell[] = [];
  let index = 1;
  for (let row = 1; row <= 9; row++) {
    for (let column = 1; column <= 9; column++) {
      cells.push({
        index,
        row,
        column,
        value: index === 1 ? '5' : '',
        static: index === 1,
        highlight: index === 2,
      });
      index++;
    }
  }
  return cells;
}

describe('NtosSudoku', () => {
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

  test('renders grid, status panel, and edits editable cell via keypad', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      grid: buildSampleGrid(),
      collapse: false,
      message: 'Error: Invalid tile found! The problem is highlighted.',
      difficulty: 'Easy',
      hints_used: 2,
      won: false,
    };

    act(() => {
      root.render(<NtosSudoku />);
    });

    expect(container.textContent).toContain('How to Play');
    expect(container.textContent).toContain('Empty tiles: 80');
    expect(container.textContent).toContain('Hints used: 2');
    expect(container.textContent).toContain(
      'Error: Invalid tile found! The problem is highlighted.',
    );

    const buttons = Array.from(
      container.querySelectorAll('.NtosWindow__content .Button'),
    );
    // Select second cell (editable, index 2) and click digit "7" on keypad
    const cellTwo = buttons[1] as HTMLElement;
    act(() => {
      cellTwo.click();
    });

    const sevenBtn = buttons.find((el) => el.textContent === '7') as HTMLElement;
    act(() => {
      sevenBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('set_cell', { index: 2, value: '7' });

    const checkBtn = buttons.find((el) =>
      el.textContent?.includes('Check'),
    ) as HTMLElement;
    act(() => {
      checkBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('check');

    const hardBtn = buttons.find((el) =>
      el.textContent?.includes('Hard'),
    ) as HTMLElement;
    act(() => {
      hardBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('difficulty', { difficulty: 'Hard' });
  });

  test('does not allow editing static clue cells', () => {
    mockData = {
      PC_device_theme: 'ntos_darkmode',
      PC_programheaders: [],
      grid: buildSampleGrid(),
      collapse: true,
      difficulty: 'Medium',
      hints_used: 0,
      won: false,
    };

    act(() => {
      root.render(<NtosSudoku />);
    });

    expect(container.textContent).not.toContain('How to Play');
    expect(container.textContent).toContain('Expand');

    const buttons = Array.from(
      container.querySelectorAll('.NtosWindow__content .Button'),
    );
    // First cell is static clue
    const staticCell = buttons[0] as HTMLElement;
    act(() => {
      staticCell.click();
    });

    const threeBtn = buttons.find(
      (el) => el.textContent === '3',
    ) as HTMLElement;
    act(() => {
      threeBtn.click();
    });
    expect(mockAct).not.toHaveBeenCalled();

    const expandBtn = buttons.find((el) =>
      el.textContent?.includes('Expand'),
    ) as HTMLElement;
    act(() => {
      expandBtn.click();
    });
    expect(mockAct).toHaveBeenCalledWith('collapse');
  });

  test('requires confirmation for reset, hint, and generate grid', () => {
    mockData = {
      PC_device_theme: 'ntos',
      PC_programheaders: [],
      grid: buildSampleGrid(),
      collapse: false,
      difficulty: 'Robust',
      hints_used: 0,
      won: true,
      message: 'Congratulations! You win the game!',
    };

    act(() => {
      root.render(<NtosSudoku />);
    });

    const findButton = (label: string) =>
      Array.from(container.querySelectorAll('.Button')).find((el) =>
        el.textContent?.includes(label),
      ) as HTMLElement;

    act(() => {
      findButton('Reset Grid').click();
    });
    expect(mockAct).not.toHaveBeenCalledWith('clear');
    act(() => {
      findButton('Confirm?').click();
    });
    expect(mockAct).toHaveBeenCalledWith('clear');

    act(() => {
      findButton('Hint').click();
    });
    expect(mockAct).not.toHaveBeenCalledWith('hint');
    act(() => {
      findButton('Use hint?').click();
    });
    expect(mockAct).toHaveBeenCalledWith('hint');

    act(() => {
      findButton('Generate Grid').click();
    });
    expect(mockAct).not.toHaveBeenCalledWith('newgame');
    act(() => {
      findButton('Start new puzzle?').click();
    });
    expect(mockAct).toHaveBeenCalledWith('newgame');
  });
});

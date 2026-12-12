import '../backend';

import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { AlertModal } from '../interfaces/AlertModal';
import { ListInputModal } from '../interfaces/ListInputModal';
import { NumberInputModal } from '../interfaces/NumberInputModal';
import { Orbit } from '../interfaces/Orbit';
import {
  removeAllSkiplines,
  sanitizeMultiline,
  TextInputModal,
} from '../interfaces/TextInputModal';

let mockData: any;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, { Byond: {} });
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts', () => {
  const Window = ({ children }) => <div>{children}</div>;
  Window.Content = ({ children, onKeyDown }) => (
    <div onKeyDown={onKeyDown}>{children}</div>
  );
  return { Window };
});

describe('Ported input controls', () => {
  let container: HTMLDivElement;
  let root: Root;
  const render = (tree: ReactNode) => act(() => root.render(tree));
  const click = (element: Element) =>
    act(() => {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  const inputText = (element: HTMLInputElement, value: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set?.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const keyNames: Record<number, string> = {
    13: 'Enter',
    27: 'Escape',
    32: ' ',
    38: 'ArrowUp',
    40: 'ArrowDown',
  };
  beforeEach(() => {
    jest.useFakeTimers();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    mockAct.mockClear();
    Element.prototype.scrollIntoView = jest.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    jest.clearAllTimers();
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });
  const key = (element: Element, keyCode: number, shiftKey = false) => {
    act(() =>
      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: keyNames[keyCode],
          keyCode,
          which: keyCode,
          shiftKey,
        }),
      ),
    );
  };

  test('number Enter submits the edited value exactly once', () => {
    mockData = {
      init_value: 0,
      min_value: 0,
      max_value: 100,
      round_value: true,
    };
    render(<NumberInputModal />);
    const input = container.querySelector('input')!;
    input.value = '42';
    key(input, 13);
    expect(mockAct).toHaveBeenCalledTimes(1);
    expect(mockAct).toHaveBeenCalledWith('submit', { entry: 42 });
  });

  test.each([ListInputModal, NumberInputModal, TextInputModal])(
    'Enter on an input Cancel button sends only cancellation (%p)',
    (Modal) => {
      mockData = {
        items: ['One'],
        init_value: 0,
        min_value: 0,
        max_value: 100,
        placeholder: '',
        max_length: 100,
      };
      render(<Modal />);
      const cancel = Array.from(container.querySelectorAll('.Button')).find(
        (element) => element.textContent === 'Cancel',
      )!;
      key(cancel, 13);
      expect(mockAct).toHaveBeenCalledTimes(1);
      expect(mockAct).toHaveBeenCalledWith('cancel');
      mockAct.mockClear();
      key(cancel, 27);
      expect(mockAct).toHaveBeenCalledTimes(1);
      expect(mockAct).toHaveBeenCalledWith('cancel');
    },
  );

  test.each([13, 32])(
    'alert keyboard action %s chooses the focused button once',
    (keyCode) => {
      mockData = { buttons: ['Yes', 'No'] };
      render(<AlertModal />);
      const button = Array.from(container.querySelectorAll('.Button')).find(
        (element) => element.textContent === 'No',
      )!;
      key(button, keyCode);
      expect(mockAct).toHaveBeenCalledTimes(1);
      expect(mockAct).toHaveBeenCalledWith('choose', { choice: 'No' });
    },
  );

  test.each([true, false])(
    'split remains in range (integer: %s)',
    (round_value) => {
      mockData = { init_value: 20, min_value: 20, max_value: 30, round_value };
      render(<NumberInputModal />);
      const split = container.querySelector('.fa-divide')!.closest('.Button')!;
      expect(split.classList.contains('Button--disabled')).toBe(true);
      click(split);
      expect(container.querySelector('input')?.value).toBe('20');
    },
  );

  test('split preserves fractional values when rounding is disabled', () => {
    mockData = {
      init_value: 3,
      min_value: 0,
      max_value: 100,
      round_value: false,
    };
    render(<NumberInputModal />);
    click(container.querySelector('.fa-divide')!.closest('.Button')!);
    expect(container.querySelector('input')?.value).toBe('1.5');
  });

  test('split respects the maximum of a negative range', () => {
    mockData = {
      init_value: -8,
      min_value: -10,
      max_value: -5,
      round_value: true,
    };
    render(<NumberInputModal />);
    click(container.querySelector('.fa-divide')!.closest('.Button')!);
    expect(container.querySelector('input')?.value).toBe('-5');
  });

  test.each([13, 27])(
    'text keyboard action %s sends one request',
    (keyCode) => {
      mockData = { placeholder: 'example', max_length: 100 };
      render(<TextInputModal />);
      key(container.querySelector('textarea')!, keyCode);
      expect(mockAct).toHaveBeenCalledTimes(1);
      expect(mockAct).toHaveBeenCalledWith(
        keyCode === 13 ? 'submit' : 'cancel',
        ...(keyCode === 13 ? [{ entry: 'example' }] : []),
      );
    },
  );

  test('Shift+Enter in multiline text does not submit', () => {
    mockData = { placeholder: 'example', max_length: 100, multiline: true };
    render(<TextInputModal />);
    key(container.querySelector('textarea')!, 13, true);
    expect(mockAct).not.toHaveBeenCalled();
  });

  test('text sanitation handles every newline group', () => {
    expect(removeAllSkiplines('a\nb\r\nc\nd')).toBe('abcd');
    expect(sanitizeMultiline('a\n\n\nb\r\n\r\n\r\nc')).toBe('a\n\nb\n\nc');
  });

  test('list selects its first entry when the default is missing', () => {
    mockData = { items: ['One', 'Two'], init_value: 'Missing' };
    render(<ListInputModal />);
    key(container.querySelector('.ListInput__Section')!, 13);
    expect(mockAct).toHaveBeenCalledWith('submit', { entry: 'One' });
  });

  test('list search Enter sends one request', () => {
    mockData = { items: ['One', 'Two'], init_value: 'One' };
    render(<ListInputModal />);
    click(container.querySelector('.ListInput__Section .Button')!);
    key(container.querySelector('input')!, 13);
    expect(mockAct).toHaveBeenCalledTimes(1);
    expect(mockAct).toHaveBeenCalledWith('submit', { entry: 'One' });
  });

  test('empty search results disable Submit and ignore Enter/arrows', () => {
    mockData = { items: ['One', 'Two'], init_value: 'One' };
    render(<ListInputModal />);
    click(container.querySelector('.ListInput__Section .Button')!);
    inputText(container.querySelector('input')!, 'absent');
    const submit = Array.from(container.querySelectorAll('.Button')).find(
      (e) => e.textContent === 'Submit',
    )!;
    expect(submit.classList.contains('Button--disabled')).toBe(true);
    const input = container.querySelector('input')!;
    key(input, 38);
    key(input, 40);
    key(input, 13);
    expect(mockAct).not.toHaveBeenCalled();
  });

  test('Orbit search Enter finds an antagonist and keeps distinct references for equal names', () => {
    mockData = {
      antagonists: [{ name: 'Target', ref: 'antag', antag: ['Traitor'] }],
      alive: [
        { name: 'Target', ref: 'alive1' },
        { name: 'Target', ref: 'alive2' },
      ],
      ghosts: [],
      dead: [],
      npcs: [],
      misc: [],
    };
    render(<Orbit />);
    const input = container.querySelector('input')!;
    inputText(input, 'Target');
    key(input, 13);
    expect(mockAct).toHaveBeenCalledWith('orbit', { ref: 'antag' });
    const targets = Array.from(container.querySelectorAll('.Button')).filter(
      (e) => e.textContent === 'Target',
    );
    click(targets[2]);
    expect(mockAct).toHaveBeenLastCalledWith('orbit', { ref: 'alive2' });
  });
});

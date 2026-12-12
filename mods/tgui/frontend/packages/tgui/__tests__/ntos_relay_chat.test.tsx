import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { NtosRelayChat } from '../interfaces/NtosRelayChat';

const mockAct = jest.fn();
const channels = [
  { id: 0, title: 'Operations', locked: 0 },
  { id: 1, title: 'Engineering', locked: 1 },
];
let mockData;

jest.mock('../backend', () => {
  Object.assign(globalThis, { Byond: { IS_LTE_IE8: false } });
  return { useBackend: () => ({ act: mockAct, data: mockData }) };
});

jest.mock('../layouts/Window', () => {
  const Window = (props) => (
    <div data-theme={props.theme}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

test('joins a channel, sends to channel zero, and clears the thread when disconnected', () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(container);
  const render = () => act(() => root.render(<NtosRelayChat />));
  const updateInput = (input: HTMLInputElement, value: string) => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set;
    act(() => {
      setter?.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  try {
    mockData = {
      PC_device_theme: 'ntos_terminal',
      PC_stationtime: '14:20',
      online: 1,
      nickname: 'Voss',
      channels,
    };
    render();
    expect(
      container.querySelector('[data-theme="ntos_terminal"]'),
    ).not.toBeNull();
    expect(container.textContent).toContain('14:20');

    const search = container.querySelector<HTMLInputElement>(
      '[aria-label="Search channels"]',
    )!;
    updateInput(search, 'oper');
    expect(container.querySelector('nav')?.textContent).not.toContain(
      'Engineering',
    );
    const channel = container.querySelector<HTMLButtonElement>('nav button')!;
    act(() => channel.click());
    expect(mockAct).toHaveBeenLastCalledWith('join', { id: 0 });

    mockData = {
      ...mockData,
      current_channel: {
        id: 0,
        title: 'Operations',
        manage: 0,
        members: [],
        messages: [
          { id: 1, text: '<img src=x>', time: '14:20', author: 'Voss', own: 1 },
        ],
      },
    };
    render();
    expect(
      container.querySelector('nav button')?.getAttribute('aria-current'),
    ).toBe('true');
    expect(
      container.querySelector('.NtosRelayChat__message--own')?.textContent,
    ).toContain('<img src=x>');
    expect(container.querySelector('[role="log"] img')).toBeNull();
    expect(container.textContent).not.toContain('Delete channel');

    const message = container.querySelector<HTMLInputElement>(
      '[aria-label="Message"]',
    )!;
    updateInput(message, ' Ready for departure ');
    act(() =>
      container.querySelector<HTMLButtonElement>('[type="submit"]')!.click(),
    );
    expect(mockAct).toHaveBeenLastCalledWith('send', {
      id: 0,
      message: 'Ready for departure',
    });
    expect(message.value).toBe('');

    mockData = { ...mockData, current_channel: null };
    render();
    expect(container.querySelector('[role="log"]')).toBeNull();
    expect(container.textContent).toContain('Select a channel');
  } finally {
    act(() => root.unmount());
    container.remove();
  }
});

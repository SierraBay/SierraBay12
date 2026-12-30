import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { NtosCarpRacing } from '../interfaces/NtosCarpRacing';
import { RouletteTable } from '../interfaces/RouletteTable';
import { RouletteWheel } from '../interfaces/RouletteWheel';
import { SlotMachine } from '../interfaces/SlotMachine';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: {
      IS_LTE_IE10: false,
      IS_LTE_IE8: false,
      windowId: 'tgui-window-casino',
      winset: jest.fn(),
    },
  });
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts', () => {
  const Window = (props: any) => (
    <div
      data-title={props.title}
      data-width={props.width}
      data-height={props.height}
      data-theme={props.theme}
    >
      {props.children}
    </div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

jest.mock('../layouts/Window', () => {
  const Window = (props: any) => (
    <div
      data-title={props.title}
      data-width={props.width}
      data-height={props.height}
      data-theme={props.theme}
    >
      {props.children}
    </div>
  );
  Window.Content = (props: any) => <div>{props.children}</div>;
  return { Window };
});

function findButton(container: HTMLElement, text: string): HTMLElement {
  const buttons = Array.from(container.querySelectorAll('.Button, button'));
  const exact = buttons.find((el) => el.textContent?.trim() === text);
  if (exact) {
    return exact as HTMLElement;
  }
  const match = buttons.find((el) => el.textContent?.includes(text));
  if (!match) {
    throw new Error(`Button "${text}" not found in: ${container.textContent}`);
  }
  return match as HTMLElement;
}

function isDisabled(el: HTMLElement): boolean {
  return (
    el.classList.contains('Button--disabled') || el.hasAttribute('disabled')
  );
}

describe('Casino and betting TGUI interfaces', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    mockAct.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  describe('SlotMachine', () => {
    const basePayouts = [
      { symbol: '👑', payout: 100 },
      { symbol: '🐍', payout: 50 },
    ];

    it('renders pharaoh, jade, and casino theme modifiers', () => {
      for (const [theme, title] of [
        ['pharaoh', "Pharaoh's Treasure"],
        ['jade', 'Jade Dragon'],
        ['casino', 'Lady Luck'],
      ] as const) {
        mockData = {
          theme,
          title,
          reels: ['👑', '🐍', '🏺'],
          spinning: false,
          coins: 100,
          cost: 10,
          multiplier: 1,
          payouts: basePayouts,
        };
        act(() => root.render(<SlotMachine />));
        expect(container.querySelector(`.SlotMachine--${theme}`)).not.toBeNull();
        expect(container.textContent).toContain(title);
      }
    });

    it('disables controls when spinning or short on credits and dispatches multiplier/spin', () => {
      mockData = {
        theme: 'pharaoh',
        title: "Pharaoh's Treasure",
        reels: ['👑', '🐍', '🏺'],
        spinning: false,
        coins: 50,
        cost: 10,
        multiplier: 1,
        payouts: basePayouts,
      };
      act(() => root.render(<SlotMachine />));
      act(() => findButton(container, 'X3').click());
      expect(mockAct).toHaveBeenCalledWith('multiplier', { multiplier: 3 });
      act(() => findButton(container, 'Pull the arm').click());
      expect(mockAct).toHaveBeenCalledWith('spin');

      mockData = { ...mockData, coins: 20, cost: 30, multiplier: 3 };
      act(() => root.render(<SlotMachine />));
      expect(isDisabled(findButton(container, 'Pull the arm'))).toBe(true);
      expect(container.textContent).toContain('insert 10 more thalers');

      mockData = { ...mockData, coins: 100, cost: 30, spinning: true };
      act(() => root.render(<SlotMachine />));
      expect(isDisabled(findButton(container, 'X1'))).toBe(true);
      expect(isDisabled(findButton(container, 'X10'))).toBe(true);
      expect(isDisabled(findButton(container, 'Spinning...'))).toBe(true);
      expect(container.querySelector('.SlotMachine__strip')).not.toBeNull();
    });
  });

  describe('RouletteTable', () => {
    it('supports chip selection, straight_0 and outside bets, and clear confirmation', () => {
      mockData = {
        locked: false,
        is_ghost: false,
        last_result: 0,
        result_history: [0, 32, 15],
        selected_amount: 100,
        hand_money: 250,
        bank_balance: 50000,
        bets: [
          {
            type: 'straight_0',
            amount: 100,
            is_mine: true,
            bettor_name: 'Alice',
          },
        ],
        total_bet: 100,
      };
      act(() => root.render(<RouletteTable />));
      expect(
        container.querySelector('[data-theme="cardtable"]'),
      ).not.toBeNull();
      act(() => findButton(container, '25').click());
      expect(mockAct).toHaveBeenCalledWith('set_amount', { amount: 25 });
      act(() => findButton(container, '0').click());
      expect(mockAct).toHaveBeenCalledWith('place_bet', { type: 'straight_0' });
      act(() => findButton(container, 'RED').click());
      expect(mockAct).toHaveBeenCalledWith('place_bet', { type: 'red' });

      mockAct.mockClear();
      act(() => findButton(container, 'Clear my bets').click());
      expect(mockAct).not.toHaveBeenCalled();
      act(() => findButton(container, 'Confirm Refund?').click());
      expect(mockAct).toHaveBeenCalledWith('clear_bets');
    });

    it('renders ghost spectating, locked table, and empty casino bank warnings', () => {
      mockData = {
        locked: true,
        is_ghost: true,
        last_result: -1,
        result_history: [],
        selected_amount: 10,
        hand_money: 0,
        bank_balance: 0,
        bets: [],
        total_bet: 0,
      };
      act(() => root.render(<RouletteTable />));
      expect(container.textContent).toContain('NO MORE BETS');
      expect(container.textContent).toContain(
        'Spectating only — ghosts cannot place bets.',
      );
      expect(container.textContent).toContain('BANK EMPTY — NO PAYOUTS');
      expect(isDisabled(findButton(container, '0'))).toBe(true);
      expect(isDisabled(findButton(container, 'RED'))).toBe(true);
      expect(isDisabled(findButton(container, 'Clear my bets'))).toBe(true);
    });
  });

  describe('RouletteWheel', () => {
    it('handles missing table, ghost mode, locking bets, and spinning', () => {
      mockData = {
        spinning: false,
        last_result: -1,
        result_color: 'none',
        result_history: [],
        spin_deg: 1440,
        is_ghost: false,
        has_table: false,
        table_locked: false,
        total_bets: 0,
        table_total: 0,
      };
      act(() => root.render(<RouletteWheel />));
      expect(container.textContent).toContain('No roulette table within range.');
      expect(isDisabled(findButton(container, 'No Table Nearby'))).toBe(true);

      mockData = { ...mockData, has_table: true, is_ghost: true };
      act(() => root.render(<RouletteWheel />));
      expect(isDisabled(findButton(container, 'Ghosts cannot spin'))).toBe(true);

      mockData = { ...mockData, is_ghost: false, table_locked: false };
      act(() => root.render(<RouletteWheel />));
      expect(isDisabled(findButton(container, 'Lock Bets First'))).toBe(true);
      act(() => findButton(container, 'Lock Bets').click());
      expect(mockAct).toHaveBeenCalledWith('lock_bets');

      mockAct.mockClear();
      mockData = { ...mockData, table_locked: true, total_bets: 2, table_total: 200 };
      act(() => root.render(<RouletteWheel />));
      expect(container.textContent).toContain('2 bets · 200T wagered');
      act(() => findButton(container, 'SPIN THE WHEEL').click());
      expect(mockAct).toHaveBeenCalledWith('spin');
    });
  });

  describe('NtosCarpRacing', () => {
    const sampleRacers = [
      {
        num: 1,
        color_name: 'Pinkie Flash',
        html_color: '#ffc0cb',
        bet_total: 500,
        pct: 100,
        done: false,
        is_my_bet: false,
      },
    ];

    it('renders unavailable race and missing ID card warnings', () => {
      mockData = {
        PC_device_theme: 'ntos',
        PC_hasheader: false,
        race_available: false,
      };
      act(() => root.render(<NtosCarpRacing />));
      expect(container.textContent).toContain(
        'Races are currently unavailable.',
      );

      mockData = {
        PC_device_theme: 'ntos',
        PC_hasheader: false,
        race_available: true,
        race_state: 1,
        status_text: 'BETTING OPEN — 120s left',
        status_class: 'good',
        betting_open: true,
        has_account: false,
        auth_message:
          'No ID card detected. Insert your ID card into your PDA slot or hold it in your hand.',
        racers: sampleRacers,
        finish_order: [],
      };
      act(() => root.render(<NtosCarpRacing />));
      expect(container.textContent).toContain('No ID card detected.');
      expect(container.textContent).toContain(
        'To place bets, insert an ID card linked to a bank account.',
      );
      expect(container.querySelector('.Button')).toBeNull();
    });

    it('places bets when open, highlights placed bet, renders finish_order and plain feedback', () => {
      mockData = {
        PC_device_theme: 'ntos',
        PC_hasheader: false,
        race_available: true,
        race_state: 1,
        status_text: 'BETTING OPEN — 60s left',
        status_class: 'good',
        betting_open: true,
        bets_closed: false,
        bet_amounts: [50, 100, 250, 500, 1000],
        total_pool: 500,
        has_account: true,
        account_name: 'Alice',
        account_balance: 300,
        my_carp: 0,
        racers: sampleRacers,
        finish_order: [],
        last_bet_result: null,
      };
      act(() => root.render(<NtosCarpRacing />));
      expect(isDisabled(findButton(container, '500T'))).toBe(true);
      act(() => findButton(container, '100T').click());
      expect(mockAct).toHaveBeenCalledWith('place_bet', {
        carp_num: 1,
        bet_amount: 100,
      });

      mockData = {
        ...mockData,
        my_carp: 1,
        my_carp_name: 'Pinkie Flash',
        my_carp_color: '#ffc0cb',
        my_amount: 100,
        racers: [{ ...sampleRacers[0], is_my_bet: true, done: true }],
        finish_order: [
          {
            place: '1st',
            num: 1,
            color_name: 'Pinkie Flash',
            html_color: '#ffc0cb',
          },
        ],
        last_bet_result: {
          text: 'Bet accepted: 100T on Carp #1 (Pinkie Flash).',
          tone: 'good',
        },
      };
      act(() => root.render(<NtosCarpRacing />));
      expect(container.textContent).toContain('Your bet: 100T on Carp #1');
      expect(container.textContent).toContain('Thunderdome');
      expect(container.textContent).toContain('Race Results');
      expect(container.textContent).toContain('1st');
      expect(container.textContent).toContain(
        'Bet accepted: 100T on Carp #1 (Pinkie Flash).',
      );
      expect(container.innerHTML).not.toContain('&lt;span');
    });
  });
});

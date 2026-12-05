const accountNumber = 42001;
const card = 'Preview Crew ID';

const atm = (label, hint, options = {}) => ({
  interface: 'Atm',
  label: `ATM · ${label}`,
  hint,
  size: [500, 540],
  createSession() {
    const data = {
      machine_id: 'ATM-PREVIEW',
      emagged: false,
      held_card: null,
      ticks_left_locked_down: 0,
      account_security_level: 0,
      currency: '$',
      authenticated: false,
      owner_name: 'Preview Crew',
      account_number: accountNumber,
      money: 500,
      suspended: false,
      security_level: 0,
      transaction_log: [],
      ...options,
    };

    return {
      initial: { data: { ...data } },
      act(action, params) {
        if (action === 'insert_card') {
          data.held_card = data.held_card ? null : card;
          return { data: { held_card: data.held_card } };
        }
        if (action === 'attempt_auth') {
          if (data.ticks_left_locked_down) {
            return;
          }
          const enteredAccount = Number(params.account_num);
          data.authenticated =
            enteredAccount === accountNumber ||
            (!enteredAccount && !!data.held_card);
          return { data: { ...data } };
        }
        if (action === 'logout') {
          data.authenticated = false;
          return { data: { authenticated: false } };
        }
        const amount = Number(params.amount);
        if (
          (action === 'withdrawal' || action === 'e_withdrawal') &&
          data.authenticated &&
          !data.suspended &&
          Number.isFinite(amount) &&
          amount > 0 &&
          amount <= data.money
        ) {
          data.money = Math.round((data.money - amount) * 100) / 100;
          return { data: { money: data.money } };
        }
      },
    };
  },
});

export const scenarios = {
  'gas-heater': {
    interface: 'GasHeater',
    label: 'Gas heater',
    hint: 'Switch on the heater, choose a power level, and adjust the target temperature.',
    size: [430, 300],
    createSession() {
      const data = {
        on: false,
        pressure: 101,
        temperature: 293,
        hot: false,
        target: 293,
        maximum: 973,
        power: 100,
      };
      return {
        initial: { data: { ...data } },
        act(action, { value }) {
          switch (action) {
            case 'set_power':
              data.on = Boolean(value);
              break;
            case 'power_level':
              data.power = value;
              break;
            case 'temperature':
              data.target = Math.max(
                0,
                Math.min(data.maximum, data.target + value)
              );
              break;
            default:
              return;
          }
          return { data: { ...data } };
        },
      };
    },
  },
  'atm-login': atm(
    'Login and withdrawal',
    'Insert the demo card or enter account 42001. Log in, withdraw funds, and check the new balance.'
  ),
  'atm-locked': atm(
    'Locked terminal',
    'The terminal displays the lockout message and hides the login controls.',
    { ticks_left_locked_down: 30 }
  ),
  'atm-suspended': atm(
    'Suspended account',
    'The account is already signed in. Check the suspension notice and log out.',
    { authenticated: true, suspended: true }
  ),
};

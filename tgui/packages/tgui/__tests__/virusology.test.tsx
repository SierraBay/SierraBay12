import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { DiseaseSplicer } from '../interfaces/DiseaseSplicer';
import { IsolationCentrifuge } from '../interfaces/IsolationCentrifuge';
import { PathogenicIncubator } from '../interfaces/PathogenicIncubator';
import { PathogenicIsolator } from '../interfaces/PathogenicIsolator';
import { VaccineSynthesizer } from '../interfaces/VaccineSynthesizer';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: {
      IS_LTE_IE10: false,
      IS_LTE_IE8: false,
      windowId: 'tgui-window-virusology',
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

function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('Virusology TGUI interfaces', () => {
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

  describe('IsolationCentrifuge', () => {
    it('renders busy progress and disables print', () => {
      mockData = {
        busy: 'Isolating pathogens...',
        busy_remaining: 15,
        busy_total: 40,
      };
      act(() => root.render(<IsolationCentrifuge />));
      expect(container.textContent).toContain('Isolating pathogens...');
      expect(container.textContent).toContain('15 ticks remaining');
      expect(isDisabled(findButton(container, 'Print'))).toBe(true);
      expect(
        container.querySelector('.IsolationCentrifuge__rotor'),
      ).not.toBeNull();
      expect(
        container.querySelector('.IsolationCentrifuge__stage--antibody'),
      ).toBeNull();

      mockData = {
        busy: 'Isolating antibodies...',
        busy_remaining: 10,
        busy_total: 20,
      };
      act(() => root.render(<IsolationCentrifuge />));
      expect(
        container.querySelector('.IsolationCentrifuge__stage--antibody'),
      ).not.toBeNull();
    });

    it('distinguishes empty slot, empty vial, antibody sample, and infected blood', () => {
      mockData = { sample_inserted: 0 };
      act(() => root.render(<IsolationCentrifuge />));
      expect(container.textContent).toContain('No vial detected.');
      expect(isDisabled(findButton(container, 'Eject Vial'))).toBe(true);

      mockData = {
        sample_inserted: 1,
        sample_empty: 1,
        sample_name: 'glass vial',
      };
      act(() => root.render(<IsolationCentrifuge />));
      expect(container.textContent).toContain('Empty vial');

      mockData = {
        sample_inserted: 1,
        sample_empty: 0,
        has_blood: 0,
        is_antibody_sample: 1,
        antibodies: 'A1B2',
        pathogens: [],
      };
      act(() => root.render(<IsolationCentrifuge />));
      expect(container.textContent).toContain('Antibody sample');
      expect(container.textContent).toContain('A1B2');
      expect(isDisabled(findButton(container, 'Isolate Antibodies'))).toBe(
        true,
      );

      mockData = {
        sample_inserted: 1,
        sample_empty: 0,
        has_blood: 1,
        is_antibody_sample: 0,
        antibodies: 'A1B2',
        pathogens: [
          {
            name: 'strain #0421',
            spread_type: 'Airborne',
            reference: '[0x123]',
          },
        ],
      };
      act(() => root.render(<IsolationCentrifuge />));
      act(() => findButton(container, 'Print').click());
      expect(mockAct).toHaveBeenCalledWith('print');
      act(() => findButton(container, 'Isolate Antibodies').click());
      expect(mockAct).toHaveBeenCalledWith('antibody');
      act(() => findButton(container, 'Isolate').click());
      expect(mockAct).toHaveBeenCalledWith('isolate', { ref: '[0x123]' });
    });
  });

  describe('VaccineSynthesizer', () => {
    it('renders idle, ready, synthesizing, complete, and failed phases', () => {
      mockData = { phase: 0 };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('Insert a virus culture dish');

      mockData = { phase: 1, has_dish: 1, virus_name: 'strain #0077' };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('strain #0077');
      act(() => findButton(container, 'Begin Vaccine Protocol').click());
      expect(mockAct).toHaveBeenCalledWith('begin');

      mockData = {
        phase: 3,
        virus_name: 'strain #0077',
        synth_progress: 3,
        synth_max: 5,
      };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('3 / 5');

      mockData = { phase: 4 };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('VACCINE SYNTHESIZED');
      act(() => findButton(container, 'Acknowledge').click());
      expect(mockAct).toHaveBeenCalledWith('collect');

      mockData = { phase: 5 };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('CALIBRATION FAILED');
      act(() => findButton(container, 'Retry Protocol').click());
      expect(mockAct).toHaveBeenCalledWith('retry');
      act(() => findButton(container, 'Eject Dish').click());
      expect(mockAct).toHaveBeenCalledWith('eject');
    });

    it('masks hidden cells in pick phase, shows reveal banner, mutation warning, and confirms abort', () => {
      mockData = {
        phase: 2,
        subphase: 0,
        current_round: 2,
        max_rounds: 3,
        targets_total: 2,
        targets_found: 0,
        integrity: 2,
        max_integrity: 3,
        reveal_timer: 4,
        reveal_duration: 6,
        hint: "Spectral analysis detects a marker in antigen group 'A'",
        grid: [
          { code: 'A1', index: 1, state: 0 },
          { code: 'B2', index: 2, state: 0 },
        ],
      };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('Round 2 / 3');
      expect(container.textContent).toContain('MEMORIZE THE GRID');
      expect(container.textContent).toContain('4 ticks left');
      expect(isDisabled(findButton(container, 'A1'))).toBe(true);

      mockData = {
        ...mockData,
        subphase: 1,
        mutation_flash: 1,
        targets_found: 1,
        grid: [
          { code: 'A1', index: 1, state: 1 },
          { code: '??', index: 2, state: 0 },
          { code: 'C9', index: 3, state: 2 },
        ],
      };
      act(() => root.render(<VaccineSynthesizer />));
      expect(container.textContent).toContain('Grid mutation detected');
      expect(container.textContent).toContain('??');
      expect(
        container.querySelector('.VaccineSynthesizer__grid--mutated'),
      ).not.toBeNull();
      act(() => findButton(container, '??').click());
      expect(mockAct).toHaveBeenCalledWith('pick', { index: 2 });

      // Abort & Eject requires confirmation click.
      mockAct.mockClear();
      act(() => findButton(container, 'Abort & Eject').click());
      expect(mockAct).not.toHaveBeenCalled();
      act(() => findButton(container, 'Confirm Abort?').click());
      expect(mockAct).toHaveBeenCalledWith('eject');
    });
  });

  describe('DiseaseSplicer', () => {
    it('flags dangerous symptoms, confirms reverse engineering, and gates splice stages', () => {
      mockData = {
        dish_inserted: 1,
        has_virus: 1,
        growth: 60,
        affected_species: 'Human, Unathi',
        effects: [
          { name: 'Cough', stage: 1, badness: 1, reference: '[0xe1]' },
          {
            name: 'Toxification Syndrome',
            stage: 4,
            badness: 2,
            reference: '[0xe2]',
          },
        ],
        buffer: { name: 'Radian Syndrome', stage: 3 },
      };
      act(() => root.render(<DiseaseSplicer />));
      expect(container.textContent).toContain('Dangerous');
      expect(container.textContent).toContain('destroys the viral sample');

      // Stage 3 symptom cannot be spliced into slots 1 or 2.
      expect(isDisabled(findButton(container, 'Splice #1'))).toBe(true);
      expect(isDisabled(findButton(container, 'Splice #2'))).toBe(true);
      expect(isDisabled(findButton(container, 'Splice #3'))).toBe(false);
      act(() => findButton(container, 'Splice #3').click());
      expect(mockAct).toHaveBeenCalledWith('splice', { target: 3 });

      act(() => findButton(container, 'Save To Disk').click());
      expect(mockAct).toHaveBeenCalledWith('disk');

      mockAct.mockClear();
      act(() => findButton(container, 'Stage #1').click());
      expect(mockAct).not.toHaveBeenCalled();
      act(() => findButton(container, 'Destroy & #1?').click());
      expect(mockAct).toHaveBeenCalledWith('grab', { ref: '[0xe1]' });
    });

    it('blocks splicing when dish growth is below 50% and supports species splice', () => {
      mockData = {
        dish_inserted: 1,
        has_virus: 1,
        growth: 35,
        info: 'Insufficient cell growth for gene splicing.',
        species_buffer: 'Human, Skrell',
      };
      act(() => root.render(<DiseaseSplicer />));
      expect(container.textContent).toContain(
        'Insufficient cell growth for gene splicing.',
      );
      expect(isDisabled(findButton(container, 'Splice Species'))).toBe(true);
      expect(container.textContent).toContain(
        'Requires at least 50% growth density.',
      );

      mockData = { ...mockData, growth: 75, info: null };
      act(() => root.render(<DiseaseSplicer />));
      act(() => findButton(container, 'Splice Species').click());
      expect(mockAct).toHaveBeenCalledWith('splice', { target: -1 });
    });
  });

  describe('PathogenicIncubator', () => {
    it('uses radiation (not growth) for bar color and shows mutation/toxicity warnings', () => {
      mockData = {
        dish_inserted: 0,
        has_virus: 0,
        growth: 80,
        radiation: 10,
        toxins: 10,
        food_supply: 20,
        on: 0,
        system_in_use: 1,
        chemicals_inserted: 0,
      };
      act(() => root.render(<PathogenicIncubator />));
      expect(isDisabled(findButton(container, 'On'))).toBe(true);
      expect(container.textContent).toContain('Load a virus dish');
      // Radiation is 10 -> good (not average even though growth is 80).
      const bars = Array.from(container.querySelectorAll('.ProgressBar'));
      expect(bars[1].className).toContain('ProgressBar--color--good');
      expect(bars[1].className).not.toContain('ProgressBar--color--average');

      mockData = {
        ...mockData,
        dish_inserted: 1,
        has_virus: 1,
        growth: 50,
        radiation: 60,
        toxins: 75,
        analysed: 0,
        infection_rate: null,
        chemicals_inserted: 1,
        beaker_name: 'blood beaker',
        chemical_volume: 30,
        max_chemical_volume: 60,
        has_blood: 1,
        can_breed_virus: 1,
        blood_already_infected: 1,
      };
      act(() => root.render(<PathogenicIncubator />));
      const updatedBars = Array.from(
        container.querySelectorAll('.ProgressBar'),
      );
      expect(updatedBars[1].className).toContain('ProgressBar--color--bad');
      expect(container.textContent).toContain('600,000 µSv');
      expect(container.textContent).toContain('risk of major mutation');
      expect(container.textContent).toContain('viral culture will die');
      expect(container.textContent).toContain('Suitable');
      expect(container.textContent).toContain(
        'Viral infection detected in blood sample.',
      );
      expect(container.textContent).toContain('Unknown');

      act(() => findButton(container, 'Breed Virus').click());
      expect(mockAct).toHaveBeenCalledWith('virus');

      mockAct.mockClear();
      act(() => findButton(container, 'Flush System').click());
      expect(mockAct).not.toHaveBeenCalled();
      act(() => findButton(container, 'Flush?').click());
      expect(mockAct).toHaveBeenCalledWith('flush');
    });
  });

  describe('PathogenicIsolator', () => {
    it('renders home pathogen rows, local database search, and sanitized MedicalReadout profile', () => {
      mockData = {
        state: 'home',
        syringe_inserted: 1,
        syringe_empty: 0,
        has_blood: 1,
        can_print: 1,
        pathogen_pool: [
          {
            name: 'Human blood',
            dna: 'ABCD',
            unique_id: 42,
            reference: '[0xv1]',
            is_in_database: 1,
            record: '[0xr1]',
          },
          {
            name: 'Unidentified blood',
            dna: 'WXYZ',
            unique_id: 99,
            reference: '[0xv2]',
            is_in_database: 0,
            record: null,
          },
        ],
      };
      act(() => root.render(<PathogenicIsolator />));
      act(() => findButton(container, 'Isolate').click());
      expect(mockAct).toHaveBeenCalledWith('isolate', { ref: '[0xv1]' });
      const detailsButtons = Array.from(
        container.querySelectorAll('.Button'),
      ).filter((el) => el.textContent?.includes('Details')) as HTMLElement[];
      expect(isDisabled(detailsButtons[0])).toBe(false);
      expect(isDisabled(detailsButtons[1])).toBe(true);
      act(() => detailsButtons[0].click());
      expect(mockAct).toHaveBeenCalledWith('entry', { view: '[0xr1]' });

      // Database local search & empty filter reset.
      mockData = {
        state: 'list',
        database: [
          { id: '1', name: 'Alpha Flu', record: '[0xr1]' },
          { id: '2', name: 'Beta Rash', record: '[0xr2]' },
        ],
      };
      act(() => root.render(<PathogenicIsolator />));
      const searchInput = container.querySelector(
        '.Input__input, input',
      ) as HTMLInputElement;
      expect(searchInput).not.toBeNull();
      act(() => setInputValue(searchInput, 'Gamma'));
      expect(container.textContent).toContain('No entries match');
      act(() => findButton(container, 'Reset Filter').click());
      expect(container.textContent).toContain('Alpha Flu');
      expect(container.textContent).toContain('Beta Rash');

      // Pathogen view uses MedicalReadout sanitization.
      mockData = {
        state: 'entry',
        can_print: 1,
        entry: {
          name: 'Alpha Flu',
          description:
            '<small>Viral lifeform</small><br><u>Symptoms:</u> Cough<img src=x onerror="bad()"><script>evil()</script>',
        },
      };
      act(() => root.render(<PathogenicIsolator />));
      expect(container.querySelector('.MedicalReadout')).not.toBeNull();
      expect(container.querySelector('u')?.textContent).toBe('Symptoms:');
      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
    });

    it('renders empty database and isolating progress states', () => {
      mockData = { state: 'list', database: [] };
      act(() => root.render(<PathogenicIsolator />));
      expect(container.textContent).toContain('The viral database is empty.');

      mockData = { isolating: 12, isolating_total: 20 };
      act(() => root.render(<PathogenicIsolator />));
      expect(container.textContent).toContain('Isolating pathogens...');
      expect(container.textContent).toContain('12 ticks remaining');
    });
  });
});

import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { HandheldScanner } from '../interfaces/HandheldScanner';

let mockData: Record<string, unknown>;
const mockAct = jest.fn();

jest.mock('../backend', () => {
  Object.assign(globalThis, {
    Byond: { windowId: 'tgui-window-1', winset: jest.fn() },
  });
  return {
    useBackend: () => ({ data: mockData, act: mockAct }),
  };
});

jest.mock('../layouts', () => {
  const Window = (props) => (
    <div data-title={props.title}>{props.children}</div>
  );
  Window.Content = (props) => <div>{props.children}</div>;
  return { Window };
});

describe('HandheldScanner', () => {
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

  it('preserves plant analyzer headings, tables, and strips scripts', () => {
    mockData = {
      scanner_name: 'Plant analyzer',
      scan_title: 'Tomato at Hydroponics',
      has_scan: true,
      scan_data:
        '<h3>Plant data for tomato (#1)</h3><h2>General Data</h2><table><tr><td><b>Endurance</b></td><td>50</td></tr></table><h2>Other Data</h2>Ideal light: 5<br><script>alert(1)</script>',
    };

    act(() => root.render(<HandheldScanner />));

    const output = container.querySelector('.ScanOutput');
    expect(output).toBeTruthy();
    expect(output?.querySelector('h3')?.textContent).toBe(
      'Plant data for tomato (#1)',
    );
    expect(
      Array.from(output?.querySelectorAll('h2') ?? []).map(
        (el) => el.textContent,
      ),
    ).toEqual(['General Data', 'Other Data']);
    expect(output?.querySelector('table td b')?.textContent).toBe('Endurance');
    expect(output?.querySelector('script')).toBeNull();
  });

  it('preserves gas analyzer headings and definition lists', () => {
    mockData = {
      scanner_name: 'Gas analyzer',
      scan_title: 'Air',
      has_scan: true,
      scan_data:
        '<h1>Results:</h1><h2>Gas Details:</h2><dl><dt>Oxygen</dt><dd><ul><li>Percentage: 21%</li></ul></dd></dl>',
    };

    act(() => root.render(<HandheldScanner />));

    expect(container.querySelector('.ScanOutput h1')?.textContent).toBe(
      'Results:',
    );
    expect(container.querySelector('.ScanOutput dl dt')?.textContent).toBe(
      'Oxygen',
    );
    expect(container.querySelector('.ScanOutput dl dd li')?.textContent).toBe(
      'Percentage: 21%',
    );
  });
});

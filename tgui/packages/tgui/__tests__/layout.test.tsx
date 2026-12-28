import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { Layout } from '../layouts/Layout';

test('switching themes preserves other root classes', () => {
  const documentRoot = document.documentElement;
  const previousClasses = documentRoot.className;
  const host = document.createElement('div');
  const root = createRoot(host);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  documentRoot.className = 'asset-loaded theme-nanotrasen';

  try {
    act(() => root.render(<Layout theme="nologo" />));
    expect(documentRoot.className).toBe('asset-loaded theme-nologo');
    act(() => root.render(<Layout theme="paper" />));
    expect(documentRoot.className).toBe('asset-loaded theme-paper');
  } finally {
    act(() => root.unmount());
    documentRoot.className = previousClasses;
  }
});

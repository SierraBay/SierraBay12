import { useBackend } from './backend';

export function App() {
  const { getRoutedComponent } = require('./routes');
  const Component = getRoutedComponent();
  const { config } = useBackend();
  return <Component key={config.ref} />;
}

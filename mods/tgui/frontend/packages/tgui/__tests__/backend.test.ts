import {
  backendReducer,
  backendSuspendSuccess,
  backendUpdate,
} from '../backend';

jest.mock('../drag', () => ({ setupDrag: jest.fn() }));

test('partial updates retain data in the same UI instance', () => {
  const opened = backendReducer(
    undefined,
    backendUpdate({
      config: { ref: 'first' },
      static_data: { title: 'Input' },
      data: { value: 'initial' },
    }),
  );
  const updated = backendReducer(
    opened,
    backendUpdate({ config: { ref: 'first' }, data: { value: 'updated' } }),
  );

  expect(updated.data).toEqual({ title: 'Input', value: 'updated' });
});

test('a reused window drops data and shared state from its previous instance', () => {
  const opened = backendReducer(
    undefined,
    backendUpdate({
      config: { ref: 'first' },
      data: { value: 'old' },
      shared: { selection: '"old"' },
    }),
  );
  const reused = backendReducer(
    opened,
    backendUpdate({ config: { ref: 'second' }, data: { label: 'new' } }),
  );

  expect(reused.data).toEqual({ label: 'new' });
  expect(reused.shared).toEqual({});
  expect(backendReducer(reused, backendSuspendSuccess()).data).toEqual({});
});

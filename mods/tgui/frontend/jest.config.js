const path = require('node:path');
const { resolveToUnqualified } = require('pnpapi');

// tgui-core 2.0.6 ships ESM files only, although its exports also advertise CJS.
const core = resolveToUnqualified(
  'tgui-core',
  path.join(__dirname, 'packages/tgui/package.json'),
);

module.exports = {
  roots: ['<rootDir>/packages'],
  testMatch: [
    '<rootDir>/packages/**/__tests__/*.{js,jsx,ts,tsx}',
    '<rootDir>/packages/**/*.{spec,test}.{js,jsx,ts,tsx}',
  ],
  testPathIgnorePatterns: ['<rootDir>/packages/tgui-bench'],
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^tgui-core/components$': path.join(core, 'dist/components/index.js'),
    '^tgui-core/([^/]+)$': path.join(core, 'dist/common/$1.js'),
  },
  transformIgnorePatterns: ['/node_modules/(?!tgui-core|@floating-ui)'],
  testRunner: require.resolve('jest-circus/runner'),
  transform: {
    '^.+\\.(js|jsx|cjs|ts|tsx)$': require.resolve('@swc/jest'),
  },
  moduleFileExtensions: ['js', 'cjs', 'jsx', 'ts', 'tsx', 'json'],
  resetMocks: true,
};

// Node-environment Jest project used by `test:node`, `test:watch` and
// `test:coverage`. Browser specs belong to Playwright, and rendered component
// tests belong to jest.components.config.cjs.
const base = require('./jest.config.json');

module.exports = {
  ...base,
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/__tests__/smoke/',
    '<rootDir>/__tests__/components/',
    '<rootDir>/e2e/',
  ],
};

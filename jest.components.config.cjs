/**
 * Jest project for rendered component and React hook tests.
 *
 * Separate from jest.config.json because those suites run in a Node
 * environment (API handlers and domain logic) while these need a DOM.
 * `npm run test:unit` runs both projects; `npm run test:components` runs
 * only this one.
 */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/__tests__/components'],
  testMatch: ['**/*.component.test.(ts|tsx)'],
  setupFilesAfterEnv: ['<rootDir>/jest.components.setup.ts'],
  modulePathIgnorePatterns: ['<rootDir>/.next/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '\\.(css|less|scss|sass)$': '<rootDir>/jest.styleMock.js',
    '^lucide-react$': '<rootDir>/jest.lucideMock.js',
  },
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        jsx: 'react-jsx',
        esModuleInterop: true,
        allowJs: true,
        resolveJsonModule: true,
        module: 'commonjs',
        target: 'es2020',
      },
    }],
  },
  testTimeout: 30000,
};

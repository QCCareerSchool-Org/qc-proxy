import sharedConfig from './jest.shared.config.mjs';

/** @type {import("jest").Config} */
const config = {
  ...sharedConfig,
  collectCoverage: true,
  coverageDirectory: 'coverage/unit',
  displayName: 'unit',
  testMatch: [ '<rootDir>/src/**/*.test.ts' ],
  testPathIgnorePatterns: [ '\\.integration\\.test\\.ts$' ],
};

export default config;

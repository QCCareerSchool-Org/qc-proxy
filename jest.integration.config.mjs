import sharedConfig from './jest.shared.config.mjs';

/** @type {import("jest").Config} */
const config = {
  ...sharedConfig,
  collectCoverage: true,
  coverageDirectory: 'coverage/integration',
  displayName: 'integration',
  testMatch: [ '<rootDir>/test/**/*.integration.test.ts' ],
};

export default config;

import integrationConfig from './jest.integration.config.mjs';
import unitConfig from './jest.unit.config.mjs';

/** @type {import("jest").Config} */
const config = {
  projects: [ unitConfig, integrationConfig ],
};

export default config;

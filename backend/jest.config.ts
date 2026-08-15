/**
 * Jest configuration for the backend.
 * Uses ts-jest to run TypeScript tests without a separate compile step.
 */

import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts', '**/*.spec.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
  },
  clearMocks: true,
  collectCoverageFrom: [
    'api/services/**/*.ts',
    'src/**/*.ts',
    '!src/types/**',
  ],
};

export default config;

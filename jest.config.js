export default {
    preset: 'ts-jest',
    testEnvironment: 'jsdom',
    setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
    moduleNameMapper: {
        // Map Excel files with ?url suffix
        '^@/.+\\.(xlsx|xls|xlsm)\\?url$': '<rootDir>/src/test/__mocks__/fileMock.ts',
        '^.+\\.(xlsx|xls|xlsm)\\?url$': '<rootDir>/src/test/__mocks__/fileMock.ts',
        // Map static assets first (must come before generic alias)
        '^@/.+\\.(svg|png|jpg|jpeg|gif|webp|avif)$': '<rootDir>/src/test/__mocks__/fileMock.ts',
        // Map non-aliased static assets
        '\\.(svg|png|jpg|jpeg|gif|webp|avif)$': '<rootDir>/src/test/__mocks__/fileMock.ts',
        '\\.(css|less|scss|sass)$': '<rootDir>/src/test/__mocks__/fileMock.ts',
        // Mock keycloak-service (bypasses Keycloak entirely in tests)
        '^@/services/keycloak-service$': '<rootDir>/src/test/__mocks__/keycloak-service.ts',
        // Mock api-client (bypasses API calls in tests)
        '^@/services/api-client$': '<rootDir>/src/test/__mocks__/api-client.ts',
        // Generic alias for project src (must come last)
        '^@/(.*)$': '<rootDir>/src/$1',
    },
    transform: {
        '^.+\\.(ts|tsx|js|jsx)$': ['ts-jest', {
            tsconfig: '<rootDir>/tsconfig.jest.json',
            useESM: true,
            diagnostics: {
                ignoreCodes: [1343] // Ignore import.meta errors in tests
            }
        }],
    },
    transformIgnorePatterns: [
        'node_modules/(?!(@codegouvfr/react-dsfr|@gouvfr/dsfr|tsafe|keycloak-js)/)',
    ],
    extensionsToTreatAsEsm: ['.ts', '.tsx'],
    moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
    testMatch: [
        '<rootDir>/src/**/__tests__/**/*.(ts|tsx)',
        '<rootDir>/src/**/*.(test|spec).(ts|tsx)',
    ],
    // Disable coverage collection and external report outputs
    collectCoverage: false,
    reporters: [
        'default'
    ],
}

// Mock for keycloak-service - bypasses Keycloak entirely in tests
// This mock makes the service immediately return authenticated: true
const mockKeycloakService = {
    init: jest.fn(() => Promise.resolve(true)),
    login: jest.fn(),
    logout: jest.fn(),
    updateToken: jest.fn(() => Promise.resolve(true)),
    getToken: jest.fn(() => 'mock-token'),
    isAuthenticated: jest.fn(() => true),
    onTokenExpired: jest.fn((_callback: () => void) => {
        // Store callback but don't call it in tests
    }),
    onAuthSuccess: jest.fn((_callback: () => void) => {
        // Store callback but don't call it in tests
    }),
    onAuthLogout: jest.fn((_callback: () => void) => {
        // Store callback but don't call it in tests
    }),
    getInstance: jest.fn(() => ({})),
}

export default mockKeycloakService


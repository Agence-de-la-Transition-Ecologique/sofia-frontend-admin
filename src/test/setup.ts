import '@testing-library/jest-dom'

// Polyfills for TextEncoder/TextDecoder
// @ts-ignore
global.TextEncoder = require('util').TextEncoder
// @ts-ignore
global.TextDecoder = require('util').TextDecoder

// Mock window.dsfr for DSFR components
// DSFR modal uses window.dsfr() as a function that returns modal utilities
const mockDsfr = jest.fn(() => {
    return {
        modal: {
            open: jest.fn(),
            close: jest.fn(),
            disclose: jest.fn(), // DSFR modal also uses disclose
        }
    }
})

// @ts-ignore
window.dsfr = mockDsfr

// Also add modal methods directly on window.dsfr for compatibility
// @ts-ignore
window.dsfr.modal = {
    open: jest.fn(),
    close: jest.fn(),
    disclose: jest.fn(),
}

// Mock ResizeObserver - required for components that use it (e.g., documents table scrollbar)
// @ts-ignore
window.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
}))


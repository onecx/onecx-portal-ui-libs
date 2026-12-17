import { TextEncoder, TextDecoder } from 'node:util'

// react-router instantiates TextEncoder/TextDecoder at module load (cookie
// signing helpers); the jsdom environment does not provide them.
globalThis.TextEncoder = TextEncoder as unknown as typeof globalThis.TextEncoder
globalThis.TextDecoder = TextDecoder as unknown as typeof globalThis.TextDecoder

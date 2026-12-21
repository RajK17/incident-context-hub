require('@testing-library/jest-dom');
const { TextDecoder, TextEncoder } = require('node:util');

// React Router needs these and jsdom does not provide them.
Object.assign(global, { TextDecoder, TextEncoder });

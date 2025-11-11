import { expect } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';

// Extend expect with jest-dom matchers
expect.extend(matchers);

// Jest-dom matchers are already included via @testing-library/jest-dom/matchers
// No need to redeclare the interface as it conflicts with existing types

// Add custom helper for testing hierarchy
expect.extend({
  toBeChildOf(received: Element, parent: Element) {
    const pass = parent.contains(received) && received !== parent;
    return {
      pass,
      message: () => pass 
        ? `Expected element not to be a child of the parent`
        : `Expected element to be a child of the parent`
    };
  }
});

// Mock ResizeObserver for Recharts compatibility
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
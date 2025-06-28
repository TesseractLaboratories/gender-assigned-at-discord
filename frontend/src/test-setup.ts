import { expect } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';

expect.extend(matchers);

// Add custom helper for testing hierarchy
declare module 'vitest' {
  interface Assertion<T = any> {
    toBeChildOf(element: Element): T;
  }
}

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
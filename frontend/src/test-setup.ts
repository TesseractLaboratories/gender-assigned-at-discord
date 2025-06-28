import { expect } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';

// Extend expect with jest-dom matchers
expect.extend(matchers);

// TypeScript declaration for jest-dom matchers
declare module 'vitest' {
  interface Assertion<T = any> {
    toBeInTheDocument(): T;
    toHaveClass(...classNames: string[]): T;
    toHaveAttribute(attr: string, value?: string): T;
    toHaveTextContent(text: string | RegExp): T;
    toBeDisabled(): T;
    toBeChildOf(element: Element): T;
    toHaveLength(length: number): T;
  }
}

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
// Type definitions for jest-dom matchers in Vitest
/// <reference types="vitest/globals" />

declare global {
  namespace Vi {
    interface Assertion<T = unknown> {
      toBeInTheDocument(): T;
      toHaveClass(...classNames: string[]): T;
      toHaveAttribute(attr: string, value?: string): T;
      toHaveTextContent(text: string | RegExp): T;
      toBeDisabled(): T;
      toHaveLength(length: number): T;
      toBeChildOf(element: Element): T;
    }
  }
}
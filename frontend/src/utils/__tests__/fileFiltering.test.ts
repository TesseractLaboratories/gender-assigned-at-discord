import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  getLargeFileThreshold, 
  shouldFilterFile, 
  filterLargeFile, 
  processFileForUpload 
} from '../fileFiltering';

// Mock ReadableStreamDefaultReader for testing
class MockReadableStreamDefaultReader {
  private chunks: Uint8Array[];
  private currentIndex = 0;

  constructor(content: string) {
    const encoder = new TextEncoder();
    // Split content into chunks to simulate streaming
    const lines = content.split('\n');
    this.chunks = lines.map(line => encoder.encode(line + '\n'));
  }

  async read(): Promise<{ done: boolean; value?: Uint8Array }> {
    if (this.currentIndex >= this.chunks.length) {
      return { done: true };
    }
    const value = this.chunks[this.currentIndex++];
    return { done: false, value };
  }

  releaseLock(): void {
    // Mock implementation
  }
}

// Mock File with stream support
const createMockFile = (name: string, size: number, content: string): File => {
  const file = new File([content], name, { type: 'application/json' });
  Object.defineProperty(file, 'size', { value: size });
  Object.defineProperty(file, 'stream', {
    value: () => ({
      getReader: () => new MockReadableStreamDefaultReader(content)
    })
  });
  return file;
};

// Mock File without stream support (old browser)
const createMockFileNoStream = (name: string, size: number): File => {
  const file = new File(['content'], name, { type: 'application/json' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('fileFiltering utility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getLargeFileThreshold', () => {
    it('calculates 1% of max file size correctly', () => {
      expect(getLargeFileThreshold(100 * 1024 * 1024)).toBe(1 * 1024 * 1024); // 1MB
      expect(getLargeFileThreshold(50 * 1024 * 1024)).toBe(512 * 1024);       // 512KB
      expect(getLargeFileThreshold(1000)).toBe(10);                           // 10 bytes
    });

    it('floors the result for precise byte calculations', () => {
      expect(getLargeFileThreshold(99)).toBe(0); // 99 * 0.01 = 0.99, floored to 0
    });
  });

  describe('shouldFilterFile', () => {
    it('returns true when file exceeds 1% threshold', () => {
      const maxSize = 100 * 1024 * 1024; // 100MB
      const threshold = getLargeFileThreshold(maxSize); // 1MB
      
      const largeFile = createMockFile('large.json', threshold + 1, '');
      expect(shouldFilterFile(largeFile, maxSize)).toBe(true);
    });

    it('returns false when file is under 1% threshold', () => {
      const maxSize = 100 * 1024 * 1024; // 100MB
      const threshold = getLargeFileThreshold(maxSize); // 1MB
      
      const smallFile = createMockFile('small.json', threshold - 1, '');
      expect(shouldFilterFile(smallFile, maxSize)).toBe(false);
    });

    it('returns false when file exactly equals threshold', () => {
      const maxSize = 100 * 1024 * 1024; // 100MB
      const threshold = getLargeFileThreshold(maxSize); // 1MB
      
      const exactFile = createMockFile('exact.json', threshold, '');
      expect(shouldFilterFile(exactFile, maxSize)).toBe(false);
    });
  });

  describe('filterLargeFile', () => {
    it('successfully filters file keeping only predicted_ lines', async () => {
      const content = [
        '{"user_id": "123", "timestamp": "2023-01-01"}',
        '{"user_id": "456", "predicted_gender": "male", "probability": 0.8}',
        '{"user_id": "789", "some_other_field": "value"}',
        '{"user_id": "101", "predicted_age": "25-34", "prob_25_34": 0.7}'
      ].join('\n');

      const file = createMockFile('test.json', 50 * 1024 * 1024, content);
      const maxSize = 100 * 1024 * 1024;

      const result = await filterLargeFile(file, maxSize);

      expect(result.success).toBe(true);
      expect(result.filteredFile).toBeDefined();
      expect(result.originalSize).toBe(50 * 1024 * 1024);
      
      // Should keep only lines with 'predicted_'
      // Check that we have a filtered file with reduced size
      expect(result.filteredSize).toBeGreaterThan(0);
      expect(result.filteredSize).toBeLessThan(result.originalSize);
      expect(result.filteredFile!.name).toBe('test.json');
    });

    it('handles files without stream support', async () => {
      const file = createMockFileNoStream('test.json', 50 * 1024 * 1024);
      const maxSize = 100 * 1024 * 1024;

      const result = await filterLargeFile(file, maxSize);

      expect(result.success).toBe(false);
      expect(result.error).toContain('File too large');
      expect(result.error).toContain('grep \'predicted_\'');
      expect(result.error).toContain('> filtered.json');
    });

    it('exits early when filtered output exceeds max size', async () => {
      // Create content where filtered result will be too large
      const largePredictedLines = Array(1000).fill(0).map((_, i) => 
        `{"user_id": "${i}", "predicted_gender": "male", "probability": 0.8, "large_field": "${'x'.repeat(1000)}"}`
      );
      const content = largePredictedLines.join('\n');

      const file = createMockFile('large-filtered.json', 200 * 1024 * 1024, content);
      const maxSize = 10 * 1024; // Small max size to trigger early exit

      const result = await filterLargeFile(file, maxSize);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Filtered file would exceed maximum size');
      expect(result.error).toContain('grep \'predicted_\'');
    });

    it('preserves original filename in filtered file', async () => {
      const content = '{"user_id": "123", "predicted_gender": "male"}';
      const file = createMockFile('original-name.json', 50 * 1024 * 1024, content);
      const maxSize = 100 * 1024 * 1024;

      const result = await filterLargeFile(file, maxSize);

      expect(result.success).toBe(true);
      expect(result.filteredFile!.name).toBe('original-name.json');
    });

    it('handles empty files gracefully', async () => {
      const content = '';
      const file = createMockFile('empty.json', 50 * 1024 * 1024, content);
      const maxSize = 100 * 1024 * 1024;

      const result = await filterLargeFile(file, maxSize);

      expect(result.success).toBe(true);
      expect(result.filteredSize).toBe(0);
    });

    it('handles files with no predicted_ lines', async () => {
      const content = [
        '{"user_id": "123", "timestamp": "2023-01-01"}',
        '{"user_id": "456", "some_field": "value"}',
        '{"user_id": "789", "another_field": "data"}'
      ].join('\n');

      const file = createMockFile('no-predictions.json', 50 * 1024 * 1024, content);
      const maxSize = 100 * 1024 * 1024;

      const result = await filterLargeFile(file, maxSize);

      expect(result.success).toBe(true);
      expect(result.filteredSize).toBe(0);
    });

    it('handles stream reading errors gracefully', async () => {
      const maxSize = 100 * 1024 * 1024;

      // Create a mock file with an error-throwing stream
      const errorFile = new File(['content'], 'error.json', { type: 'application/json' });
      Object.defineProperty(errorFile, 'size', { value: 50 * 1024 * 1024 });
      Object.defineProperty(errorFile, 'stream', {
        value: () => ({
          getReader: () => ({
            read: () => Promise.reject(new Error('Stream read error')),
            releaseLock: () => {}
          })
        }),
        configurable: true
      });

      const result = await filterLargeFile(errorFile, maxSize);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to filter file');
      expect(result.error).toContain('Stream read error');
    });
  });

  describe('processFileForUpload', () => {
    it('returns original file when under threshold', async () => {
      const maxSize = 100 * 1024 * 1024;
      const threshold = getLargeFileThreshold(maxSize);
      const smallFile = createMockFile('small.json', threshold - 1, 'content');

      const result = await processFileForUpload(smallFile, maxSize);

      expect(result).toBe(smallFile);
    });

    it('returns filtered file when over threshold', async () => {
      const maxSize = 100 * 1024 * 1024;
      const threshold = getLargeFileThreshold(maxSize);
      const content = '{"user_id": "123", "predicted_gender": "male"}';
      const largeFile = createMockFile('large.json', threshold + 1, content);

      const result = await processFileForUpload(largeFile, maxSize);

      expect(result).not.toBe(largeFile);
      expect(result.name).toBe('large.json');
      expect(result.size).toBeLessThan(largeFile.size);
    });

    it('throws error when filtering fails', async () => {
      const maxSize = 100 * 1024 * 1024;
      const threshold = getLargeFileThreshold(maxSize);
      const largeFile = createMockFileNoStream('no-stream.json', threshold + 1);

      await expect(processFileForUpload(largeFile, maxSize))
        .rejects
        .toThrow('File too large');
    });
  });
});
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FileProcessingService } from '../fileProcessingService';

// Mock the file filtering utility
vi.mock('../../utils/fileFiltering', () => ({
  shouldFilterFile: vi.fn(),
  processFileForUpload: vi.fn(),
  getLargeFileThreshold: vi.fn((maxSize: number) => Math.floor(maxSize * 0.01))
}));

import { shouldFilterFile, processFileForUpload } from '../../utils/fileFiltering';

// Mock file creation with configurable size
const createMockFile = (name: string, size: number, content = 'test content'): File => {
  const file = new File([content], name, { type: 'application/json' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('FileProcessingService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset mocks to default behavior
    (shouldFilterFile as any).mockReturnValue(false);
    (processFileForUpload as any).mockImplementation((file: File) => Promise.resolve(file));
  });

  describe('constructor and configuration', () => {
    it('creates service with default configuration', () => {
      const service = new FileProcessingService({ maxSize: 1000 });
      const config = service.getConfig();
      
      expect(config.maxSize).toBe(1000);
      expect(config.absoluteMaxSize).toBe(100000); // 100x default
      expect(config.accept).toBe('.json'); // default
    });

    it('creates service with custom configuration', () => {
      const service = new FileProcessingService({
        maxSize: 500,
        absoluteMaxSize: 2000,
        accept: '.txt'
      });
      const config = service.getConfig();
      
      expect(config.maxSize).toBe(500);
      expect(config.absoluteMaxSize).toBe(2000);
      expect(config.accept).toBe('.txt');
    });

    it('creates test service with small limits', () => {
      const service = FileProcessingService.createForTesting();
      const config = service.getConfig();
      
      expect(config.maxSize).toBe(1024);     // 1KB
      expect(config.absoluteMaxSize).toBe(10240); // 10KB
      expect(config.accept).toBe('.json');
    });

    it('creates test service with custom overrides', () => {
      const service = FileProcessingService.createForTesting({
        maxSize: 512,
        accept: '.csv'
      });
      const config = service.getConfig();
      
      expect(config.maxSize).toBe(512);
      expect(config.absoluteMaxSize).toBe(10240); // still default test value
      expect(config.accept).toBe('.csv');
    });
  });

  describe('file validation', () => {
    it('rejects files over absolute maximum size', async () => {
      const service = FileProcessingService.createForTesting(); // 10KB absolute max
      const massiveFile = createMockFile('massive.json', 15000); // 15KB
      
      const result = await service.processFile(massiveFile);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('File too large');
      expect(result.error).toContain('Maximum allowed for processing is');
      expect(result.error).toContain("grep 'predicted_'");
      expect(result.wasFiltered).toBe(false);
    });

    it('rejects files with wrong file type', async () => {
      const service = FileProcessingService.createForTesting();
      const wrongTypeFile = createMockFile('data.txt', 500);
      
      const result = await service.processFile(wrongTypeFile);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('File must be a .json file');
      expect(result.wasFiltered).toBe(false);
    });

    it('accepts files under absolute limit with correct type', async () => {
      const service = FileProcessingService.createForTesting(); // 1KB upload max
      const smallFile = createMockFile('small.json', 500); // 0.5KB
      
      const result = await service.processFile(smallFile);
      
      expect(result.success).toBe(true);
      expect(result.file).toBe(smallFile);
      expect(result.wasFiltered).toBe(false);
      expect(result.originalSize).toBe(500);
      expect(result.finalSize).toBe(500);
    });
  });

  describe('file filtering workflow', () => {
    it('processes small files without filtering', async () => {
      const service = FileProcessingService.createForTesting(); // 1KB max
      const smallFile = createMockFile('small.json', 5); // 5 bytes - under 1% threshold
      
      (shouldFilterFile as any).mockReturnValue(false);
      
      const result = await service.processFile(smallFile);
      
      expect(result.success).toBe(true);
      expect(result.file).toBe(smallFile);
      expect(result.wasFiltered).toBe(false);
      expect(shouldFilterFile).toHaveBeenCalledWith(smallFile, 1024);
      expect(processFileForUpload).not.toHaveBeenCalled();
    });

    it('filters large files successfully', async () => {
      const service = FileProcessingService.createForTesting(); // 1KB max
      const largeFile = createMockFile('large.json', 800); // 800 bytes - over 1% threshold
      const filteredFile = createMockFile('large.json', 200); // 200 bytes after filtering
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockResolvedValue(filteredFile);
      
      const result = await service.processFile(largeFile);
      
      expect(result.success).toBe(true);
      expect(result.file).toBe(filteredFile);
      expect(result.wasFiltered).toBe(true);
      expect(result.originalSize).toBe(800);
      expect(result.finalSize).toBe(200);
      expect(processFileForUpload).toHaveBeenCalledWith(largeFile, 1024);
    });

    it('handles filtering errors', async () => {
      const service = FileProcessingService.createForTesting();
      const largeFile = createMockFile('large.json', 800);
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockRejectedValue(new Error('Filtering failed'));
      
      const result = await service.processFile(largeFile);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Filtering failed');
      expect(result.wasFiltered).toBe(false);
    });

    it('rejects filtered files that are still too large', async () => {
      const service = FileProcessingService.createForTesting(); // 1KB max
      const largeFile = createMockFile('large.json', 800);
      const stillLargeFile = createMockFile('large.json', 1500); // 1.5KB - still too big
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockResolvedValue(stillLargeFile);
      
      const result = await service.processFile(largeFile);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('exceeds maximum allowed size');
      expect(result.wasFiltered).toBe(true);
      expect(result.finalSize).toBe(1500);
    });
  });

  describe('utility methods', () => {
    it('correctly identifies files that would be filtered', () => {
      const service = FileProcessingService.createForTesting(); // 1KB max
      
      (shouldFilterFile as any).mockReturnValue(true);
      
      const largeFile = createMockFile('large.json', 800);
      expect(service.wouldFilterFile(largeFile)).toBe(true);
      expect(shouldFilterFile).toHaveBeenCalledWith(largeFile, 1024);
    });

    it('returns correct filtering threshold', () => {
      const service = FileProcessingService.createForTesting(); // 1KB max
      expect(service.getFilteringThreshold()).toBe(10); // 1% of 1024
    });
  });

  describe('early exit on filtered output too large', () => {
    it('handles early exit from filtering when output exceeds limit', async () => {
      const service = FileProcessingService.createForTesting();
      const largeFile = createMockFile('huge.json', 5000); // 5KB
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockRejectedValue(
        new Error("Filtered file would exceed maximum size (1.0KB). Please pre-filter with: grep 'predicted_' huge.json > filtered.json")
      );
      
      const result = await service.processFile(largeFile);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Filtered file would exceed maximum size');
      expect(result.error).toContain("grep 'predicted_'");
      expect(result.error).toContain('> filtered.json');
    });
  });
});
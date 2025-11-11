import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { FileUpload } from '../FileUpload';

// Mock the file processing service
vi.mock('../../services/fileProcessingService', () => {
  const actualService = vi.importActual('../../services/fileProcessingService');
  return {
    ...actualService,
    FileProcessingService: vi.fn().mockImplementation((config) => ({
      processFile: vi.fn(),
      wouldFilterFile: vi.fn(),
      getConfig: () => config
    }))
  };
});

import { FileProcessingService } from '../../services/fileProcessingService';

// Mock ReadableStreamDefaultReader for testing stream functionality
class MockReadableStreamDefaultReader {
  private chunks: Uint8Array[];
  private currentIndex = 0;

  constructor(content: string) {
    const encoder = new TextEncoder();
    this.chunks = [encoder.encode(content)];
  }

  async read(): Promise<{ done: boolean; value?: Uint8Array }> {
    if (this.currentIndex >= this.chunks.length) {
      return { done: true };
    }
    const value = this.chunks[this.currentIndex++];
    return { done: false, value };
  }

  releaseLock(): void {}
}

// Mock file for testing
const createMockFile = (name: string, size: number, content = 'test content'): File => {
  const file = new File([content], name, { type: 'application/json' });
  Object.defineProperty(file, 'size', { value: size });
  Object.defineProperty(file, 'stream', {
    value: () => ({
      getReader: () => new MockReadableStreamDefaultReader(content)
    })
  });
  return file;
};

// Helper to create a mock service instance
const createMockServiceInstance = () => ({
  processFile: vi.fn(),
  wouldFilterFile: vi.fn(),
  getConfig: vi.fn()
});

describe('FileUpload Component', () => {
  let mockServiceInstance: ReturnType<typeof createMockServiceInstance>;

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    
    // Create fresh mock service instance
    mockServiceInstance = createMockServiceInstance();
    (FileProcessingService as any).mockImplementation(() => mockServiceInstance);
    
    // Reset to default successful behavior
    mockServiceInstance.processFile.mockResolvedValue({
      success: true,
      file: createMockFile('test.json', 100),
      wasFiltered: false,
      originalSize: 100,
      finalSize: 100
    });
    mockServiceInstance.wouldFilterFile.mockReturnValue(false);
  });

  it('renders upload area with correct text', () => {
    const mockOnFileSelect = vi.fn();
    render(<FileUpload onFileSelect={mockOnFileSelect} />);
    
    expect(screen.getByText(/Drop your JSON file here or click to browse/)).toBeInTheDocument();
  });

  it('renders file input with correct attributes', () => {
    const mockOnFileSelect = vi.fn();
    const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} accept=".json" maxSize={1024} />);
    
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeInTheDocument();
    expect(fileInput.accept).toBe('.json');
  });

  it('displays uploaded file information', async () => {
    const mockOnFileSelect = vi.fn();
    const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} />);
    
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const validFile = createMockFile('test.json', 1024);
    
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    // Check that the file name appears (regardless of validation state)
    expect(await screen.findByText(/test\.json/)).toBeInTheDocument();
  });

  it('shows selected file information', async () => {
    const mockOnFileSelect = vi.fn();
    const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} />);
    
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const validFile = createMockFile('test.json', 1024);
    
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    expect(await screen.findByText('✓ test.json')).toBeInTheDocument();
    expect(await screen.findByText(/Size: 0\.0MB/)).toBeInTheDocument();
  });

  describe('File Filtering Functionality', () => {
    it('processes small files without filtering', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={1024} />); // Use small size for testing
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const smallFile = createMockFile('small.json', 100); // 100 bytes - small file
      
      // Mock service to not filter small files
      mockServiceInstance.wouldFilterFile.mockReturnValue(false);
      mockServiceInstance.processFile.mockResolvedValue({
        success: true,
        file: smallFile,
        wasFiltered: false,
        originalSize: 100,
        finalSize: 100
      });
      
      fireEvent.change(fileInput, { target: { files: [smallFile] } });
      
      await waitFor(() => {
        expect(mockOnFileSelect).toHaveBeenCalledWith(smallFile);
      });
      
      expect(mockServiceInstance.processFile).toHaveBeenCalledWith(smallFile);
      expect(mockServiceInstance.wouldFilterFile).toHaveBeenCalledWith(smallFile);
    });

    it('shows processing indicator for large files', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const largeFile = createMockFile('large.json', 800); // 800 bytes - large for test
      
      // Mock large file filtering with delay
      mockServiceInstance.wouldFilterFile.mockReturnValue(true);
      mockServiceInstance.processFile.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({
          success: true,
          file: largeFile,
          wasFiltered: true,
          originalSize: 800,
          finalSize: 200
        }), 100))
      );
      
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      
      // Should show processing indicator
      expect(await screen.findByText('⏳ Processing large file...')).toBeInTheDocument();
      expect(await screen.findByText('Filtering data for upload')).toBeInTheDocument();
      
      // Wait for processing to complete
      await waitFor(() => {
        expect(mockOnFileSelect).toHaveBeenCalled();
      }, { timeout: 500 });
    });

    it('processes large files with filtering successfully', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const largeFile = createMockFile('large.json', 800);
      const filteredFile = createMockFile('large.json', 200);
      
      mockServiceInstance.wouldFilterFile.mockReturnValue(true);
      mockServiceInstance.processFile.mockResolvedValue({
        success: true,
        file: filteredFile,
        wasFiltered: true,
        originalSize: 800,
        finalSize: 200
      });
      
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      
      await waitFor(() => {
        expect(mockOnFileSelect).toHaveBeenCalledWith(filteredFile);
      });
      
      expect(mockServiceInstance.processFile).toHaveBeenCalledWith(largeFile);
    });
    it('handles processing errors gracefully', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={100 * 1024 * 1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const largeFile = createMockFile('large.json', 15 * 1024 * 1024);
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockRejectedValue(new Error('Filtering failed'));
      
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      
      // Should show error message
      expect(await screen.findByText('Filtering failed')).toBeInTheDocument();
      
      // Should not call onFileSelect
      expect(mockOnFileSelect).not.toHaveBeenCalled();
    });

    it('handles early exit error with helpful message', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={100 * 1024 * 1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const largeFile = createMockFile('huge.json', 200 * 1024 * 1024);
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockRejectedValue(
        new Error("Filtered file would exceed maximum size (100.0MB). Please pre-filter with: grep 'predicted_' huge.json > filtered.json")
      );
      
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      
      // Should show helpful error message with grep command
      const errorMessage = await screen.findByText(/Filtered file would exceed maximum size/);
      expect(errorMessage).toBeInTheDocument();
      expect(errorMessage.textContent).toContain("grep 'predicted_'");
      expect(errorMessage.textContent).toContain('> filtered.json');
    });

    it('shows file info after successful filtering', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={100 * 1024 * 1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const largeFile = createMockFile('large.json', 15 * 1024 * 1024);
      const filteredFile = createMockFile('large.json', 2 * 1024 * 1024);
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockResolvedValue(filteredFile);
      
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      
      // Wait for processing to complete and check file info display
      await waitFor(() => {
        expect(screen.getByText('✓ large.json')).toBeInTheDocument();
      });
      
      // Note: The displayed size should be the original file size from the selected file state
      expect(screen.getByText(/Size: 15\.0MB/)).toBeInTheDocument();
    });

    it('handles drag and drop with large files', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={100 * 1024 * 1024} />);
      
      const dropArea = container.querySelector('.upload-area') as HTMLElement;
      const largeFile = createMockFile('dropped-large.json', 20 * 1024 * 1024);
      const filteredFile = createMockFile('dropped-large.json', 3 * 1024 * 1024);
      
      (shouldFilterFile as any).mockReturnValue(true);
      (processFileForUpload as any).mockResolvedValue(filteredFile);
      
      // Simulate drag and drop
      const dropEvent = new DragEvent('drop', {
        dataTransfer: {
          files: [largeFile]
        } as any
      });
      
      fireEvent(dropArea, dropEvent);
      
      await waitFor(() => {
        expect(mockOnFileSelect).toHaveBeenCalledWith(filteredFile);
      });
    });
    it('handles processing errors gracefully', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const largeFile = createMockFile('large.json', 800);
      
      mockServiceInstance.wouldFilterFile.mockReturnValue(true);
      mockServiceInstance.processFile.mockResolvedValue({
        success: false,
        error: 'Processing failed',
        wasFiltered: false,
        originalSize: 800,
        finalSize: 0
      });
      
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      
      // Should show error message
      expect(await screen.findByText('Processing failed')).toBeInTheDocument();
      expect(mockOnFileSelect).not.toHaveBeenCalled();
    });

    it('handles absolute maximum file size limit', async () => {
      const mockOnFileSelect = vi.fn();
      const { container } = render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={1024} />);
      
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const massiveFile = createMockFile('massive.json', 150000);
      
      mockServiceInstance.processFile.mockResolvedValue({
        success: false,
        error: 'File too large (146.5KB). Maximum allowed for processing is 100KB. Please pre-filter with: grep \'predicted_\' massive.json > filtered.json',
        wasFiltered: false,
        originalSize: 150000,
        finalSize: 0
      });
      
      fireEvent.change(fileInput, { target: { files: [massiveFile] } });
      
      const errorMessage = await screen.findByText(/File too large/);
      expect(errorMessage).toBeInTheDocument();
      expect(mockOnFileSelect).not.toHaveBeenCalled();
    });
  });
});
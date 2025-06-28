import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { FileUpload } from '../FileUpload';

// Mock file for testing
const createMockFile = (name: string, size: number): File => {
  const file = new File(['test content'], name, { type: 'application/json' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('FileUpload Component', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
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
});
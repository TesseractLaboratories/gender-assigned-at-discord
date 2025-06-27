import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FileUpload } from '../FileUpload';

// Mock file for testing
const createMockFile = (name: string, size: number): File => {
  const file = new File(['test content'], name, { type: 'application/json' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('FileUpload Component', () => {
  it('renders upload area with correct text', () => {
    const mockOnFileSelect = vi.fn();
    render(<FileUpload onFileSelect={mockOnFileSelect} />);
    
    expect(screen.getByText(/Drop your JSON file here or click to browse/)).toBeInTheDocument();
  });

  it('displays error for oversized file', () => {
    const mockOnFileSelect = vi.fn();
    render(<FileUpload onFileSelect={mockOnFileSelect} maxSize={1024} />);
    
    const fileInput = screen.getByRole('textbox', { hidden: true }) as HTMLInputElement;
    const oversizedFile = createMockFile('large.json', 2048);
    
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });
    
    expect(screen.getByText(/File size.*exceeds maximum/)).toBeInTheDocument();
    expect(mockOnFileSelect).not.toHaveBeenCalled();
  });

  it('calls onFileSelect for valid file', () => {
    const mockOnFileSelect = vi.fn();
    render(<FileUpload onFileSelect={mockOnFileSelect} />);
    
    const fileInput = screen.getByRole('textbox', { hidden: true }) as HTMLInputElement;
    const validFile = createMockFile('test.json', 1024);
    
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    expect(mockOnFileSelect).toHaveBeenCalledWith(validFile);
  });

  it('shows selected file information', () => {
    const mockOnFileSelect = vi.fn();
    render(<FileUpload onFileSelect={mockOnFileSelect} />);
    
    const fileInput = screen.getByRole('textbox', { hidden: true }) as HTMLInputElement;
    const validFile = createMockFile('test.json', 1024);
    
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    expect(screen.getByText('✓ test.json')).toBeInTheDocument();
    expect(screen.getByText(/Size: 0\.0MB/)).toBeInTheDocument();
  });
});
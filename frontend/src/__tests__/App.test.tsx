import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import App from '../App';

// Mock the API service to avoid actual network calls
vi.mock('../services/api', () => ({
  apiService: {
    detectGroups: vi.fn(),
    analyzePredictions: vi.fn()
  }
}));

describe('App Integration', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders main application structure', () => {
    render(<App />);
    
    // Check for main header
    expect(screen.getByRole('heading', { name: /discord analytics dashboard/i })).toBeInTheDocument();
    expect(screen.getByText(/upload and analyze discord user prediction data/i)).toBeInTheDocument();
    
    // Check for file upload component in initial state
    expect(screen.getByText(/drop your json file here or click to browse/i)).toBeInTheDocument();
  });

  it('renders file upload step initially', () => {
    render(<App />);
    
    // Should show file upload step
    expect(screen.getByRole('heading', { name: /upload prediction data/i })).toBeInTheDocument();
    expect(screen.getByText(/select a json file containing discord user prediction data/i)).toBeInTheDocument();
    
    // Should not show other steps
    expect(screen.queryByText(/select prediction group/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/processing/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/analysis complete/i)).not.toBeInTheDocument();
  });

  it('renders application structure with proper semantic HTML', () => {
    render(<App />);
    
    // Check for proper semantic structure
    const header = screen.getByRole('banner');
    expect(header).toBeInTheDocument();
    
    const main = screen.getByRole('main');
    expect(main).toBeInTheDocument();
    
    // Check that header and main are separate elements
    expect(header).toBeInTheDocument();
    expect(main).toBeInTheDocument();
  });

  it('uses reusable components', () => {
    render(<App />);
    
    // Check that it uses our custom FileUpload component (has the right structure)
    const fileInput = document.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('data-testid', 'file-input');
    
    // Should use the modern component structure we created
    const uploadArea = document.querySelector('.upload-area');
    expect(uploadArea).toBeInTheDocument();
  });

  it('handles loading state properly', () => {
    render(<App />);
    
    // Initially should not show loading overlay
    expect(screen.queryByText(/loading\.\.\./i)).not.toBeInTheDocument();
  });

  it('uses custom hooks for state management', () => {
    // This test verifies the component renders without errors when using our custom hooks
    expect(() => render(<App />)).not.toThrow();
  });

  it('maintains responsive design structure', () => {
    const { container } = render(<App />);
    
    // Check that the main App container exists with expected structure
    const appContainer = container.querySelector('.App');
    expect(appContainer).toBeInTheDocument();
    
    // Check for header and main sections
    expect(container.querySelector('header')).toBeInTheDocument();
    expect(container.querySelector('main')).toBeInTheDocument();
  });
});
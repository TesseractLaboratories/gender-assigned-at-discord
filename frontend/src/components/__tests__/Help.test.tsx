import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Help } from '../Help';

describe('Help Component', () => {
  beforeEach(() => {
    cleanup();
  });

  it('renders help page with all sections', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    // Check header
    expect(screen.getByText('Help & Information')).toBeInTheDocument();
    expect(screen.getByText('← Back')).toBeInTheDocument();
    
    // Check all section headings
    expect(screen.getByText('Should you trust this page?')).toBeInTheDocument();
    expect(screen.getByText('How do I get my data from Discord?')).toBeInTheDocument();
    expect(screen.getByText('My file doesn\'t have stuff in it?')).toBeInTheDocument();
    expect(screen.getByText('How do the tables work?')).toBeInTheDocument();
    expect(screen.getByText('How does the simple graph work?')).toBeInTheDocument();
    expect(screen.getByText('How does the advanced graph work?')).toBeInTheDocument();
  });

  it('calls onClose when back button is clicked', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    const backButton = screen.getByText('← Back');
    fireEvent.click(backButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('displays code snippets with proper styling', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    // Check for grep command
    expect(screen.getByText(/grep "predicted_"/)).toBeInTheDocument();
    
    // Check for Discord settings path
    expect(screen.getByText(/Settings > Privacy & Safety > Request All My Data/)).toBeInTheDocument();
  });

  it('displays external link to Benjojo credit', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    const creditLink = screen.getByRole('link', { name: /Benjojo/ });
    expect(creditLink).toBeInTheDocument();
    expect(creditLink).toHaveAttribute('href', 'https://benjojo.co.uk/u/benjojo/h/3RDQ97768tt28Tk321');
    expect(creditLink).toHaveAttribute('target', '_blank');
    expect(creditLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('contains security warning content', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    // Check for key security warning phrases
    expect(screen.getByText(/Absolutely not/)).toBeInTheDocument();
    expect(screen.getByText(/no persistence layer/)).toBeInTheDocument();
    expect(screen.getByText(/only encryption this webapp uses/)).toBeInTheDocument();
  });

  it('contains data extraction instructions', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    // Check for Discord data request instructions
    expect(screen.getByText(/Request All My Data/)).toBeInTheDocument();
    expect(screen.getByText(/activity\/analytics\/events/)).toBeInTheDocument();
    expect(screen.getByText(/don't open a GB\+ file in a normal text editor/)).toBeInTheDocument();
  });

  it('explains table and graph functionality', () => {
    const mockOnClose = vi.fn();
    render(<Help onClose={mockOnClose} />);
    
    // Check for table explanations
    expect(screen.getByText(/basic columns are the date of the prediction/)).toBeInTheDocument();
    expect(screen.getByText(/add up to 100%/)).toBeInTheDocument();
    
    // Check for graph explanations
    expect(screen.getByText(/stacked bar chart/)).toBeInTheDocument();
    expect(screen.getByText(/size of each color represents the proportion/)).toBeInTheDocument();
    expect(screen.getByText(/grey dotted line shows how confident/)).toBeInTheDocument();
  });
});
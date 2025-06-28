import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Alert } from '../Alert';

describe('Alert Component', () => {
  beforeEach(() => {
    cleanup();
  });
  it('renders with error variant', () => {
    render(<Alert variant="error">Error message</Alert>);
    
    const alert = screen.getByText(/error message/i);
    expect(alert.closest('.alert')).toHaveClass('alert', 'alert--error');
  });

  it('renders with success variant', () => {
    render(<Alert variant="success">Success message</Alert>);
    
    const alert = screen.getByText(/success message/i);
    expect(alert.closest('.alert')).toHaveClass('alert', 'alert--success');
  });

  it('renders with info variant', () => {
    render(<Alert variant="info">Info message</Alert>);
    
    const alert = screen.getByText(/info message/i);
    expect(alert.closest('.alert')).toHaveClass('alert', 'alert--info');
  });

  it('renders with warning variant', () => {
    render(<Alert variant="warning">Warning message</Alert>);
    
    const alert = screen.getByText(/warning message/i);
    expect(alert.closest('.alert')).toHaveClass('alert', 'alert--warning');
  });

  it('renders without close button by default', () => {
    render(<Alert variant="error">Error message</Alert>);
    
    const closeButton = screen.queryByRole('button', { name: /close alert/i });
    expect(closeButton).not.toBeInTheDocument();
  });

  it('renders with close button when onClose is provided', () => {
    const handleClose = vi.fn();
    render(<Alert variant="error" onClose={handleClose}>Error message</Alert>);
    
    const closeButton = screen.getByRole('button', { name: /close alert/i });
    expect(closeButton).toBeInTheDocument();
    expect(closeButton).toHaveTextContent('×');
  });

  it('calls onClose when close button is clicked', () => {
    const handleClose = vi.fn();
    const { container } = render(<Alert variant="error" onClose={handleClose}>Error message</Alert>);
    
    const closeButton = container.querySelector('.alert__close') as HTMLButtonElement;
    fireEvent.click(closeButton);
    
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('renders complex content', () => {
    render(
      <Alert variant="info">
        <strong>Important:</strong> This is a <em>complex</em> message.
      </Alert>
    );
    
    expect(screen.getByText('Important:')).toBeInTheDocument();
    expect(screen.getByText('complex')).toBeInTheDocument();
    expect(screen.getByText(/this is a.*message/i)).toBeInTheDocument();
  });

  it('merges custom className with generated classes', () => {
    const { container } = render(<Alert variant="error" className="custom-alert">Custom message</Alert>);
    
    const alert = container.querySelector('.alert') as HTMLElement;
    expect(alert).toHaveClass('alert', 'alert--error', 'custom-alert');
  });

  it('supports all variant types', () => {
    const variants = ['error', 'success', 'info', 'warning'] as const;
    
    variants.forEach(variant => {
      const { container, unmount } = render(<Alert variant={variant}>{variant} message</Alert>);
      
      const alert = container.querySelector('.alert') as HTMLElement;
      expect(alert).toHaveClass(`alert--${variant}`);
      
      unmount();
    });
  });
});
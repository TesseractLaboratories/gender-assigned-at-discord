import React from 'react';

// Alert variant types - similar to enum in Java
type AlertVariant = 'error' | 'success' | 'info' | 'warning';

// Props interface - similar to constructor parameters in Java
interface AlertProps {
  variant: AlertVariant;
  children: React.ReactNode;
  className?: string;
  onClose?: () => void;
}

// Reusable Alert component - consolidates all alert styling and behavior
// This eliminates duplicate alert styles scattered across the codebase
export const Alert: React.FC<AlertProps> = React.memo(({
  variant,
  children,
  className = '',
  onClose
}) => {
  // Generate CSS classes based on props - similar to builder pattern in Java
  const getAlertClasses = (): string => {
    const baseClasses = 'alert';
    const variantClass = `alert--${variant}`;
    
    return [baseClasses, variantClass, className]
      .filter(Boolean)
      .join(' ');
  };

  return (
    <div className={getAlertClasses()}>
      <div className="alert__content">
        {children}
      </div>
      {onClose && (
        <button
          className="alert__close"
          onClick={onClose}
          aria-label="Close alert"
        >
          ×
        </button>
      )}
    </div>
  );
});
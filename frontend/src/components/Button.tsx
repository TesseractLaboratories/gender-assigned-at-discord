import React from 'react';

// Button variant types - similar to enum in Java
type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger';
type ButtonSize = 'small' | 'medium' | 'large';

// Props interface - similar to constructor parameters in Java
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

// Reusable Button component - consolidates all button styling logic
// This eliminates duplicate button styles scattered across the codebase
export const Button: React.FC<ButtonProps> = React.memo(({
  variant = 'primary',
  size = 'medium',
  children,
  className = '',
  disabled,
  ...props
}) => {
  // Generate CSS classes based on props - similar to builder pattern in Java
  const getButtonClasses = (): string => {
    const baseClasses = 'button';
    const variantClass = `button--${variant}`;
    const sizeClass = `button--${size}`;
    const disabledClass = disabled ? 'button--disabled' : '';
    
    return [baseClasses, variantClass, sizeClass, disabledClass, className]
      .filter(Boolean)
      .join(' ');
  };

  return (
    <button
      className={getButtonClasses()}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
});
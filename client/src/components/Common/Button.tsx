import React from 'react';
import styles from './Button.module.css';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'outline' | 'destructive' | 'default' | 'secondary' | 'success';
  size?: 'sm' | 'default';
  disabled?: boolean;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
}

export function Button({
  children,
  variant = 'primary',
  size = 'default',
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}: ButtonProps) {
  const baseClass = styles.button;
  const variantClass = styles[`button${variant.charAt(0).toUpperCase() + variant.slice(1)}`] || styles.buttonPrimary;
  const sizeClass = size === 'sm' ? styles.buttonSmall : styles.buttonDefault;
  
  const buttonClasses = `${baseClass} ${variantClass} ${sizeClass} ${className}`.trim();

  return (
    <button
      type={type}
      className={buttonClasses}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
}

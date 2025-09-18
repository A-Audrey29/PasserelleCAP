import React from 'react';
import styles from './Input.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  type?: string;
  disabled?: boolean;
}

export function Input({
  label,
  className = '',
  type = 'text',
  disabled = false,
  ...props
}: InputProps) {
  const inputClasses = `${styles.input} ${className}`.trim();

  return (
    <div className={styles.inputGroup}>
      {label && <label htmlFor={props.id || props.name}>{label}</label>}
      <input
        type={type}
        className={inputClasses}
        disabled={disabled}
        {...props}
      />
    </div>
  );
}

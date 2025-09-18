import React from 'react';
import styles from './Input.module.css'; // Reusing input styles for consistency

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: SelectOption[];
  className?: string;
  disabled?: boolean;
}

export function Select({
  label,
  name,
  value,
  onChange,
  options,
  className = '',
  disabled = false,
  ...props
}: SelectProps) {
  const selectClasses = `${styles.input} ${className}`.trim(); // Reusing input styles

  return (
    <div className={styles.inputGroup}> {/* Reusing inputGroup for label/select pairing */}
      {label && <label htmlFor={name}>{label}</label>}
      <select
        name={name}
        id={name} // Use name as id for htmlFor
        value={value}
        onChange={onChange}
        className={selectClasses}
        disabled={disabled}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

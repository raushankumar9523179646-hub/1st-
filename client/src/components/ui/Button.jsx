import React from 'react';

const VARIANT_CLASS = {
  primary: 'glass-btn',
  secondary: 'glass-btn-outline',
  outline: 'glass-btn-outline',
  ghost: 'glass-btn-ghost',
};

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  className = '',
  ...props
}) {
  const baseClass = VARIANT_CLASS[variant] || VARIANT_CLASS.primary;
  return (
    <button
      type={type}
      className={`${baseClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

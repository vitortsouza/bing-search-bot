import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md';
}

const Button: React.FC<ButtonProps> = ({
  children,
  type = 'button',
  size = 'md',
  className = '',
  disabled = false,
  ...rest
}) => {
  const sizeClasses =
    size === 'sm' ? 'px-3 py-1 text-sm' : 'px-5 py-2 text-lg';
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      className={`bg-orange-300 text-[#242424] rounded-md ${sizeClasses} transition-colors ${
        disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:bg-[#ff982a]'
      } ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;

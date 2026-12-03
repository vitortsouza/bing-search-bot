import React from 'react';

interface ButtonProps {
  onClick?: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
  size?: 'sm' | 'md';
}

const Button: React.FC<ButtonProps> = ({
  onClick,
  disabled = false,
  children,
  type = 'button',
  size = 'md',
}) => {
  const sizeClasses =
    size === 'sm' ? 'px-3 py-1 text-sm' : 'px-5 py-2 text-lg';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`bg-orange-300 text-[#242424] rounded-md ${sizeClasses} transition-colors ${
        disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:bg-[#ff982a]'
      }`}
    >
      {children}
    </button>
  );
};

export default Button;

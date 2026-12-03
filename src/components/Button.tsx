import React from 'react';

interface ButtonProps {
  onClick?: () => void;
  text?: string;
  disabled?: boolean;
  children?: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
}

const Button: React.FC<ButtonProps> = ({
  onClick,
  text,
  disabled = false,
  children,
  type = 'button',
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`bg-orange-300 text-[#242424] rounded-md px-5 py-2 text-lg transition-colors ${
        disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'cursor-pointer hover:bg-[#ff982a]'
      }`}
    >
      {children ? children : text}
    </button>
  );
};

export default Button;

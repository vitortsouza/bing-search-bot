import React, { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const Input: React.FC<InputProps> = ({ label, type, error, id, ...rest }) => {
  const errorId = `${id ?? 'input'}-error`;
  return (
    <div className="flex flex-col justify-center items-center gap-2">
      <label htmlFor={id} className="text-black dark:text-white">
        {label}
      </label>
      <input
        {...rest}
        id={id}
        type={type ?? 'text'}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="w-40 md:w-64 bg-white dark:bg-[#242424] text-black dark:text-white p-2 text-base border border-[#fdba74] rounded-md focus:outline-none focus:ring-1 focus:ring-[#ffa13d]"
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-red-600 dark:text-red-400 max-w-64 text-center"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;

import React, { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const Input: React.FC<InputProps> = ({ label, type, ...rest }) => {
  return (
    <div className='flex flex-col justify-center items-center gap-2'>
      <label htmlFor={rest.id} className='text-black dark:text-white'>{label}</label>
      <input
        {...rest}
        type={type ?? 'text'}
        className='w-40 md:w-64 bg-white dark:bg-[#242424] text-black dark:text-white p-2 text-base border border-[#fdba74] rounded-md focus:outline-none focus:ring-1 focus:ring-[#ffa13d]'
      />
    </div>
  );
};

export default Input;

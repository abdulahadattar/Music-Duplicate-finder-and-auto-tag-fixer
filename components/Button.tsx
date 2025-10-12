import React from 'react';

// Define the props for the Button component
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  loading?: boolean;
  loadingText?: string;
  variant?: 'gradient'; // Can be extended later
  color?: 'cyan-violet' | 'teal-sky';
  icon?: React.ReactNode;
}

// Spinner SVG component to be used inside the button
const Spinner: React.FC = () => (
  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);


export const Button: React.FC<ButtonProps> = ({
  children,
  loading = false,
  loadingText = 'Loading...',
  variant = 'gradient',
  color = 'cyan-violet',
  icon,
  className,
  ...props
}) => {
  // Base classes for all buttons
  const baseClasses = "w-full flex items-center justify-center gap-2 font-bold py-3 px-4 rounded-lg shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:saturate-50";

  // Classes specific to the gradient variant
  const gradientClasses = {
    'cyan-violet': 'bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-600 hover:to-violet-700 text-white',
    'teal-sky': 'bg-gradient-to-r from-teal-500 to-sky-600 hover:from-teal-600 hover:to-sky-700 text-white',
  };
  
  // Combine all classes
  const combinedClasses = [
    baseClasses,
    variant === 'gradient' ? gradientClasses[color] : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button className={combinedClasses} disabled={loading || props.disabled} {...props}>
      {loading ? (
        <>
          <Spinner />
          {loadingText}
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
};

import React, { ErrorInfo, ReactNode } from 'react';
import Button from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="font-sans flex flex-col items-center justify-center min-h-screen gap-4 p-6 bg-white dark:bg-[#121212] text-black dark:text-white">
          <h1 className="text-2xl font-bold text-orange-600 dark:text-orange-300">
            Something went wrong.
          </h1>
          <p className="text-sm text-center max-w-md">
            The app hit an unexpected error. Reload the page to try again.
          </p>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;

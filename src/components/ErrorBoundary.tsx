import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#E9E4D9] text-[#292B25] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#EFEBE2] border border-[#CFC8BA] rounded-sm p-6 space-y-4">
            <h1 className="font-editorial text-2xl font-medium text-[#292B25]">
              Unable to load poll view
            </h1>
            <p className="text-sm text-[#54564D] leading-relaxed">
              Janmat encountered an unexpected error. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] w-full px-5 py-2.5 rounded-sm bg-[#292B25] hover:bg-[#1B1D19] text-[#E9E4D9] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer transition-colors"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

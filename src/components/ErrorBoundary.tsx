import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div 
          className="min-h-[400px] flex items-center justify-center p-6 bg-red-50/30 border border-red-100 rounded-3xl m-4"
          role="alert"
          aria-live="assertive"
        >
          <div className="text-center max-w-md space-y-4">
            <div className="inline-flex p-4 bg-red-50 text-red-600 rounded-full">
              <AlertTriangle className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 font-sans tracking-tight">
              Something went wrong.
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed font-sans max-w-sm mx-auto">
              {this.state.error?.message || 'An unexpected runtime anomaly occurred.'}
            </p>
            <div className="pt-2">
              <button
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                aria-label="Reload and try again"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Reload Application
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

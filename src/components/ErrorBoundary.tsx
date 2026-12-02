import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { Language } from '../types';

interface ErrorBoundaryProps {
  language: Language;
  resetKey?: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Deen360 view error:', error, info.componentStack);
    const msg = error?.message || '';
    const isStaleBundle =
      msg.includes("reading 'useState'") ||
      msg.includes("reading 'useEffect'") ||
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed');
    if (isStaleBundle && typeof window !== 'undefined') {
      try {
        const key = 'deen360_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      const isBn = this.props.language === 'bn';
      return (
        <div
          role="alert"
          className="d360-card max-w-lg mx-auto my-8 rounded-2xl p-6 text-center space-y-4"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold">
              {isBn ? 'কিছু একটা সমস্যা হয়েছে' : 'Something went wrong'}
            </h2>
            <p className="text-sm text-[var(--d360-text-secondary)]">
              {isBn
                ? 'এই অংশটি দেখাতে অস্থায়ী সমস্যা হয়েছে। নিচের বাটনে ট্যাপ করে আবার লোড করুন।'
                : 'This view encountered a temporary issue. Tap below to reload it safely.'}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-5 text-sm font-semibold text-white transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{isBn ? 'আবার লোড করুন' : 'Reload view'}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

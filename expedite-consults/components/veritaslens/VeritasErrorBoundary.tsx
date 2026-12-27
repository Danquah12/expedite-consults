'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTabName?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class VeritasErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('VeritasLens Component Caught Error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 my-6 bg-slate-900/95 border border-rose-800/80 rounded-2xl text-center space-y-4 max-w-2xl mx-auto shadow-2xl animate-fade-in">
          <div className="w-12 h-12 mx-auto rounded-xl vl-badge-bad flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="vl-display text-lg font-semibold text-[var(--vl-fg)]">
              {this.props.fallbackTabName || 'Module'} encountered a display issue
            </h3>
            <p className="text-xs text-[var(--vl-muted)]">
              {this.state.error?.message || 'An unexpected rendering state occurred. Your data is safe.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={this.handleReload}
              className="px-4 py-2 vl-btn-primary border rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset &amp; reload view</span>
            </button>
            <button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.href = '/veritaslens';
                }
              }}
              className="px-4 py-2 vl-btn-secondary border rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Return to dashboard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

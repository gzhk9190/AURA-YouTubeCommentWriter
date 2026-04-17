/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-8 flex-col text-center">
          <h2 className="text-3xl font-bold mb-4">Architectural Integrity Compromised</h2>
          <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-xl max-w-2xl mb-6">
            <p className="font-mono text-sm text-red-500 mb-2 uppercase tracking-widest text-[10px]">Error Trace</p>
            <pre className="text-xs text-left overflow-auto max-h-40 text-red-400">
              {this.state.error?.message}
            </pre>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform"
          >
            Re-initialize AUTH
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

"use client";

import { Component, ReactNode, ErrorInfo } from "react";

/**
 * Class-based React Error Boundary. Catches exceptions thrown by child
 * components during render, in lifecycle methods, and in constructors —
 * wrapping each booking card so one bad card can't crash the whole page.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary] caught an error:", error, errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-error bg-error-container/20 p-6 text-center my-2">
          <span className="material-symbols-outlined text-[32px] text-error mb-2">error</span>
          <h3 className="font-headline-sm text-headline-sm text-error">Unable to load this booking</h3>
          <p className="mt-1 font-body-sm text-body-sm text-error/70">
            Please refresh the page or open the booking directly.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

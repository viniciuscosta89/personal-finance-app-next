'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** Shown above the "Try again" button when a child throws. */
  fallback?: ReactNode;
  /** Called when the user clicks "Try again", before re-rendering. */
  onReset?: () => void;
};

type State = { error: Error | null };

/** Catches render errors in a block of the page and lets the user retry. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  reset = () => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-lg bg-white p-6 text-grey-900"
      >
        {this.props.fallback ?? <p>Something went wrong.</p>}
        <button
          type="button"
          onClick={this.reset}
          className="rounded-lg bg-grey-900 px-4 py-2 text-white"
        >
          Try again
        </button>
      </div>
    );
  }
}

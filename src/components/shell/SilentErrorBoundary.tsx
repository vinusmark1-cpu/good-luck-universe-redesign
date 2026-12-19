import { Component, ReactNode } from 'react';
import { recordTelemetry } from '../../lib/telemetry';

interface SilentErrorBoundaryProps {
  /** Telemetry source label for the isolated widget. */
  name: string;
  /** When this value changes after a crash, the boundary resets and retries rendering. */
  resetKey?: string;
  children: ReactNode;
}

/**
 * v2.3: Isolation boundary for non-critical floating widgets (ProactiveFloatingDM,
 * PhotoCollectedModal). A crash inside the widget renders nothing instead of taking
 * down the whole AppShell, and is reported to the local telemetry ring buffer.
 */
export class SilentErrorBoundary extends Component<SilentErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    recordTelemetry('error', `SilentErrorBoundary:${this.props.name}`, error?.message || 'Widget render error');
  }

  componentDidUpdate(prevProps: SilentErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

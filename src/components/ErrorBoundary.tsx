import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** Shows a friendly message instead of a blank page when a screen crashes; details stay out of view. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Screen crashed:', error instanceof Error ? error.message : error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-serif font-medium text-foreground">Something went wrong</h1>
          <p className="text-muted-foreground">This page could not be shown. Please reload, or go back to the home page.</p>
          <div className="flex justify-center gap-3">
            <Button onClick={() => window.location.reload()}>Reload page</Button>
            <Button variant="outline" onClick={() => window.location.assign('/')}>Go to home</Button>
          </div>
        </div>
      </div>
    );
  }
}

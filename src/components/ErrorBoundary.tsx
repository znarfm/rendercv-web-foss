import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  compact?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Unhandled UI error:", error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    const title = this.props.fallbackTitle ?? "Something went wrong";
    const message = error.message || "An unexpected error occurred while rendering this view.";

    if (this.props.compact) {
      return (
        <div className="p-4">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>{title}</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              <p className="text-xs break-words">{message}</p>
              <div>
                <Button variant="outline" size="sm" onClick={this.handleReset}>
                  <RotateCcw className="size-3.5" />
                  Try again
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      );
    }

    return (
      <main className="flex min-h-dvh w-full items-center justify-center bg-background p-6 text-foreground">
        <div className="w-full max-w-md space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>{title}</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              <p className="text-xs break-words">{message}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={this.handleReset}>
                  <RotateCcw className="size-3.5" />
                  Try again
                </Button>
                <Button size="sm" onClick={() => window.location.reload()}>
                  Reload page
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      </main>
    );
  }
}

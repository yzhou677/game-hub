import { Component, ErrorInfo, Fragment, ReactNode } from "react";
import { sectionCopy } from "../constants/sectionCopy";
import SectionError from "./SectionError";

interface Props {
  children: ReactNode;
  message?: string;
}

interface State {
  hasError: boolean;
  resetKey: number;
}

class SectionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, resetKey: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Section render error", error, info);
  }

  private handleRetry = () => {
    this.setState((state) => ({
      hasError: false,
      resetKey: state.resetKey + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <SectionError
          message={this.props.message ?? sectionCopy.couldntLoadGames}
          onRetry={this.handleRetry}
        />
      );
    }

    return <Fragment key={this.state.resetKey}>{this.props.children}</Fragment>;
  }
}

export default SectionErrorBoundary;

import { Component } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container page-stack mt-4">
          <div className="card page-stack">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>Interface Error</strong>
                <div className="mt-1">{this.state.message}</div>
              </div>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reload View</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

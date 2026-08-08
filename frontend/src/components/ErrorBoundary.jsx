import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled render error:', error, info);
  }

  render() {
    // eslint-disable-next-line react/prop-types
    if (!this.state.error) return this.props.children;

    return (
      <div className="error-boundary">
        <h1>页面加载失败</h1>
        <p>请稍后重试。若持续失败，请检查后端服务是否可用。</p>
        <p className="error-boundary-detail">{String(this.state.error)}</p>
        <button onClick={() => window.location.reload()}>重新加载</button>
      </div>
    );
  }
}

export default ErrorBoundary;

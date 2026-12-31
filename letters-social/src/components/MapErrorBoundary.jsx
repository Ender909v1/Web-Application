import { Component } from "react";

export default class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="api-error" role="alert">
          <p style={{ margin: "0 0 8px" }}>
            Không tải được mô-đun bản đồ (bộ nhớ đệm vừa thay đổi).
          </p>
          <button
            type="button"
            className="toolbar-btn toolbar-btn--primary"
            onClick={() => window.location.reload()}
          >
            Tải lại trang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

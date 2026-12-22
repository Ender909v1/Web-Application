function Footer({ onOpenFeedback }) {
  return (
    <footer className="footer">
      <div className="footer-inner footer-inner--compact">
        <p className="footer-copy">© 2026 | Letters Social Mini</p>
        <button
          type="button"
          className="footer-feedback-link"
          onClick={onOpenFeedback}
        >
          Góp ý ứng dụng
        </button>
      </div>
    </footer>
  );
}

export default Footer;

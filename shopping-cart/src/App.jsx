import { useState } from "react";
import ProductCard from "./components/ProductCard";
import CartSummary from "./components/CartSummary";

function App() {
  const [selectedProducts, setSelectedProducts] = useState([]);

  function handleSelect(product) {
    setSelectedProducts(prev => [...prev, product]);
  }

  function handleClear() { setSelectedProducts([]); }

  const total = selectedProducts.reduce(
    (sum, product) => sum + product.price, 0
  );

  return (
    <main className="page">
      <h1>SHOPPING CART MINI</h1>
      <h2>Danh sách sản phẩm</h2>
      <div className="product-grid">
        <ProductCard name="Laptop Dell" price={15000000}
          description="Laptop dành cho lập trình viên" category="Laptop"
          onSelect={handleSelect} />
        <ProductCard name="Samsung Galaxy" price={8000000}
          description="Điện thoại thông minh" category="Điện thoại"
          onSelect={handleSelect} />
        <ProductCard name="Chuột Logitech" price={500000}
          description="Chuột máy tính không dây" category="Phụ kiện"
          onSelect={handleSelect} />
      </div>
      <CartSummary selectedProducts={selectedProducts}
        total={total} onClear={handleClear} />
      <a
        href="/Web-Application/"
        className="back-home-fab"
        aria-label="Quay về trang chủ"
        title="Quay về trang chủ"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      </a>
    </main>
  );
}
export default App;

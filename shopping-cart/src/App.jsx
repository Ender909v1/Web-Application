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
    </main>
  );
}
export default App;

import { useState } from "react";
import ProductCard from "./component/ProductCard";
import "./App.css";

const products = [
  { id: 1, name: "Áo thun basic", price: 150000, description: "Cotton 100%, thoáng mát", category: "Thời trang" },
  { id: 2, name: "Quần jean slim", price: 350000, description: "Co giãn nhẹ, form ôm", category: "Thời trang" },
  { id: 3, name: "Tai nghe Bluetooth", price: 590000, description: "Pin 20 giờ, chống ồn", category: "Điện tử" },
  { id: 4, name: "Chuột không dây", price: 220000, description: "Kết nối 2.4GHz, êm tay", category: "Điện tử" },
  { id: 5, name: "Bình giữ nhiệt", price: 180000, description: "Inox 304, dung tích 500ml", category: "Gia dụng" },
  { id: 6, name: "Sổ tay A5", price: 45000, description: "200 trang, giấy kẻ dòng", category: "Văn phòng phẩm" },
];

function App() {
  const [selectedIds, setSelectedIds] = useState([]);

  const handleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const total = products
    .filter((p) => selectedIds.includes(p.id))
    .reduce((sum, p) => sum + p.price, 0);

  return (
    <main>
      <h1>Danh sách Sản phẩm</h1>
      <button className="total-btn">
        Tổng tiền ({selectedIds.length} sản phẩm): {total.toLocaleString("vi-VN")} đ
      </button>
      <div className="product-list">
        {products.map((p) => (
          <ProductCard
            key={p.id}
            id={p.id}
            name={p.name}
            price={p.price}
            description={p.description}
            category={p.category}
            selected={selectedIds.includes(p.id)}
            onSelect={handleSelect}
          />
        ))}
      </div>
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

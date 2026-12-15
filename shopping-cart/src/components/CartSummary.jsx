function CartSummary({ selectedProducts, total, onClear }) {
  return (
    <section className="cart-summary">
      <h2>Giỏ hàng của bạn</h2>
      <p>Số sản phẩm đã chọn: {selectedProducts.length}</p>
      <h3>Tổng tiền: {total.toLocaleString("vi-VN")} đ</h3>
      <h3>Danh sách sản phẩm đã chọn:</h3>
      {selectedProducts.length === 0 ? (
        <p>Chưa có sản phẩm nào.</p>
      ) : (
        <ul>
          {selectedProducts.map((product, index) => (
            <li key={index}>{product.name} - {product.price.toLocaleString("vi-VN")} đ</li>
          ))}
        </ul>
      )}
      <button onClick={onClear} disabled={selectedProducts.length === 0}>Xóa giỏ hàng</button>
    </section>
  );
}
export default CartSummary;

function ProductCard(props) {
  function handleClick() {
    props.onSelect({
      name: props.name,
      price: props.price,
      description: props.description,
      category: props.category
    });
  }
  return (
    <div className="product-card">
      <h2>{props.name}</h2>
      <p><strong>Đơn giá:</strong> {props.price.toLocaleString("vi-VN")} đ</p>
      <p><strong>Mô tả:</strong> {props.description}</p>
      <p><strong>Loại:</strong> {props.category}</p>
      <button onClick={handleClick}>Chọn sản phẩm</button>
    </div>
  );
}
export default ProductCard;

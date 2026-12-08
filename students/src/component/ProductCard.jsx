function ProductCard(props) {
    return (
        <div
            className={props.selected ? "product-card selected" : "product-card"}
            onClick={() => props.onSelect(props.id)}
        >
            <h2>{props.name}</h2>
            <p className="price">{props.price.toLocaleString("vi-VN")} đ</p>
            <p><strong>Loại: </strong>{props.category}</p>
            <p>{props.description}</p>
        </div>
    );
}
export default ProductCard;

function StudentCard(props) {
    console.log(props);

    return(
        <div className="card">
            <h2>{props.name}</h2>
            <p>
                <strong>Ngành: </strong>{props.major}
            </p>
            <p><strong>Email: </strong>{props.email}</p>
            <p><strong>SDT: </strong>{props.phone}</p>
        </div>
    );
}
export default StudentCard;
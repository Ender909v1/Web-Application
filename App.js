import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export default function App() {
  const [ds, setds] = useState([]);
  const [sv, setsv] = useState("");
  const [thongbao, setthongbao] = useState("");
  const [thanhcong, setthanhcong] = useState("");

  const them = () => {
    setthongbao("");
    setthanhcong("");
    
    if (sv.trim().length==0) {
      setthongbao("Vui lòng nhập tên sinh viên");
      return
    };

    setds([...ds, sv]);
    setthanhcong("Đã thêm")
  }
  return (
    <View style={styles.container}>
      <Text>Danh sách nhân viên</Text>
      <TextInput style={styles.input} value={sv} onChangeText={setsv} placeholder="Nhập tên sinh viên" />
      <Text style={{color:"red"}}>{thongbao}</Text>
      <Text style={{color:"green"}}>{thanhcong}</Text>
      <Pressable onPress={them} style={styles.button}>
        <Text style={styles.buttonText}>Thêm</Text>
      </Pressable>
      <StatusBar style="auto" />

      <View>
        <Text>Tổng số sinh viên: {ds.length}</Text>
        {ds.map((item, i) => (
          <Text key={i}>- {item}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 16,
    paddingTop: 48,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 8,
    marginVertical: 8,
  },
  button: {
    backgroundColor: "#2196F3",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
    marginBottom: 12,
  },
  redbutton: {
    backgroundColor: "#f32121",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
    marginBottom: 12,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  card: {
    margin: 16,
    padding: 8,
    borderWidth: 4,
    borderColor: "#20232a",
    borderRadius: 6,
    backgroundColor: "#61dafb",
    width: 300,
  },
});

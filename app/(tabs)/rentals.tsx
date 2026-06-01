import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
} from "react-native";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../firebaseConfig";

type Rental = {
  id: string;
  studentName: string;
  item: string;
  status: "rented" | "returned";
  createdAt: string;
  returnedAt?: string;
};

export default function RentalsScreen() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [studentName, setStudentName] = useState("");

  // 편집 모달
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editTarget, setEditTarget] = useState<Rental | null>(null);
  const [editName, setEditName] = useState("");
  const [editItem, setEditItem] = useState("");
  const [editDate, setEditDate] = useState("");

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "rentals"),
      (snapshot) => {
        const list: Rental[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as Rental[];
        setRentals(list);
      }
    );
    return () => unsubscribe();
  }, []);

  // 대여
  const rentItem = async (itemName: string, emoji: string) => {
    if (studentName.trim() === "") {
      Alert.alert("학생 이름을 입력하세요!");
      return;
    }
    await addDoc(collection(db, "rentals"), {
      studentName: studentName.trim(),
      item: `${emoji} ${itemName}`,
      status: "rented",
      createdAt: new Date().toLocaleString(),
    });
    Alert.alert(`${emoji} ${itemName} 대여 완료!`);
    setStudentName("");
  };

  // 반납
  const returnItem = async (id: string) => {
    await updateDoc(doc(db, "rentals", id), {
      status: "returned",
      returnedAt: new Date().toLocaleString(),
    });
    Alert.alert("✅ 반납 완료!");
  };

  // 편집 모달 열기
  const openEdit = (item: Rental) => {
    setEditTarget(item);
    setEditName(item.studentName);
    setEditItem(item.item);
    setEditDate(item.createdAt);
    setEditModalVisible(true);
  };

  // 편집 저장
  const saveEdit = async () => {
    if (!editTarget) return;
    if (editName.trim() === "") {
      Alert.alert("학생 이름을 입력하세요!");
      return;
    }
    await updateDoc(doc(db, "rentals", editTarget.id), {
      studentName: editName.trim(),
      item: editItem,
      createdAt: editDate,
    });
    Alert.alert("✅ 수정 완료!");
    setEditModalVisible(false);
  };

  // 삭제
  const deleteItem = (id: string) => {
    Alert.alert(
      "기록 삭제",
      "이 대여 기록을 삭제할까요?",
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: async () => {
            await deleteDoc(doc(db, "rentals", id));
            Alert.alert("🗑️ 삭제 완료!");
          },
        },
      ]
    );
  };

  const rentedCount = rentals.filter((r) => r.status === "rented").length;
  const returnedCount = rentals.filter((r) => r.status === "returned").length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#eef4ff" }}>

      {/* 헤더 */}
      <View style={{ backgroundColor: "#1a3a5c", paddingTop: 70,
        paddingHorizontal: 24, paddingBottom: 30 }}>
        <Text style={{ fontSize: 28, fontWeight: "bold", color: "white" }}>
          📦 대여현황
        </Text>
        <Text style={{ marginTop: 6, fontSize: 15, color: "rgba(255,255,255,0.7)" }}>
          Real-time Rental Management
        </Text>
      </View>

      {/* 통계 카드 */}
      <View style={{ flexDirection: "row", marginHorizontal: 20,
        marginTop: -20, gap: 12, marginBottom: 20 }}>
        <View style={{ flex: 1, backgroundColor: "white", borderRadius: 18,
          padding: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.12, shadowRadius: 5, elevation: 4 }}>
          <Text style={{ fontSize: 14, color: "#64748b" }}>대여중</Text>
          <Text style={{ fontSize: 32, fontWeight: "bold", color: "#dc2626", marginTop: 6 }}>
            {rentedCount}
          </Text>
          <Text style={{ fontSize: 12, color: "#94a3b8" }}>개</Text>
        </View>
        <View style={{ flex: 1, backgroundColor: "white", borderRadius: 18,
          padding: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.12, shadowRadius: 5, elevation: 4 }}>
          <Text style={{ fontSize: 14, color: "#64748b" }}>반납완료</Text>
          <Text style={{ fontSize: 32, fontWeight: "bold", color: "#16a34a", marginTop: 6 }}>
            {returnedCount}
          </Text>
          <Text style={{ fontSize: 12, color: "#94a3b8" }}>개</Text>
        </View>
      </View>

      {/* 학생 이름 입력 */}
      <View style={{ marginHorizontal: 20, marginBottom: 16 }}>
        <TextInput
          placeholder="학생 이름 입력"
          placeholderTextColor="#94a3b8"
          value={studentName}
          onChangeText={setStudentName}
          style={{ backgroundColor: "white", borderRadius: 18, padding: 18,
            fontSize: 18, color: "#1e293b", shadowColor: "#000",
            shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1,
            shadowRadius: 5, elevation: 3 }}
        />
      </View>

      {/* 대여 버튼 */}
      <View style={{ marginHorizontal: 20, marginBottom: 30 }}>
        <TouchableOpacity onPress={() => rentItem("우비", "☔")} activeOpacity={0.8}
          style={{ backgroundColor: "#2563eb", padding: 20, borderRadius: 18,
            marginBottom: 14, alignItems: "center", shadowColor: "#000",
            shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15,
            shadowRadius: 5, elevation: 4 }}>
          <Text style={{ color: "white", fontSize: 19, fontWeight: "bold" }}>☔ 우비 대여</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => rentItem("장화", "🥾")} activeOpacity={0.8}
          style={{ backgroundColor: "#16a34a", padding: 20, borderRadius: 18,
            alignItems: "center", shadowColor: "#000",
            shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15,
            shadowRadius: 5, elevation: 4 }}>
          <Text style={{ color: "white", fontSize: 19, fontWeight: "bold" }}>🥾 장화 대여</Text>
        </TouchableOpacity>
      </View>

      {/* 대여 목록 */}
      <View style={{ marginHorizontal: 20, marginBottom: 90 }}>
        <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 14, color: "#1a3a5c" }}>
          대여 목록
        </Text>

        {rentals.length === 0 && (
          <View style={{ backgroundColor: "white", borderRadius: 18, padding: 30,
            alignItems: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 }}>
            <Text style={{ fontSize: 16, color: "#94a3b8" }}>아직 대여 기록이 없습니다.</Text>
          </View>
        )}

        {rentals.map((item) => (
          <View key={item.id} style={{ backgroundColor: "white", borderRadius: 18,
            padding: 20, marginBottom: 14, shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08,
            shadowRadius: 6, elevation: 3 }}>

            {/* 상단: 정보 + 편집/삭제 버튼 */}
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 20, fontWeight: "bold", color: "#1e293b" }}>
                  {item.studentName}
                </Text>
                <Text style={{ marginTop: 8, fontSize: 17, color: "#2563eb", fontWeight: "600" }}>
                  {item.item}
                </Text>
                <Text style={{ marginTop: 8, fontSize: 15,
                  color: item.status === "rented" ? "#dc2626" : "#16a34a" }}>
                  {item.status === "rented" ? "🔴 대여중" : "✅ 반납완료"}
                </Text>
                <Text style={{ marginTop: 8, fontSize: 13, color: "#64748b" }}>
                  📅 대여일 : {item.createdAt}
                </Text>
                {item.returnedAt && (
                  <Text style={{ marginTop: 4, fontSize: 13, color: "#64748b" }}>
                    ✅ 반납일 : {item.returnedAt}
                  </Text>
                )}
              </View>

              {/* 더보기 버튼 */}
              <TouchableOpacity
                onPress={() =>
                  Alert.alert(
                    item.studentName,
                    "작업을 선택하세요",
                    [
                      { text: "✏️ 편집", onPress: () => openEdit(item) },
                      { text: "🗑️ 삭제", style: "destructive", onPress: () => deleteItem(item.id) },
                      { text: "취소", style: "cancel" },
                    ]
                  )
                }
                style={{ marginLeft: 10, width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ fontSize: 20, color: "#94a3b8" }}>•••</Text>
              </TouchableOpacity>
            </View>

            {/* 반납 버튼 */}
            {item.status === "rented" && (
              <TouchableOpacity onPress={() => returnItem(item.id)} activeOpacity={0.8}
                style={{ marginTop: 16, backgroundColor: "#ea580c", padding: 14,
                  borderRadius: 14, alignItems: "center" }}>
                <Text style={{ color: "white", fontWeight: "bold", fontSize: 16 }}>반납 완료</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* 편집 모달 */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "white", borderTopLeftRadius: 28,
            borderTopRightRadius: 28, paddingTop: 12, paddingBottom: 40,
            paddingHorizontal: 24 }}>

            {/* 핸들 */}
            <View style={{ width: 40, height: 4, backgroundColor: "#e2e8f0",
              borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />

            {/* 제목 */}
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", marginBottom: 24 }}>
              <Text style={{ fontSize: 20, fontWeight: "bold", color: "#1a3a5c" }}>
                ✏️ 대여 기록 수정
              </Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}
                style={{ width: 32, height: 32, borderRadius: 16,
                  backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 16, color: "#64748b" }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* 학생 이름 */}
            <Text style={{ fontSize: 14, fontWeight: "600", color: "#475569", marginBottom: 8 }}>
              학생 이름
            </Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="학생 이름"
              placeholderTextColor="#94a3b8"
              style={{ backgroundColor: "#f8faff", borderRadius: 14, padding: 16,
                fontSize: 16, color: "#1e293b", marginBottom: 16,
                borderWidth: 1, borderColor: "#e2e8f0" }}
            />

            {/* 대여 품목 선택 */}
            <Text style={{ fontSize: 14, fontWeight: "600", color: "#475569", marginBottom: 8 }}>
              대여 품목
            </Text>
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
              <TouchableOpacity
                onPress={() => setEditItem("☔ 우비")}
                style={{ flex: 1, padding: 16, borderRadius: 14, alignItems: "center",
                  borderWidth: 2,
                  borderColor: editItem === "☔ 우비" ? "#2563eb" : "#e2e8f0",
                  backgroundColor: editItem === "☔ 우비" ? "#eff6ff" : "white" }}>
                <Text style={{ fontSize: 24 }}>☔</Text>
                <Text style={{ fontSize: 14, fontWeight: "600", marginTop: 6,
                  color: editItem === "☔ 우비" ? "#2563eb" : "#64748b" }}>우비</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setEditItem("🥾 장화")}
                style={{ flex: 1, padding: 16, borderRadius: 14, alignItems: "center",
                  borderWidth: 2,
                  borderColor: editItem === "🥾 장화" ? "#16a34a" : "#e2e8f0",
                  backgroundColor: editItem === "🥾 장화" ? "#f0fdf4" : "white" }}>
                <Text style={{ fontSize: 24 }}>🥾</Text>
                <Text style={{ fontSize: 14, fontWeight: "600", marginTop: 6,
                  color: editItem === "🥾 장화" ? "#16a34a" : "#64748b" }}>장화</Text>
              </TouchableOpacity>
            </View>

            {/* 대여 날짜 */}
            <Text style={{ fontSize: 14, fontWeight: "600", color: "#475569", marginBottom: 8 }}>
              대여 날짜
            </Text>
            <TextInput
              value={editDate}
              onChangeText={setEditDate}
              placeholder="예: 2024. 5. 29."
              placeholderTextColor="#94a3b8"
              style={{ backgroundColor: "#f8faff", borderRadius: 14, padding: 16,
                fontSize: 16, color: "#1e293b", marginBottom: 24,
                borderWidth: 1, borderColor: "#e2e8f0" }}
            />

            {/* 저장 버튼 */}
            <TouchableOpacity onPress={saveEdit} activeOpacity={0.8}
              style={{ backgroundColor: "#1a3a5c", padding: 18, borderRadius: 16,
                alignItems: "center" }}>
              <Text style={{ color: "white", fontSize: 17, fontWeight: "bold" }}>
                저장하기
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

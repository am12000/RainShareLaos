import { useEffect, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebaseConfig";

export default function SchoolsScreen() {
  const [schools, setSchools] = useState<any[]>([]);

  useEffect(() => { loadSchools(); }, []);

  const loadSchools = async () => {
    const snapshot = await getDocs(collection(db, "schools"));
    const list: any[] = [];
    snapshot.forEach((d) => list.push(d.data()));
    setSchools(list);
  };

  const getBarColor = (rate: number) => {
    if (rate >= 80) return "#1D9E75";
    if (rate >= 60) return "#EF9F27";
    return "#E24B4A";
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#f0f4ff" }}>

      {/* 헤더 */}
      <View style={{ backgroundColor: "#1a3a5c", paddingTop: 70,
        paddingHorizontal: 24, paddingBottom: 30 }}>
        <Text style={{ fontSize: 26, fontWeight: "bold", color: "white" }}>
          🏫 학교현황
        </Text>
        <Text style={{ marginTop: 6, fontSize: 14, color: "rgba(255,255,255,0.7)" }}>
          학교별 지원 현황
        </Text>
      </View>

      {/* 학교 수 */}
      <View style={{ marginHorizontal: 20, marginTop: -20, backgroundColor: "white",
        borderRadius: 18, padding: 20, marginBottom: 16, flexDirection: "row",
        alignItems: "center", justifyContent: "space-between",
        shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12, shadowRadius: 6, elevation: 4 }}>
        <Text style={{ fontSize: 15, color: "#64748b" }}>참여 학교 수</Text>
        <Text style={{ fontSize: 28, fontWeight: "bold", color: "#1a3a5c" }}>
          {schools.length}개교
        </Text>
      </View>

      {/* 학교 리스트 */}
      <View style={{ marginHorizontal: 20, marginBottom: 90 }}>
        {schools.map((item, index) => (
          <View key={index} style={{ backgroundColor: "white", borderRadius: 18,
            padding: 22, marginBottom: 14,
            shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: "bold", color: "#1e293b", flex: 1 }}>
                {item.schoolName}
              </Text>
              <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20,
                backgroundColor: getBarColor(item.supportRate) + "20" }}>
                <Text style={{ fontSize: 14, fontWeight: "bold",
                  color: getBarColor(item.supportRate) }}>
                  {item.supportRate}%
                </Text>
              </View>
            </View>
            {/* 지원율 바 */}
            <View style={{ backgroundColor: "#f1f5f9", borderRadius: 8, height: 10 }}>
              <View style={{ width: `${item.supportRate}%`,
                backgroundColor: getBarColor(item.supportRate),
                borderRadius: 8, height: 10 }} />
            </View>
            <Text style={{ marginTop: 8, fontSize: 13, color: "#94a3b8" }}>
              지원율 {item.supportRate}%
            </Text>
          </View>
        ))}
      </View>

    </ScrollView>
  );
}
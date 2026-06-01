import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Animated,
} from "react-native";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../firebaseConfig";

type Donation = {
  id: string;
  company: string;
  amount: number;
  date: string;
};

// 숫자 애니메이션 훅
function useCountUp(target: number, duration: number = 1200) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    const start = prev.current;
    const diff = target - start;
    if (diff === 0) return;

    const startTime = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOut 효과
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(start + diff * ease));
      if (progress >= 1) {
        setDisplay(target);
        prev.current = target;
        clearInterval(timer);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target]);

  return display;
}

// 1인당 우비+장화 지원 비용 (예: 15,000원)
const COST_PER_CHILD = 15000;

export default function DonationScreen() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const barAnim = useRef(new Animated.Value(0)).current;

  // 목표 금액
  const GOAL = 5000000;

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "donations"),
      (snapshot) => {
        const list: Donation[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          amount: Number(d.data().amount),
        })) as Donation[];
        setDonations(list);
      }
    );
    return () => unsubscribe();
  }, []);

  const totalAmount = donations.reduce((sum, d) => sum + d.amount, 0);
  const supportableChildren = Math.floor(totalAmount / COST_PER_CHILD);
  const goalPercent = Math.min((totalAmount / GOAL) * 100, 100);

  // 숫자 카운트업
  const animatedTotal = useCountUp(totalAmount);
  const animatedChildren = useCountUp(supportableChildren);

  // 프로그레스 바 애니메이션
  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: goalPercent,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [goalPercent]);

  const barWidth = barAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#f0f4ff" }}>

      {/* 헤더 */}
      <View style={{ backgroundColor: "#1a3a5c", paddingTop: 70,
        paddingHorizontal: 24, paddingBottom: 30 }}>
        <Text style={{ fontSize: 28, fontWeight: "bold", color: "white" }}>
          💰 후원 현황
        </Text>
        <Text style={{ marginTop: 6, fontSize: 15, color: "rgba(255,255,255,0.7)" }}>
          Donation Management
        </Text>
      </View>

      {/* 애니메이션 섹션 */}
      <View style={{ marginHorizontal: 20, marginTop: -20, marginBottom: 16 }}>

        {/* 총 후원금 + 카운트업 */}
        <View style={{ backgroundColor: "white", borderRadius: 22, padding: 24,
          marginBottom: 14, shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15, shadowRadius: 8, elevation: 6 }}>
          <Text style={{ fontSize: 13, color: "#64748b" }}>💰 총 후원 금액</Text>
          <Text style={{ fontSize: 40, fontWeight: "bold", color: "#16a34a", marginTop: 6 }}>
            ₩{animatedTotal.toLocaleString()}
          </Text>

          {/* 목표 달성 프로그레스 바 */}
          <View style={{ marginTop: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ fontSize: 13, color: "#64748b" }}>목표 달성률</Text>
              <Text style={{ fontSize: 13, fontWeight: "bold", color: "#1a3a5c" }}>
                {goalPercent.toFixed(1)}%
              </Text>
            </View>
            <View style={{ backgroundColor: "#f1f5f9", borderRadius: 10, height: 12, overflow: "hidden" }}>
              <Animated.View style={{ width: barWidth, height: 12, borderRadius: 10,
                backgroundColor: goalPercent >= 100 ? "#16a34a" : "#2563eb" }} />
            </View>
            <Text style={{ fontSize: 12, color: "#94a3b8", marginTop: 6 }}>
              목표: ₩{GOAL.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* 지원 가능 아동 수 카운트업 */}
        <View style={{ backgroundColor: "#1a3a5c", borderRadius: 22, padding: 24,
          shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 }}>
          <Text style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
            🧒 지원 가능한 아동 수
          </Text>
          <View style={{ flexDirection: "row", alignItems: "flex-end", marginTop: 6 }}>
            <Text style={{ fontSize: 48, fontWeight: "bold", color: "white" }}>
              {animatedChildren.toLocaleString()}
            </Text>
            <Text style={{ fontSize: 20, color: "rgba(255,255,255,0.8)",
              marginBottom: 8, marginLeft: 8 }}>명</Text>
          </View>


          {/* 세로 막대 차트 */}
          <View style={{ marginTop: 16 }}>
            {supportableChildren === 0 ? (
              <Text style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
                아직 후원이 없습니다
              </Text>
            ) : (
              <View>
                <View style={{ flexDirection: "row", alignItems: "flex-end",
                  gap: 4, height: 48 }}>
                  {Array.from({ length: Math.min(Math.floor(supportableChildren / 10), 15) }).map((_, i) => {
                    const barCount = Math.floor(supportableChildren / 10);
                    const heightPercent = 40 + Math.round((i / Math.max(barCount - 1, 1)) * 60);
                    return (
                      <View key={i} style={{
                        width: 10,
                        height: `${heightPercent}%` as any,
                        borderRadius: 3,
                        backgroundColor: i % 3 === 0
                          ? "rgba(255,255,255,0.95)"
                          : i % 3 === 1
                          ? "rgba(255,255,255,0.7)"
                          : "rgba(255,255,255,0.5)",
                      }} />
                    );
                  })}
                  {Math.floor(supportableChildren / 10) > 15 && (
                    <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.6)",
                      alignSelf: "center", marginLeft: 4 }}>
                      +{Math.floor(supportableChildren / 10) - 15}
                    </Text>
                  )}
                </View>
                <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginTop: 8 }}>
                  막대 1개 = 아동 10명
                </Text>
                <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>
                  1인당 우비+장화 지원 비용 ₩{COST_PER_CHILD.toLocaleString()} 기준
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* 후원 기업 리스트 */}
      <View style={{ marginHorizontal: 20, marginBottom: 90 }}>
        <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 14, color: "#1a3a5c" }}>
          💙 후원 기업
        </Text>

        {donations.length === 0 && (
          <View style={{ backgroundColor: "white", borderRadius: 18, padding: 30,
            alignItems: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 }}>
            <Text style={{ fontSize: 16, color: "#94a3b8" }}>아직 등록된 후원 기업이 없습니다.</Text>
          </View>
        )}

        {donations.map((item) => (
          <View key={item.id} style={{ backgroundColor: "white", borderRadius: 18,
            padding: 20, marginBottom: 14, shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08,
            shadowRadius: 6, elevation: 3 }}>

            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22,
                backgroundColor: "#eef4ff", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 22 }}>🏢</Text>
              </View>
              <Text style={{ flex: 1, marginLeft: 14, fontSize: 18,
                fontWeight: "bold", color: "#1e293b" }}>
                {item.company}
              </Text>
            </View>

            <View style={{ height: 1, backgroundColor: "#f1f5f9", marginBottom: 14 }} />

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 20, fontWeight: "bold", color: "#16a34a" }}>
                ₩{item.amount.toLocaleString()}
              </Text>
              <Text style={{ fontSize: 13, color: "#94a3b8" }}>📅 {item.date}</Text>
            </View>

            {/* 이 기업으로 지원 가능한 아동 수 */}
            <View style={{ marginTop: 12, backgroundColor: "#f0fdf4",
              borderRadius: 10, padding: 10, flexDirection: "row", alignItems: "center" }}>
              <Text style={{ fontSize: 13, color: "#16a34a" }}>
                🧒 이 후원으로 {Math.floor(item.amount / COST_PER_CHILD)}명 지원 가능
              </Text>
            </View>
          </View>
        ))}
      </View>

    </ScrollView>
  );
}

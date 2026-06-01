import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Animated,
} from "react-native";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebaseConfig";

const ALPHA_VANTAGE_KEY = "C8BSQGUR27GC7LF5";

const COMPANY_INFO: Record<string, {
  symbol: string;
  industry: string;
  description: string;
  revenue: string;
  employees: string;
  founded: string;
}> = {
  samsung: {
    symbol: "005930.KS",
    industry: "전자/반도체",
    description: "세계 최대 메모리 반도체 및 스마트폰 제조사",
    revenue: "약 258조원 (2023)",
    employees: "약 27만명",
    founded: "1969년",
  },
  lg: {
    symbol: "066570.KS",
    industry: "전자/가전",
    description: "가전, TV, 스마트폰, 화학 등 다양한 사업을 영위하는 글로벌 기업",
    revenue: "약 84조원 (2023)",
    employees: "약 7만명",
    founded: "1958년",
  },
  skhynix: {
    symbol: "000660.KS",
    industry: "반도체",
    description: "세계 2위 메모리 반도체 기업으로 DRAM, NAND Flash 등을 생산",
    revenue: "약 36조원 (2023)",
    employees: "약 3만명",
    founded: "1983년",
  },
};

const getCompanyKey = (name: string): string => {
  const lower = name.toLowerCase();
  if (lower.includes("samsung") || lower.includes("삼성")) return "samsung";
  if (lower.includes("lg")) return "lg";
  if (lower.includes("hynix") || lower.includes("하이닉스") || lower.includes("sk")) return "skhynix";
  return "";
};

const COST_PER_CHILD = 15000;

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

// 월별 날씨 데이터
const LAOS_WEATHER: Record<number, {
  temp: string;
  rain: string;
  season: string;
  seasonColor: string;
  peakTime: string;
  desc: string;
  rainDays: number;
}> = {
  1:  { temp: "17~29°C", rain: "3mm",   season: "건기",   seasonColor: "#2563eb", peakTime: "-",          desc: "비 거의 없음, 여행 최적기", rainDays: 2  },
  2:  { temp: "18~31°C", rain: "10mm",  season: "건기",   seasonColor: "#2563eb", peakTime: "-",          desc: "건조하고 맑은 날씨", rainDays: 3  },
  3:  { temp: "21~34°C", rain: "25mm",  season: "전환기", seasonColor: "#ea580c", peakTime: "오후 3~5시", desc: "더워지기 시작, 간헐적 소나기", rainDays: 5  },
  4:  { temp: "24~35°C", rain: "70mm",  season: "전환기", seasonColor: "#ea580c", peakTime: "오후 3~5시", desc: "가장 더운 달, 천둥 동반 소나기", rainDays: 8  },
  5:  { temp: "25~33°C", rain: "113mm", season: "우기",   seasonColor: "#dc2626", peakTime: "오후 2~6시", desc: "우기 시작, 폭우 잦음", rainDays: 13 },
  6:  { temp: "25~32°C", rain: "193mm", season: "우기",   seasonColor: "#dc2626", peakTime: "오후 2~6시", desc: "강수량 급증, 습도 매우 높음", rainDays: 16 },
  7:  { temp: "25~31°C", rain: "240mm", season: "우기",   seasonColor: "#dc2626", peakTime: "오후 2~6시", desc: "강수량 최고, 강한 스콜 빈번", rainDays: 18 },
  8:  { temp: "25~31°C", rain: "290mm", season: "우기",   seasonColor: "#dc2626", peakTime: "오후 2~6시", desc: "연중 가장 비 많은 달", rainDays: 20 },
  9:  { temp: "24~30°C", rain: "250mm", season: "우기",   seasonColor: "#dc2626", peakTime: "오후 1~5시", desc: "비 잦음, 강수일 17일 이상", rainDays: 17 },
  10: { temp: "23~32°C", rain: "100mm", season: "우기",   seasonColor: "#dc2626", peakTime: "오후 1~4시", desc: "우기 마지막, 비 점차 줄어듦", rainDays: 9  },
  11: { temp: "20~30°C", rain: "14mm",  season: "건기",   seasonColor: "#2563eb", peakTime: "-",          desc: "시원해지는 건기 시작", rainDays: 3  },
  12: { temp: "17~28°C", rain: "5mm",   season: "건기",   seasonColor: "#2563eb", peakTime: "-",          desc: "가장 선선, 여행 성수기", rainDays: 2  },
};

const MONTH_NAMES = ["1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월","12월"];
const MAX_RAIN = 290;

function LaosWeatherCard() {
  const currentMonth = new Date().getMonth() + 1;
  const w = LAOS_WEATHER[currentMonth];
  const isRainySeason = w.season === "우기";

  return (
    <View style={{ backgroundColor: "white", borderRadius: 18,
      shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08, shadowRadius: 6, elevation: 3, overflow: "hidden" }}>

      <View style={{ backgroundColor: w.seasonColor + "15", padding: 20 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ fontSize: 13, color: "#64748b" }}>
              {MONTH_NAMES[currentMonth - 1]} 비엔티안
            </Text>
            <Text style={{ fontSize: 22, fontWeight: "bold", color: "#1e293b", marginTop: 4 }}>
              {isRainySeason ? "🌧" : "☀️"} {w.temp}
            </Text>
            <Text style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>{w.desc}</Text>
          </View>
          <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
            backgroundColor: w.seasonColor }}>
            <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>{w.season}</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12, marginTop: 14 }}>
          <View style={{ flex: 1, backgroundColor: "white", borderRadius: 12, padding: 12 }}>
            <Text style={{ fontSize: 11, color: "#94a3b8" }}>💧 월 강수량</Text>
            <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1a3a5c", marginTop: 4 }}>
              {w.rain}
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: "white", borderRadius: 12, padding: 12 }}>
            <Text style={{ fontSize: 11, color: "#94a3b8" }}>📅 비 오는 날</Text>
            <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1a3a5c", marginTop: 4 }}>
              {w.rainDays}일
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: "white", borderRadius: 12, padding: 12 }}>
            <Text style={{ fontSize: 11, color: "#94a3b8" }}>⏰ 강우 시간대</Text>
            <Text style={{ fontSize: 12, fontWeight: "bold", color: "#1a3a5c", marginTop: 4 }}>
              {w.peakTime}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 14, fontWeight: "bold", color: "#1a3a5c", marginBottom: 14 }}>
          📊 월별 강수량
        </Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, height: 60 }}>
          {Object.entries(LAOS_WEATHER).map(([month, data]) => {
            const m = parseInt(month);
            const heightPercent = (parseInt(data.rain) / MAX_RAIN) * 100;
            const isCurrentMonth = m === currentMonth;
            return (
              <View key={m} style={{ flex: 1, alignItems: "center" }}>
                <View style={{ width: "100%", height: 52, justifyContent: "flex-end" }}>
                  <View style={{
                    width: "100%",
                    height: `${Math.max(heightPercent, 4)}%` as any,
                    borderRadius: 3,
                    backgroundColor: isCurrentMonth
                      ? "#1a3a5c"
                      : data.season === "우기"
                      ? "#93c5fd"
                      : "#dbeafe",
                  }} />
                </View>
                <Text style={{ fontSize: 8, color: isCurrentMonth ? "#1a3a5c" : "#94a3b8",
                  marginTop: 4, fontWeight: isCurrentMonth ? "bold" : "normal" }}>
                  {m}월
                </Text>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: "#93c5fd" }} />
            <Text style={{ fontSize: 11, color: "#94a3b8" }}>우기</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: "#dbeafe" }} />
            <Text style={{ fontSize: 11, color: "#94a3b8" }}>건기/전환기</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: "#1a3a5c" }} />
            <Text style={{ fontSize: 11, color: "#94a3b8" }}>현재</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

type ModalType = "company" | "students" | "schools" | "rentals" | null;

export default function HomeScreen() {
  const [donationTotal, setDonationTotal] = useState(0);
  const [studentCount, setStudentCount] = useState(0);
  const [schoolCount, setSchoolCount] = useState(0);
  const [rentedCount, setRentedCount] = useState(0);
  const [donations, setDonations] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [rentals, setRentals] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const [stockData, setStockData] = useState<any>(null);
  const [stockLoading, setStockLoading] = useState(false);

  // ✅ 훅은 항상 최상단에! if(loading) 보다 위에
  const supportableChildren = Math.floor(donationTotal / COST_PER_CHILD);
  const animatedChildren = useCountUp(supportableChildren);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const donationSnapshot = await getDocs(collection(db, "donations"));
    let total = 0;
    const donationList: any[] = [];
    donationSnapshot.forEach((d) => {
      const data = d.data();
      total += Number(data.amount);
      donationList.push({ id: d.id, ...data });
    });
    setDonationTotal(total);
    setDonations(donationList);

    const studentSnapshot = await getDocs(collection(db, "students"));
    setStudentCount(studentSnapshot.size);
    setStudents(studentSnapshot.docs.map((d) => ({ id: d.id, ...d.data() })));

    const schoolSnapshot = await getDocs(collection(db, "schools"));
    setSchoolCount(schoolSnapshot.size);
    setSchools(schoolSnapshot.docs.map((d) => ({ id: d.id, ...d.data() })));

    const rentalSnapshot = await getDocs(collection(db, "rentals"));
    const rentalList = rentalSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    setRentals(rentalList);
    setRentedCount(rentalList.filter((r: any) => r.status === "rented").length);

    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const fetchStockData = async (symbol: string) => {
    setStockLoading(true);
    setStockData(null);
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`;
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      const json = await res.json();
      const meta = json?.chart?.result?.[0]?.meta;
      if (meta && meta.regularMarketPrice) {
        const price = meta.regularMarketPrice;
        const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
        const change = price - prevClose;
        const changePercent = ((change / prevClose) * 100).toFixed(2);
        setStockData({
          price: price.toLocaleString(),
          change: change.toFixed(2),
          changePercent: `${changePercent}%`,
          high: (meta.regularMarketDayHigh ?? price).toLocaleString(),
          low: (meta.regularMarketDayLow ?? price).toLocaleString(),
          volume: (meta.regularMarketVolume ?? 0).toLocaleString(),
          prevClose: prevClose.toLocaleString(),
        });
      } else {
        setStockData(null);
      }
    } catch {
      setStockData(null);
    }
    setStockLoading(false);
  };

  const openCompanyModal = (item: any) => {
    setSelectedCompany(item);
    setModalType("company");
    const key = getCompanyKey(item.company);
    if (key && COMPANY_INFO[key]) {
      fetchStockData(COMPANY_INFO[key].symbol);
    } else {
      setStockData(null);
    }
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedCompany(null);
    setStockData(null);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f0f4ff" }}>
        <Text style={{ fontSize: 24, fontWeight: "bold", color: "#1a3a5c" }}>Loading...</Text>
      </View>
    );
  }

  const companyKey = selectedCompany ? getCompanyKey(selectedCompany.company) : "";
  const companyInfo = companyKey ? COMPANY_INFO[companyKey] : null;
  const isPositive = stockData && parseFloat(stockData.change) >= 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#f0f4ff" }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* 헤더 */}
      <View style={{ backgroundColor: "#1a3a5c", paddingTop: 70, paddingHorizontal: 24, paddingBottom: 30 }}>
        <Text style={{ fontSize: 28, fontWeight: "bold", color: "white" }}>🌧 RainShare Laos</Text>
        <Text style={{ marginTop: 6, fontSize: 15, color: "rgba(255,255,255,0.7)" }}>
          Donation & Rental Dashboard
        </Text>
      </View>

      {/* 지원 가능 아동수 카드 */}
      <View style={{
        marginHorizontal: 20, marginTop: -20, backgroundColor: "#1a3a5c",
        borderRadius: 22, padding: 25, marginBottom: 16,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, shadowRadius: 8, elevation: 6,
      }}>
        <Text style={{ fontSize: 14, color: "rgba(255,255,255,0.7)" }}>
          🧒 지원 가능한 아동 수
        </Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", marginTop: 8 }}>
          <Text style={{ fontSize: 48, fontWeight: "bold", color: "white" }}>
            {animatedChildren.toLocaleString()}
          </Text>
          <Text style={{ fontSize: 20, color: "rgba(255,255,255,0.8)",
            marginBottom: 8, marginLeft: 8 }}>명</Text>
        </View>
        <Text style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", marginTop: 6 }}>
          총 후원금 ₩{donationTotal.toLocaleString()} 기준
        </Text>
        <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>
          1인당 우비+장화 ₩{COST_PER_CHILD.toLocaleString()} 기준
        </Text>
      </View>

      {/* 통계 카드 */}
      <View style={{ flexDirection: "row", marginHorizontal: 20, gap: 10, marginBottom: 16 }}>
        <TouchableOpacity onPress={() => setModalType("students")} activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: "white", borderRadius: 18, padding: 18,
            shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.1, shadowRadius: 6, elevation: 4 }}>
          <Text style={{ fontSize: 11, color: "#64748b" }}>지원 학생</Text>
          <Text style={{ fontSize: 28, fontWeight: "bold", marginTop: 6, color: "#2563eb" }}>{studentCount}</Text>
          <Text style={{ fontSize: 11, color: "#94a3b8" }}>명</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setModalType("schools")} activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: "white", borderRadius: 18, padding: 18,
            shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.1, shadowRadius: 6, elevation: 4 }}>
          <Text style={{ fontSize: 11, color: "#64748b" }}>참여 학교</Text>
          <Text style={{ fontSize: 28, fontWeight: "bold", marginTop: 6, color: "#ea580c" }}>{schoolCount}</Text>
          <Text style={{ fontSize: 11, color: "#94a3b8" }}>개교</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setModalType("rentals")} activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: "white", borderRadius: 18, padding: 18,
            shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.1, shadowRadius: 6, elevation: 4 }}>
          <Text style={{ fontSize: 11, color: "#64748b" }}>대여중</Text>
          <Text style={{ fontSize: 28, fontWeight: "bold", marginTop: 6, color: "#dc2626" }}>{rentedCount}</Text>
          <Text style={{ fontSize: 11, color: "#94a3b8" }}>개</Text>
        </TouchableOpacity>
      </View>

      {/* 라오스 날씨 */}
      <View style={{ marginHorizontal: 20, marginBottom: 16 }}>
        <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 14, color: "#1a3a5c" }}>
          🌧 라오스 비엔티안 날씨
        </Text>
        <LaosWeatherCard />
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
          <TouchableOpacity key={item.id} onPress={() => openCompanyModal(item)} activeOpacity={0.8}
            style={{ backgroundColor: "white", borderRadius: 18, padding: 20, marginBottom: 12,
              flexDirection: "row", alignItems: "center", justifyContent: "space-between",
              shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 }}>
            <View style={{ width: 42, height: 42, borderRadius: 21,
              backgroundColor: "#eef4ff", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 20 }}>🏢</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ fontSize: 17, fontWeight: "bold", color: "#1e293b" }}>{item.company}</Text>
              {item.date && (
                <Text style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>📅 {item.date}</Text>
              )}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 17, fontWeight: "bold", color: "#16a34a" }}>
                ₩{Number(item.amount).toLocaleString()}
              </Text>
              <Text style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>탭하여 상세보기</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* 학생 모달 */}
      <Modal visible={modalType === "students"} animationType="slide" transparent onRequestClose={closeModal}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "white", borderTopLeftRadius: 28, borderTopRightRadius: 28,
            paddingTop: 12, paddingBottom: 40, maxHeight: "85%" }}>
            <View style={{ width: 40, height: 4, backgroundColor: "#e2e8f0",
              borderRadius: 2, alignSelf: "center", marginBottom: 16 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", paddingHorizontal: 24, marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: "bold", color: "#1a3a5c" }}>👨‍🎓 지원 학생 목록</Text>
              <TouchableOpacity onPress={closeModal}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#f1f5f9",
                  alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 16, color: "#64748b" }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 24 }}>
              {students.length === 0 ? (
                <View style={{ padding: 30, alignItems: "center" }}>
                  <Text style={{ fontSize: 15, color: "#94a3b8" }}>등록된 학생이 없습니다.</Text>
                </View>
              ) : students.map((s, i) => (
                <View key={s.id} style={{ backgroundColor: "#f8faff", borderRadius: 14,
                  padding: 16, marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18,
                      backgroundColor: "#2563eb20", alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ fontSize: 16, fontWeight: "bold", color: "#2563eb" }}>{i + 1}</Text>
                    </View>
                    <View style={{ marginLeft: 12 }}>
                      <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1e293b" }}>
                        {s.name ?? s.studentName ?? "이름 없음"}
                      </Text>
                      {s.school && <Text style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>🏫 {s.school}</Text>}
                      {s.grade && <Text style={{ fontSize: 13, color: "#64748b" }}>📚 {s.grade}</Text>}
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 학교 모달 */}
      <Modal visible={modalType === "schools"} animationType="slide" transparent onRequestClose={closeModal}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "white", borderTopLeftRadius: 28, borderTopRightRadius: 28,
            paddingTop: 12, paddingBottom: 40, maxHeight: "85%" }}>
            <View style={{ width: 40, height: 4, backgroundColor: "#e2e8f0",
              borderRadius: 2, alignSelf: "center", marginBottom: 16 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", paddingHorizontal: 24, marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: "bold", color: "#1a3a5c" }}>🏫 참여 학교 목록</Text>
              <TouchableOpacity onPress={closeModal}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#f1f5f9",
                  alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 16, color: "#64748b" }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 24 }}>
              {schools.length === 0 ? (
                <View style={{ padding: 30, alignItems: "center" }}>
                  <Text style={{ fontSize: 15, color: "#94a3b8" }}>등록된 학교가 없습니다.</Text>
                </View>
              ) : schools.map((s, i) => (
                <View key={s.id} style={{ backgroundColor: "#fff7f0", borderRadius: 14,
                  padding: 16, marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 18,
                        backgroundColor: "#ea580c20", alignItems: "center", justifyContent: "center" }}>
                        <Text style={{ fontSize: 16, fontWeight: "bold", color: "#ea580c" }}>{i + 1}</Text>
                      </View>
                      <View style={{ marginLeft: 12 }}>
                        <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1e293b" }}>
                          {s.schoolName ?? s.name ?? "학교명 없음"}
                        </Text>
                        {s.location && <Text style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>📍 {s.location}</Text>}
                      </View>
                    </View>
                    {s.supportRate != null && (
                      <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
                        backgroundColor: "#ea580c20" }}>
                        <Text style={{ fontSize: 13, fontWeight: "bold", color: "#ea580c" }}>{s.supportRate}%</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 대여중 모달 */}
      <Modal visible={modalType === "rentals"} animationType="slide" transparent onRequestClose={closeModal}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "white", borderTopLeftRadius: 28, borderTopRightRadius: 28,
            paddingTop: 12, paddingBottom: 40, maxHeight: "85%" }}>
            <View style={{ width: 40, height: 4, backgroundColor: "#e2e8f0",
              borderRadius: 2, alignSelf: "center", marginBottom: 16 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between",
              alignItems: "center", paddingHorizontal: 24, marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: "bold", color: "#1a3a5c" }}>📦 현재 대여중 목록</Text>
              <TouchableOpacity onPress={closeModal}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#f1f5f9",
                  alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 16, color: "#64748b" }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ paddingHorizontal: 24 }}>
              {rentals.filter((r: any) => r.status === "rented").length === 0 ? (
                <View style={{ padding: 30, alignItems: "center" }}>
                  <Text style={{ fontSize: 15, color: "#94a3b8" }}>현재 대여중인 항목이 없습니다.</Text>
                </View>
              ) : rentals.filter((r: any) => r.status === "rented").map((r: any) => (
                <View key={r.id} style={{ backgroundColor: "#fff5f5", borderRadius: 14,
                  padding: 16, marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                      <Text style={{ fontSize: 28 }}>
                        {r.item?.includes("우비") || r.item?.includes("Raincoat") ? "☔" : "🥾"}
                      </Text>
                      <View style={{ marginLeft: 12 }}>
                        <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1e293b" }}>{r.studentName}</Text>
                        <Text style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>{r.item}</Text>
                        <Text style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>📅 {r.createdAt}</Text>
                      </View>
                    </View>
                    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
                      backgroundColor: "#dc262620" }}>
                      <Text style={{ fontSize: 12, fontWeight: "bold", color: "#dc2626" }}>대여중</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 기업 상세 모달 */}
      <Modal visible={modalType === "company"} animationType="slide" transparent onRequestClose={closeModal}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: "white", borderTopLeftRadius: 28, borderTopRightRadius: 28,
            paddingTop: 12, paddingBottom: 40, maxHeight: "88%" }}>
            <View style={{ width: 40, height: 4, backgroundColor: "#e2e8f0",
              borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ paddingHorizontal: 24 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between",
                  alignItems: "center", marginBottom: 20 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                    <View style={{ width: 50, height: 50, borderRadius: 25,
                      backgroundColor: "#eef4ff", alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ fontSize: 26 }}>🏢</Text>
                    </View>
                    <View style={{ marginLeft: 14 }}>
                      <Text style={{ fontSize: 22, fontWeight: "bold", color: "#1e293b" }}>
                        {selectedCompany?.company}
                      </Text>
                      {companyInfo && (
                        <Text style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>{companyInfo.industry}</Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity onPress={closeModal}
                    style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#f1f5f9",
                      alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 16, color: "#64748b" }}>✕</Text>
                  </TouchableOpacity>
                </View>

                {companyInfo && (
                  <View style={{ backgroundColor: "#f8faff", borderRadius: 16, padding: 16, marginBottom: 16 }}>
                    <Text style={{ fontSize: 14, color: "#475569", lineHeight: 22 }}>{companyInfo.description}</Text>
                  </View>
                )}

                <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1a3a5c", marginBottom: 12 }}>💙 후원 정보</Text>
                <View style={{ backgroundColor: "#f0fdf4", borderRadius: 16, padding: 16, marginBottom: 16 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
                    <Text style={{ fontSize: 14, color: "#64748b" }}>후원 금액</Text>
                    <Text style={{ fontSize: 16, fontWeight: "bold", color: "#16a34a" }}>
                      ₩{Number(selectedCompany?.amount).toLocaleString()}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 14, color: "#64748b" }}>후원 날짜</Text>
                    <Text style={{ fontSize: 14, fontWeight: "600", color: "#1e293b" }}>
                      📅 {selectedCompany?.date ?? "-"}
                    </Text>
                  </View>
                </View>

                {companyInfo && (
                  <>
                    <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1a3a5c", marginBottom: 12 }}>📊 기업 정보</Text>
                    <View style={{ backgroundColor: "#fafafa", borderRadius: 16, padding: 16, marginBottom: 16 }}>
                      {[
                        { label: "설립연도", value: companyInfo.founded },
                        { label: "임직원 수", value: companyInfo.employees },
                        { label: "연간 매출", value: companyInfo.revenue },
                      ].map((row, i) => (
                        <View key={i} style={{ flexDirection: "row", justifyContent: "space-between",
                          paddingVertical: 8, borderBottomWidth: i < 2 ? 1 : 0, borderBottomColor: "#f1f5f9" }}>
                          <Text style={{ fontSize: 14, color: "#64748b" }}>{row.label}</Text>
                          <Text style={{ fontSize: 14, fontWeight: "600", color: "#1e293b" }}>{row.value}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}

                <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1a3a5c", marginBottom: 12 }}>📈 실시간 주가</Text>
                {stockLoading ? (
                  <View style={{ backgroundColor: "#fafafa", borderRadius: 16,
                    padding: 30, alignItems: "center", marginBottom: 16 }}>
                    <ActivityIndicator size="large" color="#1a3a5c" />
                    <Text style={{ marginTop: 12, fontSize: 14, color: "#94a3b8" }}>주가 불러오는 중...</Text>
                  </View>
                ) : stockData ? (
                  <View style={{ backgroundColor: "#fafafa", borderRadius: 16, padding: 16, marginBottom: 16 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between",
                      alignItems: "center", marginBottom: 14 }}>
                      <Text style={{ fontSize: 14, color: "#64748b" }}>현재가</Text>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={{ fontSize: 22, fontWeight: "bold", color: "#1e293b" }}>₩{stockData.price}</Text>
                        <Text style={{ fontSize: 13, marginTop: 2, color: isPositive ? "#16a34a" : "#dc2626" }}>
                          {isPositive ? "▲" : "▼"} {stockData.change} ({stockData.changePercent})
                        </Text>
                      </View>
                    </View>
                    <View style={{ height: 1, backgroundColor: "#f1f5f9", marginBottom: 14 }} />
                    {[
                      { label: "고가", value: `₩${stockData.high}` },
                      { label: "저가", value: `₩${stockData.low}` },
                      { label: "전일종가", value: `₩${stockData.prevClose}` },
                      { label: "거래량", value: stockData.volume },
                    ].map((row, i) => (
                      <View key={i} style={{ flexDirection: "row", justifyContent: "space-between",
                        paddingVertical: 7, borderBottomWidth: i < 3 ? 1 : 0, borderBottomColor: "#f1f5f9" }}>
                        <Text style={{ fontSize: 13, color: "#64748b" }}>{row.label}</Text>
                        <Text style={{ fontSize: 13, fontWeight: "600", color: "#1e293b" }}>{row.value}</Text>
                      </View>
                    ))}
                  </View>
                ) : companyInfo ? (
                  <View style={{ backgroundColor: "#fafafa", borderRadius: 16,
                    padding: 20, alignItems: "center", marginBottom: 16 }}>
                    <Text style={{ fontSize: 14, color: "#94a3b8" }}>주가 데이터를 불러올 수 없습니다.</Text>
                  </View>
                ) : (
                  <View style={{ backgroundColor: "#fafafa", borderRadius: 16,
                    padding: 20, alignItems: "center", marginBottom: 16 }}>
                    <Text style={{ fontSize: 14, color: "#94a3b8" }}>등록되지 않은 기업입니다.</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

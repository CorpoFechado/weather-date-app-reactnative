import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

// ─── Palette ─────────────────────────────────────────────────────────────────
const C = {
  gradTop: "#3B0A12",       // dark crimson top
  gradMid: "#2A0608",       // deeper mid
  gradBot: "#0D0203",       // near-black bottom
  cardBg: "rgba(120,30,45,0.45)",      // glassy reddish card
  cardBorder: "rgba(255,255,255,0.10)",
  statsBg: "rgba(0,0,0,0.35)",         // darker inset for stats
  metallicGold: "#D4AF37",
  white: "#FFFFFF",
  mediumGray: "#A3A3A3",
  divider: "rgba(255,255,255,0.13)",
};

interface WeatherData {
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  city: string;
  country: string;
}

function formatTime(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes}:${seconds} ${ampm}`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function decodeWMO(code: number): string {
  if (code === 0) return "Clear Sky";
  if (code <= 2) return "Partly Cloudy";
  if (code === 3) return "Overcast";
  if (code <= 49) return "Foggy";
  if (code <= 59) return "Drizzle";
  if (code <= 69) return "Rain";
  if (code <= 79) return "Snow";
  if (code <= 82) return "Rain Showers";
  if (code <= 86) return "Snow Showers";
  if (code <= 99) return "Thunderstorm";
  return "Unknown";
}

async function fetchWeather(): Promise<WeatherData | null> {
  try {
    // Try ip-api first for geolocation
    const geoRes = await fetch("https://ip-api.com/json/?fields=status,city,country,lat,lon");
    const geo = await geoRes.json();

    const lat: number = geo.status === "success" ? geo.lat : 13.6333;
    const lon: number = geo.status === "success" ? geo.lon : 120.6333;
    const city: string = geo.status === "success" ? geo.city : "Nasugbu, Batangas";
    const country: string = geo.status === "success" ? geo.country : "Ph";

    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto`;

    const wRes = await fetch(url);
    const w = await wRes.json();
    const cur = w.current;

    return {
      temp: Math.round(cur.temperature_2m),
      condition: decodeWMO(cur.weather_code),
      humidity: cur.relative_humidity_2m,
      windSpeed: Math.round(cur.wind_speed_10m),
      city,
      country,
    };
  } catch {
    return null;
  }
}

export default function Index() {
  const [now, setNow] = useState(new Date());
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    (async () => {
      const data = await fetchWeather();
      setWeather(data);
      setWeatherLoading(false);
    })();
    const id = setInterval(async () => {
      setWeather(await fetchWeather());
    }, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <LinearGradient
      colors={[C.gradTop, C.gradMid, C.gradBot]}
      locations={[0, 0.5, 1]}
      style={styles.gradient}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <SafeAreaView style={styles.safeArea}>

        {/* ── Location Pill ── */}
        <View style={styles.locationPill}>
          <Ionicons name="location-sharp" size={13} color={C.metallicGold} />
          <Text style={styles.locationText}>
            {weather
              ? `${weather.city.toUpperCase()}, ${weather.country.toUpperCase()}`
              : "LOCATING…"}
          </Text>
        </View>

        <View style={{ flex: 1 }} />

        {/* ── Card 1: Current Time ── */}
        <View style={styles.card}>
          <View style={styles.labelRow}>
            <Ionicons name="time-outline" size={13} color={C.metallicGold} />
            <Text style={styles.labelText}>CURRENT TIME</Text>
          </View>
          <Text style={styles.clockText}>{formatTime(now)}</Text>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={13} color={C.mediumGray} style={{ marginRight: 6 }} />
            <Text style={styles.dateText}>{formatDate(now)}</Text>
          </View>
        </View>

        <View style={{ height: 14 }} />

        {/* ── Card 2: Weather ── */}
        <View style={styles.card}>
          <View style={styles.labelRow}>
            <Ionicons name="help-circle-outline" size={13} color={C.metallicGold} />
            <Text style={styles.labelText}>WEATHER UPDATES</Text>
          </View>

          {weatherLoading ? (
            <ActivityIndicator color={C.metallicGold} size="large" style={{ marginVertical: 20 }} />
          ) : weather ? (
            <>
              <Text style={styles.tempText}>{weather.temp}°C</Text>
              <Text style={styles.conditionText}>{weather.condition}</Text>

              {/* Stats — darker inset */}
              <View style={styles.statsBox}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>HUMIDITY</Text>
                  <Text style={styles.statValue}>{weather.humidity}%</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>WIND</Text>
                  <Text style={styles.statValue}>{weather.windSpeed} km/h</Text>
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.errorText}>Unable to load weather.</Text>
          )}
        </View>

        <View style={{ height: 14 }} />

        {/* ── Card 3: Brand ── */}
        <View style={styles.card}>
          <View style={styles.labelRow}>
            <Ionicons name="logo-react" size={13} color={C.metallicGold} />
            <Text style={styles.labelText}>REACT NATIVE</Text>
          </View>
          <Text style={styles.brandName}>SIR MAGS</Text>
        </View>

        <View style={{ flex: 1 }} />

        {/* ── Bottom Bar ── */}
        <View style={styles.bottomBar}>
          <Ionicons name="logo-react" size={11} color={C.mediumGray} style={{ marginRight: 6 }} />
          <Text style={styles.bottomBarText}>REACT NATIVE · LIVE MONITORS</Text>
        </View>

      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: 20, paddingBottom: 8 },

  // Location
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 6,
    marginTop: 16,
    paddingHorizontal: 22,
    paddingVertical: 10,
    backgroundColor: "rgba(0,0,0,0.30)",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  locationText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.5,
  },

  // Card — glassy lighter surface
  card: {
    backgroundColor: C.cardBg,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: C.cardBorder,
    // subtle inner highlight on top edge
    shadowColor: "#fff",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 0,
  },

  // Label row
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 14,
  },
  labelText: {
    color: C.metallicGold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2.5,
  },

  // Time
  clockText: {
    color: C.white,
    fontSize: 40,
    fontWeight: "300",
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  dateRow: { flexDirection: "row", alignItems: "center" },
  dateText: { color: C.mediumGray, fontSize: 13, fontWeight: "400" },

  // Weather
  tempText: {
    color: C.white,
    fontSize: 56,
    fontWeight: "300",
    letterSpacing: -1,
    marginBottom: 2,
  },
  conditionText: {
    color: C.mediumGray,
    fontSize: 15,
    fontWeight: "400",
    marginBottom: 18,
  },

  // Stats box — darker inset
  statsBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.statsBg,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  statItem: { flex: 1, alignItems: "center" },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: C.divider,
  },
  statLabel: {
    color: C.mediumGray,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 4,
  },
  statValue: { color: C.white, fontSize: 17, fontWeight: "400" },

  errorText: { color: C.mediumGray, fontSize: 14, marginTop: 8 },

  // Brand
  brandName: {
    color: C.white,
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: 6,
    textAlign: "center",
    marginTop: 4,
  },

  // Bottom
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 12,
    paddingBottom: 4,
  },
  bottomBarText: {
    color: C.mediumGray,
    fontSize: 10,
    fontWeight: "500",
    letterSpacing: 2,
  },
});
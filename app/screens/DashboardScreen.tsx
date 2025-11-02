import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter, useFocusEffect } from "expo-router";
import WeatherCard from "../components/WeatherCard";
import WeatherForecastCard from "../components/WeatherForecastCard";

const defaultZones = [
  { id: "1", name: "منطقة 1", color: "#fde2e4" },
  { id: "2", name: "منطقة 2", color: "#e0f2f1" },
  { id: "3", name: "منطقة 3", color: "#dcedc8" },
];

export default function DashboardScreen() {
  const router = useRouter();
  const [zones, setZones] = useState<any[]>([]);

  // Fonction pour générer un pourcentage aléatoire entre 80 et 100
  const randomLevel = () => Math.floor(Math.random() * 21) + 80;

  const loadZones = async () => {
    try {
      const savedZones = await AsyncStorage.getItem("zones");
      if (savedZones) {
        const parsed = JSON.parse(savedZones).map((z: any) => ({
          ...z,
          waterLevel: randomLevel(), // 💧 simulateur d’eau dynamique
        }));
        setZones(parsed);
      } else {
        const withLevels = defaultZones.map((z) => ({
          ...z,
          waterLevel: randomLevel(),
        }));
        await AsyncStorage.setItem("zones", JSON.stringify(withLevels));
        setZones(withLevels);
      }
    } catch (err) {
      console.log("❌ Erreur de chargement des zones :", err);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadZones();
    }, [])
  );

  const handleZonePress = (zone: any) => {
    router.push(`/screens/ZoneDetailScreen?id=${zone.id}`);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>إسقيني</Text>
      </View>

      <WeatherCard />

      <View style={styles.notification}>
        <MaterialIcons name="check-circle" size={20} color="#22c55e" />
        <Text style={styles.notificationText}>
          السقي دام دقيقة وحدة في آخر 7 أيّام، أقلّ من العادة بـ 100%.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>المناطق متاعك</Text>

      {zones.length === 0 ? (
        <Text style={styles.emptyText}>لا توجد مناطق مسجلة بعد.</Text>
      ) : (
        <FlatList
          data={zones}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          renderItem={({ item }) => (
            <View style={styles.zoneWrapper}>
              {/* Nom au-dessus */}
              <Text style={styles.zoneName}>{item.name}</Text>

              {/* Carte de zone */}
              <TouchableOpacity
                onPress={() => handleZonePress(item)}
                style={[styles.zoneBox, { backgroundColor: item.color }]}
              >
                {item.image && (
                  <Image
                    source={{ uri: item.image }}
                    style={styles.zoneImage}
                  />
                )}
                <View style={styles.zoneContent}>
                  <MaterialIcons
                    name="eco"
                    size={28}
                    color="rgba(255,255,255,0.9)"
                  />
                </View>

                <View style={styles.zoneNumber}>
                  <Text style={styles.zoneNumberText}>{item.id}</Text>
                </View>
              </TouchableOpacity>

              {/* Eau sous la carte */}
              <View style={styles.waterContainer}>
                <View style={styles.waterInfo}>
                  <MaterialIcons
                    name="water-drop"
                    size={18}
                    color="#3b82f6"
                  />
                  <Text style={[styles.waterText, { color: "#3b82f6" }]}>
                    {item.waterLevel}%
                  </Text>
                </View>
                <View style={styles.waterBar}>
                  <View
                    style={[
                      styles.waterFill,
                      {
                        width: `${item.waterLevel}%`,
                        backgroundColor: "#3b82f6",
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          )}
        />
      )}

      <WeatherForecastCard />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", paddingHorizontal: 20, paddingTop: 50 },
  header: { alignItems: "center", marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "700", color: "#0f172a" },
  notification: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    padding: 12,
    borderRadius: 10,
    marginBottom: 25,
  },
  notificationText: { marginLeft: 10, color: "#475569", fontSize: 14, flex: 1 },
  sectionTitle: { fontSize: 17, fontWeight: "600", color: "#0f172a", marginBottom: 12 },
  emptyText: { color: "#64748b", textAlign: "center", marginTop: 20 },

  zoneWrapper: {
    width: "48%",
    marginBottom: 25,
    alignItems: "center",
  },
  zoneName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 8,
  },
  zoneBox: {
    width: "100%",
    height: 110,
    borderRadius: 12,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },
  zoneImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 12,
    opacity: 0.85,
  },
  zoneContent: { alignItems: "center", justifyContent: "center" },
  zoneNumber: {
    position: "absolute",
    top: 6,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.7)",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  zoneNumberText: { fontSize: 12, fontWeight: "600", color: "#334155" },

  waterContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: 8,
  },
  waterInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  waterText: { fontWeight: "700", marginLeft: 4 },
  waterBar: {
    width: "90%",
    height: 6,
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    overflow: "hidden",
  },
  waterFill: {
    height: "100%",
    borderRadius: 10,
  },
});

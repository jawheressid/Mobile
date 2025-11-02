import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";

export default function ZoneDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [zone, setZone] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isWatering, setIsWatering] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string | null>(null);

  // 🔹 Charger les données de la zone
  useEffect(() => {
    const loadZone = async () => {
      try {
        const saved = await AsyncStorage.getItem("zones");
        if (saved) {
          const allZones = JSON.parse(saved);
          const foundZone = allZones.find((z: any) => String(z.id) === String(id));
          if (foundZone) {
            setZone(foundZone);
            setImageUri(foundZone.image || null);
            if (foundZone.schedule) {
              setScheduledDate(new Date(foundZone.schedule));
            }
          }
        }
      } catch (err) {
        console.log("❌ Erreur chargement zone:", err);
      } finally {
        setLoading(false);
      }
    };

    loadZone();
  }, [id]);

  // 🔹 Met à jour le temps restant
  useEffect(() => {
    if (!scheduledDate) return;
    const interval = setInterval(() => {
      updateTimeRemainingWith(scheduledDate);
    }, 60000);
    updateTimeRemainingWith(scheduledDate);
    return () => clearInterval(interval);
  }, [scheduledDate]);

  // 🧭 Calcul du temps restant
  const updateTimeRemainingWith = (date: Date) => {
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    if (diffMs <= 0) {
      setTimeRemaining("موعد السقي الآن 💧");
      return;
    }
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    setTimeRemaining(`بعد ${days} يوم و ${hours} ساعة و ${minutes} دقيقة`);
  };

  // 🔹 Sauvegarde du planning
  const saveSchedule = async (date: Date) => {
    const saved = await AsyncStorage.getItem("zones");
    if (saved) {
      const all = JSON.parse(saved);
      const updated = all.map((z: any) =>
        String(z.id) === String(id) ? { ...z, schedule: date.toISOString() } : z
      );
      await AsyncStorage.setItem("zones", JSON.stringify(updated));
      Alert.alert("✅ تم", "تم تحديد موعد السقي بنجاح");
    }
  };

  // 🔹 Ouvre le sélecteur de date/heure
  const openSchedulePicker = () => {
    if (Platform.OS === "android") {
      // Sélection de la date
      DateTimePickerAndroid.open({
        value: scheduledDate || new Date(),
        mode: "date",
        is24Hour: true,
        onChange: (event, date) => {
          if (!date) return;
          // Sélection de l’heure ensuite
          DateTimePickerAndroid.open({
            value: date,
            mode: "time",
            is24Hour: true,
            onChange: async (_ev, time) => {
              if (!time) return;
              const chosen = new Date(
                date.getFullYear(),
                date.getMonth(),
                date.getDate(),
                time.getHours(),
                time.getMinutes(),
                0,
                0
              );
              setScheduledDate(chosen);
              await saveSchedule(chosen);
              updateTimeRemainingWith(chosen);
            },
          });
        },
      });
    } else {
      setShowPicker(true);
    }
  };

  // 🔹 Annuler le programme
  const cancelSchedule = async () => {
    Alert.alert("إلغاء البرنامج", "هل تريد فعلاً إلغاء السقي المجدول؟", [
      { text: "لا", style: "cancel" },
      {
        text: "نعم، ألغِ",
        style: "destructive",
        onPress: async () => {
          setScheduledDate(null);
          const saved = await AsyncStorage.getItem("zones");
          if (saved) {
            const all = JSON.parse(saved);
            const updated = all.map((z: any) =>
              String(z.id) === String(id) ? { ...z, schedule: null } : z
            );
            await AsyncStorage.setItem("zones", JSON.stringify(updated));
          }
          setTimeRemaining(null);
          Alert.alert("🗓️", "تم إلغاء البرنامج");
        },
      },
    ]);
  };

  // 🔹 Autres fonctionnalités
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const saveChanges = async () => {
    const saved = await AsyncStorage.getItem("zones");
    if (saved) {
      const all = JSON.parse(saved);
      const updated = all.map((z: any) =>
        String(z.id) === String(id)
          ? { ...z, name: zone.name, image: imageUri }
          : z
      );
      await AsyncStorage.setItem("zones", JSON.stringify(updated));
      Alert.alert("✅ تم", "تم حفظ التغييرات بنجاح");
      router.back();
    }
  };

  const handleDelete = async () => {
    Alert.alert("⚠️ حذف المنطقة", "هل أنت متأكد من حذف هذه المنطقة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "نعم، احذف",
        style: "destructive",
        onPress: async () => {
          const saved = await AsyncStorage.getItem("zones");
          if (saved) {
            const all = JSON.parse(saved);
            const remaining = all.filter((z: any) => String(z.id) !== String(id));
            await AsyncStorage.setItem("zones", JSON.stringify(remaining));
          }
          Alert.alert("🗑️ تم", "تم حذف المنطقة بنجاح");
          router.back();
        },
      },
    ]);
  };

  const toggleWatering = () => {
    setIsWatering(!isWatering);
    Alert.alert(isWatering ? "⛔" : "💦", isWatering ? "تم إيقاف السقي" : "تم تشغيل السقي الآن");
  };

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={{ color: "#475569", marginTop: 10 }}>جاري تحميل بيانات المنطقة...</Text>
      </View>
    );

  if (!zone)
    return (
      <View style={styles.center}>
        <Text style={{ color: "#ef4444", fontSize: 16 }}>❌ المنطقة غير موجودة</Text>
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: "#3b82f6", marginTop: 20 }]}
          onPress={() => router.back()}
        >
          <Text style={styles.saveText}>العودة</Text>
        </TouchableOpacity>
      </View>
    );

  const waterColor =
    zone.waterLevel >= 60 ? "#3b82f6" : zone.waterLevel >= 30 ? "#f59e0b" : "#ef4444";
  const statusText = zone.waterLevel < 30 ? "عطشانة 🟥" : "مروية 💧";

  return (
    <View style={styles.container}>
      <Text style={styles.title}>تفاصيل {zone.name}</Text>

      {/* 💧 Pourcentage d’eau */}
      <View style={styles.waterSection}>
        <Text style={[styles.waterLabel, { color: waterColor }]}>
          💧 نسبة الماء الحالية: {zone.waterLevel}%
        </Text>
        <Text
          style={[
            styles.statusText,
            { color: zone.waterLevel < 30 ? "#ef4444" : "#10b981" },
          ]}
        >
          {statusText}
        </Text>
        <View style={styles.waterBar}>
          <View
            style={[
              styles.waterFill,
              { width: `${zone.waterLevel}%`, backgroundColor: waterColor },
            ]}
          />
        </View>
      </View>

      {/* ✏️ Nom de la zone */}
      <Text style={styles.label}>اسم المنطقة</Text>
      <TextInput
        value={zone.name}
        onChangeText={(text) => setZone({ ...zone, name: text })}
        style={styles.input}
      />

      {/* 🖼️ Image */}
      <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} />
        ) : (
          <Text style={styles.imagePlaceholder}>اختر صورة للمنطقة</Text>
        )}
      </TouchableOpacity>

      {/* 💦 Arrosage manuel */}
      <TouchableOpacity
        style={[styles.button, { backgroundColor: isWatering ? "#ef4444" : "#3b82f6" }]}
        onPress={toggleWatering}
      >
        <MaterialIcons
          name={isWatering ? "pause-circle" : "water-drop"}
          size={22}
          color="#fff"
          style={{ marginRight: 6 }}
        />
        <Text style={styles.buttonText}>
          {isWatering ? "⛔ أوقف السقي" : "💦 اسقِ الآن"}
        </Text>
      </TouchableOpacity>

      {/* 📅 Planification */}
      <View style={{ alignItems: "center", marginTop: 10 }}>
        <TouchableOpacity style={styles.scheduleButton} onPress={openSchedulePicker}>
          <MaterialIcons name="schedule" size={20} color="#fff" style={{ marginRight: 6 }} />
          <Text style={styles.buttonText}>📅 خطط للسقي</Text>
        </TouchableOpacity>

        {scheduledDate && (
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <Text style={{ color: "#0f172a", fontSize: 15 }}>🕒 {timeRemaining}</Text>
            <TouchableOpacity style={styles.cancelScheduleButton} onPress={cancelSchedule}>
              <Text style={{ color: "#ef4444", fontWeight: "700" }}>❌ إلغاء البرنامج</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* iOS Picker */}
      {Platform.OS === "ios" && showPicker && (
        <DateTimePicker
          value={scheduledDate || new Date()}
          mode="datetime"
          is24Hour={true}
          display="spinner"
          onChange={async (_event, selectedDate) => {
            setShowPicker(false);
            if (selectedDate) {
              setScheduledDate(selectedDate);
              await saveSchedule(selectedDate);
              updateTimeRemainingWith(selectedDate);
            }
          }}
        />
      )}

      {/* 💾 Enregistrer */}
      <TouchableOpacity style={styles.saveButton} onPress={saveChanges}>
        <Text style={styles.saveText}>💾 تسجيل التغييرات</Text>
      </TouchableOpacity>

      {/* 🗑️ Supprimer */}
      <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteText}>🗑️ حذف المنطقة</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center", marginBottom: 20 },
  waterSection: { alignItems: "center", marginBottom: 20 },
  waterLabel: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
  statusText: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  waterBar: {
    width: "90%",
    height: 8,
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    overflow: "hidden",
  },
  waterFill: { height: "100%", borderRadius: 10 },
  label: { fontSize: 15, color: "#475569", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
    marginBottom: 20,
    backgroundColor: "#f8fafc",
  },
  imagePicker: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    height: 150,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    marginBottom: 20,
  },
  image: { width: "100%", height: "100%", borderRadius: 8 },
  imagePlaceholder: { color: "#64748b" },
  button: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  scheduleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563eb",
    padding: 12,
    borderRadius: 8,
  },
  cancelScheduleButton: {
    marginTop: 6,
    padding: 6,
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 8,
  },
  saveButton: {
    backgroundColor: "#10b981",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 25,
  },
  saveText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 15,
  },
  deleteText: { color: "#ef4444", fontSize: 16, fontWeight: "600" },
});

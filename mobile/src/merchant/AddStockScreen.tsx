import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import { colors } from "../theme";
import { BackButton, ErrorNote, PageTitle, PrimaryButton, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "AddStock">;

const UNITS = ["kg", "L", "pack", "piece"];

export function AddStockScreen({ navigation }: Props) {
  const demo = useDemo();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [units, setUnits] = useState("");
  const [price, setPrice] = useState("");
  const [restock, setRestock] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  async function pickPhoto(fromCamera: boolean) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setFormError(fromCamera ? "Allow the camera to photograph this item." : "Allow photos to add a picture of this item.");
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        });
    if (result.canceled || !result.assets[0]) {
      return;
    }
    setPhotoUri(result.assets[0].uri);
    setFormError(null);
  }

  function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("Enter the item name.");
      return;
    }
    if (trimmed.length > 100) {
      setFormError("Keep the name under 100 characters.");
      return;
    }
    const duplicate = demo.inventory.some((item) => item.sku_name.toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      setFormError(`${trimmed} is already on the shelf.`);
      return;
    }
    const counted = Number(units.replace(/,/g, "").trim());
    if (!Number.isFinite(counted) || counted < 0 || counted > 999999.99) {
      setFormError("Enter how many you have in the shop.");
      return;
    }
    const selling = Number(price.replace(/,/g, "").trim());
    if (!Number.isFinite(selling) || selling <= 0 || selling > 999999.99) {
      setFormError("Enter the selling price.");
      return;
    }
    const rawRestock = restock.replace(/,/g, "").trim();
    const cost = rawRestock.length === 0 ? selling : Number(rawRestock);
    if (!Number.isFinite(cost) || cost <= 0 || cost > 999999.99) {
      setFormError("Enter the restock price, or leave it blank to use the selling price.");
      return;
    }
    demo.addStockItem({
      name: trimmed,
      unit,
      units: counted.toFixed(2),
      price: selling.toFixed(2),
      restockCost: cost.toFixed(2),
      photoUri: photoUri ?? undefined,
    });
    navigation.goBack();
  }

  return (
    <ScreenScroll>
      <BackButton onPress={() => navigation.goBack()} />
      <PageTitle title="Add item" detail="Tap the photo, then fill in what is on the shelf." />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add item photo"
        onPress={() => void pickPhoto(false)}
        style={styles.photo}
      >
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photoImage} resizeMode="cover" />
        ) : (
          <View style={styles.photoEmpty}>
            <Ionicons name="camera" size={28} color={colors.navy} />
            <Text style={styles.photoLabel}>Tap to add a photo</Text>
          </View>
        )}
      </Pressable>
      <Pressable onPress={() => void pickPhoto(true)}>
        <Text style={styles.cameraLink}>Or take a photo</Text>
      </Pressable>

      <View style={styles.field}>
        <Text style={styles.label}>Item name</Text>
        <TextInput
          value={name}
          onChangeText={(value) => {
            setName(value);
            setFormError(null);
          }}
          placeholder="e.g. Besan"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Sold as</Text>
        <View style={styles.units}>
          {UNITS.map((option) => {
            const on = option === unit;
            return (
              <Pressable key={option} onPress={() => setUnit(option)} style={[styles.unit, on && styles.unitOn]}>
                <Text style={[styles.unitText, on && styles.unitTextOn]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>How many in the shop</Text>
        <TextInput
          value={units}
          onChangeText={(value) => {
            setUnits(value);
            setFormError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Selling price per {unit}</Text>
        <TextInput
          value={price}
          onChangeText={(value) => {
            setPrice(value);
            setFormError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Restock price per {unit}</Text>
        <TextInput
          value={restock}
          onChangeText={(value) => {
            setRestock(value);
            setFormError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="Same as selling price if blank"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>
      <ErrorNote message={formError} />
      <PrimaryButton label="Save item" onPress={save} />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  photo: {
    alignSelf: "center",
    width: 148,
    height: 148,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  photoEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
  },
  photoLabel: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
  },
  cameraLink: {
    color: colors.paytmDark,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
  },
  field: {
    gap: 6,
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  units: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  unit: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  unitOn: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  unitText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  unitTextOn: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});

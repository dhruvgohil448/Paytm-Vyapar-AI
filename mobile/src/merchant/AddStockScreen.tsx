import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import { colors } from "../theme";
import { BackButton, ErrorNote, PageTitle, PrimaryButton, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "AddStock">;

const UNITS = ["kg", "L", "pack", "piece"];
const DEFAULT_VENDOR = "Mahavir FMCG Wholesale";
const MODAL_NAVY = "#002E6E";

export function AddRestockModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const demo = useDemo();
  const [name, setName] = useState("");
  const [qty, setQty] = useState("10");
  const [totalCost, setTotalCost] = useState("");
  const [vendorName, setVendorName] = useState(DEFAULT_VENDOR);
  const [payOnDelivery, setPayOnDelivery] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setName("");
    setQty("10");
    setTotalCost("");
    setVendorName(DEFAULT_VENDOR);
    setPayOnDelivery(true);
    setFormError(null);
  }, [visible]);

  function stepQty(delta: number) {
    const parsed = Number(qty.replace(/\D/g, ""));
    const base = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    const next = Math.min(99999, Math.max(1, base + delta));
    setQty(String(next));
    setFormError(null);
  }

  function stepCost(delta: number) {
    const parsed = Number(totalCost.replace(/,/g, "").trim());
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const next = Math.min(9999999, Math.max(0, Math.round(base + delta)));
    setTotalCost(next === 0 ? "" : String(next));
    setFormError(null);
  }

  async function confirm() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Enter the item name.");
      return;
    }
    if (trimmedName.length > 100) {
      setFormError("Keep the item name under 100 characters.");
      return;
    }
    const parsedQty = Number(qty.trim());
    if (!Number.isFinite(parsedQty) || parsedQty < 1 || parsedQty > 99999) {
      setFormError("Enter a valid restock quantity.");
      return;
    }
    const rawCost = totalCost.replace(/,/g, "").trim();
    const parsedCost = rawCost.length === 0 ? 0 : Number(rawCost);
    if (!Number.isFinite(parsedCost) || parsedCost < 0 || parsedCost > 9999999) {
      setFormError("Enter a valid total cost.");
      return;
    }
    const trimmedVendor = vendorName.trim();
    if (!trimmedVendor) {
      setFormError("Enter a vendor or distributor name.");
      return;
    }
    setFormError(null);
    try {
      await demo.recordManualRestock({
        name: trimmedName,
        qty: Math.round(parsedQty),
        totalPaise: Math.round(parsedCost * 100),
        vendorName: trimmedVendor,
        payOnDelivery,
      });
      onClose();
    } catch {
      setFormError(demo.error ?? "Could not save this restock.");
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={modalStyles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={modalStyles.cardWrap}>
          <ScrollView
            style={modalStyles.card}
            contentContainerStyle={modalStyles.cardContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={modalStyles.header}>
              <View style={modalStyles.iconBox}>
                <Ionicons name="cube-outline" size={22} color={MODAL_NAVY} />
              </View>
              <View style={modalStyles.headerCopy}>
                <Text style={modalStyles.title}>Add / Restock Stock</Text>
                <Text style={modalStyles.subtitle}>Updates inventory &amp; vendor dues automatically</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={modalStyles.closeBtn}>
                <Ionicons name="close" size={18} color="#64748B" />
              </Pressable>
            </View>

            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Item Name</Text>
              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setFormError(null);
                }}
                placeholder="e.g., Amul Taaza Milk 500ml"
                placeholderTextColor="#94A3B8"
                style={modalStyles.input}
              />
            </View>

            <View style={modalStyles.splitRow}>
              <View style={modalStyles.splitCol}>
                <Text style={modalStyles.label}>Restock Qty</Text>
                <View style={modalStyles.stepperBox}>
                  <TextInput
                    value={qty}
                    onChangeText={(value) => {
                      setQty(value.replace(/\D/g, ""));
                      setFormError(null);
                    }}
                    keyboardType="number-pad"
                    style={modalStyles.stepperInput}
                  />
                  <View style={modalStyles.stepArrows}>
                    <Pressable accessibilityLabel="Increase quantity" onPress={() => stepQty(1)} hitSlop={6} style={modalStyles.arrowBtn}>
                      <Ionicons name="chevron-up" size={13} color="#475569" />
                    </Pressable>
                    <Pressable accessibilityLabel="Decrease quantity" onPress={() => stepQty(-1)} hitSlop={6} style={modalStyles.arrowBtn}>
                      <Ionicons name="chevron-down" size={13} color="#475569" />
                    </Pressable>
                  </View>
                </View>
              </View>

              <View style={modalStyles.splitCol}>
                <Text style={modalStyles.label}>Total Cost (₹)</Text>
                <View style={modalStyles.stepperBox}>
                  <Text style={modalStyles.rupeePrefix}>₹</Text>
                  <TextInput
                    value={totalCost}
                    onChangeText={(value) => {
                      setTotalCost(value.replace(/[^\d.]/g, ""));
                      setFormError(null);
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor="#94A3B8"
                    style={modalStyles.stepperInput}
                  />
                  <View style={modalStyles.stepArrows}>
                    <Pressable accessibilityLabel="Increase cost" onPress={() => stepCost(100)} hitSlop={6} style={modalStyles.arrowBtn}>
                      <Ionicons name="chevron-up" size={13} color="#475569" />
                    </Pressable>
                    <Pressable accessibilityLabel="Decrease cost" onPress={() => stepCost(-100)} hitSlop={6} style={modalStyles.arrowBtn}>
                      <Ionicons name="chevron-down" size={13} color="#475569" />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>

            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Vendor / Distributor Name</Text>
              <TextInput
                value={vendorName}
                onChangeText={(value) => {
                  setVendorName(value);
                  setFormError(null);
                }}
                placeholder="e.g., Mahavir FMCG Wholesale"
                placeholderTextColor="#94A3B8"
                style={modalStyles.input}
              />
            </View>

            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Vendor Payment Status</Text>
              <View style={modalStyles.statusRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: payOnDelivery }}
                  onPress={() => setPayOnDelivery(true)}
                  style={[modalStyles.statusCard, payOnDelivery && modalStyles.statusCardDelivery]}
                >
                  <View style={modalStyles.statusTop}>
                    <MaterialCommunityIcons
                      name="truck-outline"
                      size={20}
                      color={payOnDelivery ? "#D97706" : "#94A3B8"}
                    />
                    {payOnDelivery ? <View style={modalStyles.dotDelivery} /> : null}
                  </View>
                  <Text style={modalStyles.statusTitle}>Pay on Delivery</Text>
                  <Text style={modalStyles.statusSub}>Adds to &ldquo;Pending to Vendors&rdquo;</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: !payOnDelivery }}
                  onPress={() => setPayOnDelivery(false)}
                  style={[modalStyles.statusCard, !payOnDelivery && modalStyles.statusCardPaid]}
                >
                  <View style={modalStyles.statusTop}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={20}
                      color={!payOnDelivery ? "#059669" : "#94A3B8"}
                    />
                    {!payOnDelivery ? <View style={modalStyles.dotPaid} /> : null}
                  </View>
                  <Text style={modalStyles.statusTitle}>Already Paid</Text>
                  <Text style={modalStyles.statusSub}>Settled, no pending due</Text>
                </Pressable>
              </View>
            </View>

            {formError ? <Text style={modalStyles.errorText}>{formError}</Text> : null}

            <Pressable
              accessibilityRole="button"
              disabled={demo.busy}
              onPress={() => void confirm()}
              style={[modalStyles.confirmBtn, demo.busy && modalStyles.confirmBtnOff]}
            >
              <Text style={modalStyles.confirmBtnText}>{demo.busy ? "Confirming..." : "Confirm Restock"}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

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

const modalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.56)",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 24,
  },
  cardWrap: {
    maxHeight: "92%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 28,
    elevation: 10,
  },
  card: {
    flexGrow: 0,
  },
  cardContent: {
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#E0F7FE",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: "#64748B",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  field: {
    gap: 6,
  },
  label: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    minHeight: 48,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "600",
  },
  splitRow: {
    flexDirection: "row",
    gap: 12,
  },
  splitCol: {
    flex: 1,
    gap: 6,
  },
  stepperBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    paddingLeft: 12,
    paddingRight: 8,
    minHeight: 48,
    gap: 4,
  },
  rupeePrefix: {
    color: "#94A3B8",
    fontSize: 16,
    fontWeight: "600",
  },
  stepperInput: {
    flex: 1,
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "700",
    paddingVertical: 8,
  },
  stepArrows: {
    alignItems: "center",
    justifyContent: "center",
  },
  arrowBtn: {
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  statusRow: {
    flexDirection: "row",
    gap: 10,
  },
  statusCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    padding: 12,
    gap: 4,
  },
  statusCardDelivery: {
    borderWidth: 2,
    borderColor: "#F59E0B",
    backgroundColor: "#FFFBEB",
  },
  statusCardPaid: {
    borderWidth: 2,
    borderColor: "#10B981",
    backgroundColor: "#ECFDF5",
  },
  statusTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  dotDelivery: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F59E0B",
  },
  dotPaid: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#10B981",
  },
  statusTitle: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "800",
  },
  statusSub: {
    color: "#64748B",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  errorText: {
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "700",
  },
  confirmBtn: {
    backgroundColor: MODAL_NAVY,
    borderRadius: 14,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  confirmBtnOff: {
    opacity: 0.6,
  },
  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});

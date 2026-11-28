import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { shelfFor, shelfImage } from "../catalog";
import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import { cardShadow, colors, rupee } from "../theme";
import { AlertPill, BackButton, PageTitle, PrimaryButton, RunwayBar, RunwayLabel, SecondaryButton } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "ProductCategories">;

export function ProductCategoriesScreen({ navigation, route }: Props) {
  const demo = useDemo();
  const { sku, correct } = route.params;
  const item = demo.inventory.find((entry) => entry.sku_name === sku) ?? null;
  const shelf = shelfFor(sku);
  const unit = shelf?.unit ?? "units";
  const categories = demo.categoriesFor(sku);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [cost, setCost] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function openModal() {
    setName("");
    setDetail("");
    setCost("");
    setFormError(null);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setFormError(null);
  }

  function handleAddCategory() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Enter a category name.");
      return;
    }
    const duplicate = categories.some((cat) => cat.name.trim().toLowerCase() === trimmedName.toLowerCase());
    if (duplicate) {
      setFormError(`${trimmedName} is already listed under ${sku}.`);
      return;
    }
    let customCost: string | undefined;
    const rawCost = cost.replace(/,/g, "").trim();
    if (rawCost.length > 0) {
      const parsed = Number(rawCost);
      if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 999999) {
        setFormError("Enter a valid restock price.");
        return;
      }
      customCost = parsed.toFixed(2);
    }
    demo.addCategory(sku, {
      name: trimmedName,
      detail: detail.trim() || undefined,
      customCost,
    });
    closeModal();
  }

  const basePriceHint = item ? rupee(item.restock_cost_per_unit) : shelf ? rupee(shelf.price) : "";

  return (
    <View style={styles.screen}>
      <View style={styles.sticky}>
        <View style={styles.topBar}>
          <BackButton onPress={() => navigation.goBack()} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${sku} category`}
            onPress={openModal}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
        <View style={styles.heading}>
          <PageTitle
            title={sku}
            detail={`${categories.length} ${categories.length === 1 ? "category" : "categories"} · Pick one for best vendor & delivery`}
          />
          {item ? <AlertPill alert={item.alert} /> : null}
        </View>
        {item ? (
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryUnits}>
                {item.estimated_units_remaining} {unit} in shop
              </Text>
              <RunwayLabel hours={item.runway_hours} alert={item.alert} />
            </View>
            <RunwayBar hours={item.runway_hours} alert={item.alert} />
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {categories.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No categories yet</Text>
            <Text style={styles.emptyBody}>Tap Add at the top right to add categories for {sku}.</Text>
          </View>
        ) : null}
        {categories.map((category) => (
          <Pressable
            key={category.id}
            style={styles.card}
            onPress={() =>
              navigation.navigate("Product", {
                sku,
                categoryId: category.id,
                categoryName: category.name,
                correct,
              })
            }
          >
            <View style={styles.thumb}>
              {shelfImage(shelf) ? (
                <Image source={shelfImage(shelf)} style={styles.thumbImage} resizeMode="cover" />
              ) : (
                <Text style={styles.thumbEmoji}>{shelf?.emoji ?? "📦"}</Text>
              )}
            </View>
            <View style={styles.cardCopy}>
              <Text style={styles.catName}>{category.name}</Text>
              <Text style={styles.catDetail} numberOfLines={1}>
                {category.detail ?? "Tap to check best vendor & delivery"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        ))}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={closeModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add {sku} category</Text>
            <Text style={styles.modalSub}>Add a variety, brand, or pack type sold in your shop.</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Category name</Text>
              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setFormError(null);
                }}
                placeholder={`e.g. Organic ${sku}`}
                placeholderTextColor={colors.muted}
                autoFocus
                returnKeyType="next"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Pack or detail (optional)</Text>
              <TextInput
                value={detail}
                onChangeText={setDetail}
                placeholder={`e.g. 500g pack`}
                placeholderTextColor={colors.muted}
                returnKeyType="next"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Base restock cost per {unit} (optional)</Text>
              <TextInput
                value={cost}
                onChangeText={(value) => {
                  setCost(value);
                  setFormError(null);
                }}
                keyboardType="decimal-pad"
                inputMode="decimal"
                placeholder={basePriceHint ? `Default ${basePriceHint}` : "Optional"}
                placeholderTextColor={colors.muted}
                style={styles.input}
              />
            </View>

            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

            <View style={styles.modalActions}>
              <View style={styles.modalActionItem}>
                <SecondaryButton label="Cancel" onPress={closeModal} />
              </View>
              <View style={styles.modalActionItem}>
                <PrimaryButton label="Add category" onPress={handleAddCategory} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sticky: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 12,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.navy,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  addBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  summary: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryUnits: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  emptyBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  thumbEmoji: {
    fontSize: 22,
  },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  catName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  catDetail: {
    color: colors.muted,
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(4, 38, 58, 0.45)",
    justifyContent: "center",
    padding: 16,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 18,
    gap: 12,
    ...cardShadow,
  },
  modalTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "800",
  },
  modalSub: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: -4,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: colors.bg,
    color: colors.ink,
    fontSize: 15,
    fontWeight: "600",
  },
  errorText: {
    color: colors.red,
    fontSize: 13,
    fontWeight: "700",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  modalActionItem: {
    flex: 1,
  },
});

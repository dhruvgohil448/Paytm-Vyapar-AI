import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { forecastSku } from "../api";
import { categoryUnitCost, moneyFromPaise, shelfFor } from "../catalog";
import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import type { ForecastItem } from "../types";
import { colors, rupee } from "../theme";
import { arrivalLabel, formattedDeliveryDate, quotesFor } from "../vendors";
import { AlertPill, BackButton, Card, ErrorNote, PageTitle, PrimaryButton, RunwayBar, RunwayLabel, ScreenScroll } from "../ui";
import { VendorQuotes } from "./VendorQuotes";

type Props = NativeStackScreenProps<MerchantStackParamList, "Product">;

export function ProductScreen({ navigation, route }: Props) {
  const demo = useDemo();
  const { sku, categoryId, categoryName } = route.params;
  const canCorrect = route.params.correct === true;
  const cached = demo.inventory.find((item) => item.sku_name === sku) ?? null;
  const [item, setItem] = useState<ForecastItem | null>(cached);
  const [failed, setFailed] = useState<string | null>(null);
  const [count, setCount] = useState("");
  const [countError, setCountError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<{
    payment: string;
    vendorName: string;
    itemLabel: string;
    units: number;
    unitLabel: string;
    totalLabel: string;
  } | null>(null);
  const leavingHome = useRef(false);
  const seededCount = useRef(false);
  const savedRef = useRef(false);
  const shelf = shelfFor(sku);
  const unit = shelf?.unit ?? "units";
  const category = categoryId ? demo.categoriesFor(sku).find((entry) => entry.id === categoryId) : undefined;
  const displayName = category?.name ?? categoryName ?? sku;
  const effectiveUnitCost = item ? categoryUnitCost(item.restock_cost_per_unit, category) : null;
  const paidWithPaytm = demo.restocks.some(
    (order) => order.sku === sku && order.paidWith === "Paytm" && (!categoryName || order.categoryName === categoryName),
  );
  const quotes = effectiveUnitCost ? quotesFor(effectiveUnitCost) : [];
  const best = quotes[0];
  const highest = quotes[quotes.length - 1];
  const savingsPaise = best && highest ? highest.unitPaise - best.unitPaise : 0;

  const titleDetail = category || categoryName
    ? [sku, category?.detail, shelf ? `Sells at ${rupee(shelf.price)}/${shelf.unit}` : null].filter(Boolean).join(" · ")
    : shelf
    ? `Sells at ${rupee(shelf.price)} per ${shelf.unit}`
    : undefined;

  useEffect(() => {
    let alive = true;
    forecastSku(sku)
      .then((forecast) => {
        if (!alive) {
          return;
        }
        setItem((current) => {
          if (savedRef.current && current) {
            return current;
          }
          if (current && Number(current.estimated_units_remaining) > Number(forecast.estimated_units_remaining)) {
            return current;
          }
          return forecast;
        });
      })
      .catch((err: unknown) => {
        if (alive) {
          setFailed(err instanceof Error ? err.message : "Could not refresh this product");
        }
      });
    return () => {
      alive = false;
    };
  }, [sku]);

  useEffect(() => {
    const next = demo.inventory.find((row) => row.sku_name === sku);
    if (!next) {
      return;
    }
    setItem((current) => {
      if (
        current &&
        current.inventory_id === next.inventory_id &&
        current.estimated_units_remaining === next.estimated_units_remaining &&
        current.alert === next.alert &&
        current.restock_cost_per_unit === next.restock_cost_per_unit
      ) {
        return current;
      }
      return next;
    });
  }, [demo.inventory, sku]);

  useEffect(() => {
    if (!item || seededCount.current) {
      return;
    }
    seededCount.current = true;
    const amount = Number(item.estimated_units_remaining);
    setCount(Number.isNaN(amount) ? "" : String(amount));
  }, [item]);

  async function saveCount() {
    const parsed = Number(count.replace(/,/g, "").trim());
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999999.99) {
      setCountError("Enter the units you actually have on the shelf.");
      setSavedCount(null);
      return;
    }
    setCountError(null);
    try {
      await demo.correctStock(sku, parsed.toFixed(2));
      savedRef.current = true;
      setSavedCount(parsed.toFixed(2));
      navigation.navigate("MerchantTabs", { screen: "Stock" });
    } catch {
      setSavedCount(null);
    }
  }

  function goHome() {
    if (leavingHome.current) {
      return;
    }
    leavingHome.current = true;
    setPlacedOrder(null);
    navigation.navigate("MerchantTabs", { screen: "Home" });
  }

  useEffect(() => {
    if (!placedOrder) {
      return undefined;
    }
    const timer = setTimeout(goHome, 2200);
    return () => clearTimeout(timer);
  }, [placedOrder]);

  return (
    <>
    <ScreenScroll>
      <BackButton onPress={() => navigation.goBack()} />
      <View style={styles.heading}>
        <PageTitle title={displayName} detail={titleDetail} />
        {item ? <AlertPill alert={item.alert} /> : null}
      </View>
      <ErrorNote message={failed ?? demo.error} />
      {!item ? <ActivityIndicator color={colors.paytm} /> : null}
      {item && best ? (
        <View style={styles.bestCard}>
          <View style={styles.bestTop}>
            <View style={styles.bestCopy}>
              <Text style={styles.bestKicker}>Best vendor</Text>
              <Text style={styles.bestVendor}>{best.name}</Text>
              <Text style={styles.bestArea}>{best.area}</Text>
            </View>
            <View style={styles.bestPriceWrap}>
              <Text style={styles.bestPrice}>{rupee(moneyFromPaise(best.unitPaise))}</Text>
              <Text style={styles.bestUnit}>per {unit}</Text>
            </View>
          </View>
          <View style={styles.deliveryBanner}>
            <Ionicons name="time-outline" size={18} color={colors.green} />
            <View style={styles.deliveryBannerCopy}>
              <Text style={styles.deliveryWhen}>
                {arrivalLabel(best.deliveryDate)} · {formattedDeliveryDate(best.deliveryDate)}
              </Text>
              <Text style={styles.deliveryHint}>
                Order today to receive delivery in {best.deliveryDays === 1 ? "1 day" : `${best.deliveryDays} days`}
              </Text>
            </View>
          </View>
          {savingsPaise > 0 ? (
            <Text style={styles.bestSavings}>
              Lowest price across {quotes.length} vendors · saves {rupee(moneyFromPaise(savingsPaise))}/{unit} vs highest quote
            </Text>
          ) : null}
        </View>
      ) : null}
      {item ? (
        <Card>
          <RunwayLabel hours={item.runway_hours} alert={item.alert} />
          <RunwayBar hours={item.runway_hours} alert={item.alert} />
          <Text style={styles.line}>
            {item.estimated_units_remaining} {unit} in the shop
          </Text>
          <Text style={styles.line}>Selling about {item.effective_burn_rate_units_per_day} units a day</Text>
          <Text style={styles.line}>Demand: {item.demand_factors.join(", ")}</Text>
          <Text style={styles.line}>Restock price {rupee(effectiveUnitCost ?? item.restock_cost_per_unit)} each</Text>
          <Text style={styles.reorder}>
            One week needs {item.reorder.units} units, about{" "}
            {rupee(
              effectiveUnitCost && effectiveUnitCost !== item.restock_cost_per_unit
                ? (Number(item.reorder.units) * Number(effectiveUnitCost)).toFixed(2)
                : item.reorder.cost,
            )}
            .
          </Text>
        </Card>
      ) : null}
      {item && canCorrect ? (
        <Card>
          <Text style={styles.correctTitle}>Correct the count</Text>
          <Text style={styles.line}>The forecast can miss what is actually on the shelf. Set the {unit} you counted.</Text>
          <TextInput
            value={count}
            onChangeText={(value) => {
              setCount(value);
              setSavedCount(null);
            }}
            keyboardType="decimal-pad"
            inputMode="decimal"
            placeholder="Units on the shelf"
            placeholderTextColor={colors.muted}
            style={styles.countInput}
          />
          {countError ? <Text style={styles.countError}>{countError}</Text> : null}
          {savedCount ? <Text style={styles.saved}>Saved. The shelf now shows {savedCount} {unit}.</Text> : null}
          <PrimaryButton label={savedCount ? "Count saved" : "Save count"} onPress={() => void saveCount()} />
        </Card>
      ) : null}
      {item ? (
        <VendorQuotes
          key={`${sku}-${categoryId ?? "base"}`}
          sku={sku}
          categoryId={category?.id ?? categoryId}
          categoryName={category?.name ?? categoryName}
          unitCost={effectiveUnitCost ?? item.restock_cost_per_unit}
          defaultUnits={Math.max(1, Math.round(Number(item.reorder.units)))}
          onOrderPlaced={setPlacedOrder}
        />
      ) : null}
      {paidWithPaytm ? null : (
        <PrimaryButton
          label="Finance this restock"
          onPress={() => {
            demo.chooseSku(sku);
            navigation.navigate("MerchantTabs", { screen: "Credit" });
          }}
        />
      )}
    </ScreenScroll>
    <Modal visible={placedOrder !== null} transparent animationType="fade" onRequestClose={goHome}>
      <View style={styles.popupBackdrop}>
        <View style={styles.popup}>
          <View style={styles.popupMark}>
            <Ionicons name="checkmark-circle" size={36} color="#10B981" />
          </View>
          <Text style={styles.popupTitle}>Order placed</Text>
          {placedOrder ? (
            <>
              <Text style={styles.popupAmount}>{placedOrder.totalLabel}</Text>
              <Text style={styles.popupBody}>
                {placedOrder.units} {placedOrder.unitLabel} of {placedOrder.itemLabel} from {placedOrder.vendorName}.
              </Text>
              <Text style={styles.popupPay}>{placedOrder.payment}</Text>
            </>
          ) : null}
          <Pressable accessibilityRole="button" onPress={goHome} style={styles.popupBtn}>
            <Text style={styles.popupBtnText}>Go to Home</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  line: {
    color: colors.ink,
    fontSize: 15,
    lineHeight: 22,
  },
  reorder: {
    color: colors.navy,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
  },
  correctTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  countInput: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700",
    backgroundColor: colors.bg,
  },
  countError: {
    color: colors.red,
    fontSize: 14,
    fontWeight: "700",
  },
  saved: {
    color: colors.green,
    fontSize: 14,
    fontWeight: "700",
  },
  bestCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1.5,
    borderColor: colors.paytm,
  },
  bestTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  bestCopy: {
    flex: 1,
    gap: 2,
  },
  bestKicker: {
    color: colors.paytmDark,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  bestVendor: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "800",
  },
  bestArea: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  bestPriceWrap: {
    alignItems: "flex-end",
  },
  bestPrice: {
    color: colors.navy,
    fontSize: 24,
    fontWeight: "900",
  },
  bestUnit: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  deliveryBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.greenBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  deliveryBannerCopy: {
    flex: 1,
    gap: 2,
  },
  deliveryWhen: {
    color: colors.green,
    fontSize: 14,
    fontWeight: "800",
  },
  deliveryHint: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "600",
  },
  bestSavings: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  popupBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  popup: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
    gap: 8,
  },
  popupMark: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  popupTitle: {
    color: "#002E6E",
    fontSize: 22,
    fontWeight: "800",
  },
  popupAmount: {
    color: "#0F172A",
    fontSize: 28,
    fontWeight: "800",
  },
  popupBody: {
    color: "#475569",
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
  popupPay: {
    color: "#002E6E",
    backgroundColor: "#E0F7FE",
    overflow: "hidden",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    fontSize: 13,
    fontWeight: "800",
  },
  popupBtn: {
    alignSelf: "stretch",
    marginTop: 8,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#002E6E",
    alignItems: "center",
    justifyContent: "center",
  },
  popupBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});

import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { moneyFromPaise, shelfFor, shelfImage } from "../catalog";
import { useDemo } from "../DemoContext";
import type { MerchantStackParamList, MerchantTabParamList } from "../navigation";
import { colors, rupee } from "../theme";
import type { ForecastItem } from "../types";
import { arrivalLabel, quotesFor, type RestockOrder } from "../vendors";
import { AlertPill, PageTitle, RunwayBar, RunwayLabel, SearchField } from "../ui";
import { AddRestockModal } from "./AddStockScreen";

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, "Stock">,
  NativeStackScreenProps<MerchantStackParamList>
>;

type StockFilter = "all" | "ordered" | "available" | "low";

const FILTERS: { key: StockFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ordered", label: "Ordered" },
  { key: "available", label: "Stock available" },
  { key: "low", label: "Low stock" },
];

const EMPTY_MESSAGES: Record<StockFilter, string> = {
  all: "No stock loaded yet.",
  ordered: "No vendor orders yet. Tap a product to order from a vendor.",
  available: "No green stock available right now.",
  low: "All stock is healthy. Nothing needs restocking.",
};

function matchesInventoryFilter(item: ForecastItem, filter: StockFilter): boolean {
  if (filter === "available") {
    return item.alert === "GREEN";
  }
  if (filter === "low") {
    return item.alert !== "GREEN";
  }
  return true;
}

function emptyMessage(filter: StockFilter, query: string): string {
  const trimmed = query.trim();
  if (trimmed) {
    return filter === "ordered" ? `No orders match ${trimmed}.` : `No stock matches ${trimmed}.`;
  }
  return EMPTY_MESSAGES[filter];
}

function ProductThumb({ sku }: { sku: string }) {
  const shelf = shelfFor(sku);
  const photo = shelfImage(shelf);
  return (
    <View style={styles.thumb}>
      {photo ? (
        <Image source={photo} style={styles.thumbImage} resizeMode="cover" />
      ) : (
        <Text style={styles.thumbEmoji}>{shelf?.emoji ?? "📦"}</Text>
      )}
    </View>
  );
}

function StockCard({
  item,
  categoryCount,
  delivery,
  onPress,
}: {
  item: ForecastItem;
  categoryCount: number;
  delivery?: RestockOrder;
  onPress: () => void;
}) {
  const shelf = shelfFor(item.sku_name);
  const best = quotesFor(item.restock_cost_per_unit)[0];
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <View style={styles.top}>
        <ProductThumb sku={item.sku_name} />
        <View style={styles.nameBlock}>
          <Text style={styles.name}>{item.sku_name}</Text>
          <Text style={styles.meta}>
            {item.estimated_units_remaining} {shelf?.unit ?? "units"} left
            {shelf ? ` · shelf ${rupee(shelf.price)}` : ""}
            {categoryCount > 0 ? ` · ${categoryCount} ${categoryCount === 1 ? "category" : "categories"}` : ""}
          </Text>
        </View>
        <AlertPill alert={item.alert} />
      </View>
      <RunwayBar hours={item.runway_hours} alert={item.alert} />
      <RunwayLabel hours={item.runway_hours} alert={item.alert} />
      {delivery ? (
        <View style={styles.delivery}>
          <Text style={styles.deliveryText}>{arrivalLabel(delivery.deliveryDate)}</Text>
          <Text style={styles.deliveryMeta}>
            {delivery.units} {shelf?.unit ?? "units"} · {delivery.vendorName}
          </Text>
        </View>
      ) : best ? (
        <Text style={styles.best}>
          Best {rupee(moneyFromPaise(best.unitPaise))} · {best.name}
        </Text>
      ) : null}
    </Pressable>
  );
}

function OrderCard({ order, onPress }: { order: RestockOrder; onPress: () => void }) {
  const shelf = shelfFor(order.sku);
  const unitLabel = shelf?.unit ?? "units";
  const paymentNote =
    order.paidWith === "Paytm"
      ? "Paid with Paytm"
      : order.paidWith === "Already paid"
      ? "Already paid · Settled"
      : order.paidWith === "Pay on delivery"
      ? order.vendorSettled
        ? "Paid on delivery"
        : "Pay on delivery"
      : order.paidWith === "Card"
        ? order.vendorSettled
          ? "Card payment settled"
          : "Card payment"
      : "Vendor order confirmed";

  return (
    <Pressable style={styles.row} onPress={onPress}>
      <View style={styles.top}>
        <ProductThumb sku={order.sku} />
        <View style={styles.nameBlock}>
          <Text style={styles.name}>{order.categoryName ?? order.sku}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {order.categoryName ? `${order.sku} · ${order.vendorName}` : order.vendorName}
          </Text>
          <Text style={styles.meta}>
            {order.units} {unitLabel} · {rupee(moneyFromPaise(order.unitPaise))}/{unitLabel}
          </Text>
        </View>
        <View style={styles.orderRight}>
          <Text style={styles.orderTotal}>{rupee(moneyFromPaise(order.totalPaise))}</Text>
          <View style={styles.orderBadge}>
            <Text style={styles.orderBadgeText}>Ordered</Text>
          </View>
        </View>
      </View>
      <View style={styles.delivery}>
        <Text style={styles.deliveryText}>{arrivalLabel(order.deliveryDate)}</Text>
        <Text style={styles.deliveryMeta}>{paymentNote}</Text>
      </View>
    </Pressable>
  );
}

export function StockScreen({ navigation }: Props) {
  const demo = useDemo();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const needle = query.trim().toLowerCase();

  const deliveryBySku = useMemo(() => {
    const map = new Map<string, RestockOrder>();
    for (const order of demo.restocks) {
      if (!map.has(order.sku)) {
        map.set(order.sku, order);
      }
    }
    return map;
  }, [demo.restocks]);

  const items = useMemo(
    () =>
      demo.inventory.filter(
        (item) => matchesInventoryFilter(item, filter) && item.sku_name.toLowerCase().includes(needle),
      ),
    [demo.inventory, filter, needle],
  );

  const orders = useMemo(
    () =>
      demo.restocks.filter(
        (order) =>
          !needle ||
          order.sku.toLowerCase().includes(needle) ||
          order.vendorName.toLowerCase().includes(needle) ||
          (order.categoryName?.toLowerCase().includes(needle) ?? false),
      ),
    [demo.restocks, needle],
  );

  function selectFilter(next: StockFilter) {
    setFilter(next);
    listRef.current?.scrollTo({ y: 0, animated: false });
  }

  const showingOrders = filter === "ordered";
  const isEmpty = showingOrders ? orders.length === 0 : items.length === 0;

  return (
    <View style={styles.screen}>
      <View style={styles.sticky}>
        <View style={styles.titleRow}>
          <View style={styles.titleFlex}>
            <PageTitle title="Stock" />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add stock item"
            onPress={() => setAddModalOpen(true)}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={showingOrders ? "Search orders" : "Search stock"}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.filterScroll}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((option) => {
            const active = option.key === filter;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => selectFilter(option.key)}
                style={[styles.capsule, active && styles.capsuleActive]}
              >
                <Text style={[styles.capsuleText, active && styles.capsuleTextActive]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <ScrollView
        ref={listRef}
        style={styles.listScroll}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {isEmpty ? <Text style={styles.empty}>{emptyMessage(filter, query)}</Text> : null}
        {showingOrders
          ? orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onPress={() =>
                  navigation.navigate("Product", {
                    sku: order.sku,
                    categoryId: order.categoryId,
                    categoryName: order.categoryName,
                  })
                }
              />
            ))
          : items.map((item) => (
              <StockCard
                key={item.inventory_id}
                item={item}
                categoryCount={demo.categoriesFor(item.sku_name).length}
                delivery={deliveryBySku.get(item.sku_name)}
                onPress={() => navigation.navigate("ProductCategories", { sku: item.sku_name, correct: true })}
              />
            ))}
      </ScrollView>
      <AddRestockModal visible={addModalOpen} onClose={() => setAddModalOpen(false)} />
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
    paddingBottom: 10,
    gap: 10,
    backgroundColor: colors.bg,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleFlex: {
    flex: 1,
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
  filterScroll: {
    flexGrow: 0,
    marginHorizontal: -16,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 8,
  },
  capsule: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  capsuleActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  capsuleText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "700",
  },
  capsuleTextActive: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  listScroll: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 12,
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 14,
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
    fontSize: 26,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
  },
  best: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "700",
  },
  orderRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  orderTotal: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  orderBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.greenBg,
  },
  orderBadgeText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "800",
  },
  delivery: {
    backgroundColor: colors.greenBg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  deliveryText: {
    color: colors.green,
    fontSize: 14,
    fontWeight: "800",
  },
  deliveryMeta: {
    color: colors.ink,
    fontSize: 13,
  },
});

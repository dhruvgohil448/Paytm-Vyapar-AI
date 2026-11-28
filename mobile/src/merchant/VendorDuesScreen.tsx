import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { moneyFromPaise, shelfFor } from "../catalog";
import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import { cardShadow, colors, rupee } from "../theme";
import { arrivalLabel, type RestockOrder } from "../vendors";
import { BackButton, PageTitle, PrimaryButton, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "VendorDues">;

export function openVendorDues(orders: RestockOrder[]): RestockOrder[] {
  return orders.filter(
    (order) => (order.paidWith === "Pay on delivery" || order.paidWith === "Card") && !order.vendorSettled,
  );
}

export function vendorDueTotal(orders: RestockOrder[]): string {
  const paise = openVendorDues(orders).reduce((total, order) => total + order.totalPaise, 0);
  return moneyFromPaise(paise);
}

function dueWhen(order: RestockOrder): string {
  if (!order.placedAt) {
    return arrivalLabel(order.deliveryDate).replace("Arriving ", "Due ");
  }
  const when = new Date(order.placedAt);
  if (Number.isNaN(when.getTime())) {
    return arrivalLabel(order.deliveryDate);
  }
  const now = new Date();
  const time = when.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (when.toDateString() === now.toDateString()) {
    return `Today, ${time}`;
  }
  if (when.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  return when.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function VendorDuesSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const demo = useDemo();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const dues = openVendorDues(demo.restocks);
  const sheetMaxHeight = Math.min(windowHeight * 0.78, windowHeight - insets.top - insets.bottom - 24);
  const listMaxHeight = Math.max(180, sheetMaxHeight - 108);

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={[sheet.backdrop, { paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={sheet.host}>
          <View style={[sheet.card, { maxHeight: sheetMaxHeight }]}>
            <View style={sheet.header}>
              <View style={sheet.headerCopy}>
                <Text style={sheet.title} numberOfLines={2}>Pending Payments to Vendors</Text>
                <Text style={sheet.subtitle} numberOfLines={2}>
                  Open bills: {rupee(vendorDueTotal(demo.restocks))}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close vendor dues" onPress={onClose} style={sheet.close}>
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: listMaxHeight }} contentContainerStyle={sheet.listContent} showsVerticalScrollIndicator={false}>
              {dues.length === 0 ? (
                <Text style={sheet.empty}>No vendor bill is waiting. Pay on delivery or card payment will show up here.</Text>
              ) : (
                dues.map((order, index) => {
                  const unit = shelfFor(order.sku)?.unit ?? "units";
                  const item = order.categoryName ?? order.sku;
                  return (
                    <View key={order.id} style={[sheet.row, index < dues.length - 1 && sheet.rowBorder]}>
                      <View style={sheet.top}>
                        <Text style={sheet.vendor} numberOfLines={1}>
                          {order.vendorName}
                        </Text>
                        <Text style={sheet.amount} numberOfLines={1}>
                          {rupee(moneyFromPaise(order.totalPaise))}
                        </Text>
                      </View>
                      <View style={sheet.pill}>
                        <Text style={sheet.pillText}>{order.paidWith === "Card" ? "Card payment" : "Pay on delivery"}</Text>
                      </View>
                      <View style={sheet.bottom}>
                        <View style={sheet.copy}>
                          <Text style={sheet.item} numberOfLines={2}>
                            {item} ({order.units} {unit})
                          </Text>
                          <Text style={sheet.when} numberOfLines={1}>{dueWhen(order)}</Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Mark ${order.vendorName} paid`}
                          onPress={() => demo.settleVendorDue(order.id)}
                          style={sheet.paid}
                        >
                          <Text style={sheet.paidText}>Mark Paid</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function VendorDuesScreen({ navigation }: Props) {
  const demo = useDemo();
  const dues = openVendorDues(demo.restocks);

  return (
    <ScreenScroll>
      <BackButton onPress={() => navigation.goBack()} />
      <PageTitle
        title="Due to vendors"
        detail="Only orders you chose to pay on delivery. Paytm restocks are already paid."
      />
      <View style={[styles.total, cardShadow]}>
        <Text style={styles.kicker}>Still to pay</Text>
        <Text style={styles.amount}>{rupee(vendorDueTotal(demo.restocks))}</Text>
      </View>
      {dues.length === 0 ? (
        <Text style={styles.empty}>No pay-on-delivery order is waiting. A restock paid on delivery will show up here.</Text>
      ) : null}
      {dues.map((order) => {
        const unit = shelfFor(order.sku)?.unit ?? "units";
        const label = order.categoryName ? `${order.categoryName}` : order.sku;
        return (
          <View key={order.id} style={[styles.row, cardShadow]}>
            <Text style={styles.name}>{label}</Text>
            <Text style={styles.meta}>
              {order.categoryName ? `${order.sku} · ` : ""}
              {order.units} {unit} · {order.vendorName}
            </Text>
            <Text style={styles.meta}>{arrivalLabel(order.deliveryDate)}</Text>
            <Text style={styles.due}>{rupee(moneyFromPaise(order.totalPaise))}</Text>
            <PrimaryButton label="Mark paid" tone="navy" onPress={() => demo.settleVendorDue(order.id)} />
          </View>
        );
      })}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  total: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 4,
  },
  kicker: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  amount: {
    color: colors.ink,
    fontSize: 32,
    fontWeight: "800",
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 6,
  },
  name: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  meta: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  due: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: "800",
  },
});

const sheet = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
    justifyContent: "flex-end",
    paddingHorizontal: 14,
  },
  host: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 28,
    elevation: 10,
  },
  header: {
    backgroundColor: "#002E6E",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: "#F5C451",
    fontSize: 14,
    fontWeight: "700",
  },
  close: {
    flexShrink: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingBottom: 8,
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    padding: 18,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  vendor: {
    flex: 1,
    minWidth: 0,
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "#FEF3C7",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillText: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "800",
  },
  amount: {
    flexShrink: 0,
    marginLeft: 8,
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  item: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
  when: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
  },
  paid: {
    flexShrink: 0,
    backgroundColor: "#00BAF2",
    borderRadius: 10,
    minHeight: 40,
    minWidth: 96,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  paidText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
});

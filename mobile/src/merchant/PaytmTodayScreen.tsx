import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import { cardShadow, colors, rupee } from "../theme";
import type { LedgerEntry } from "../types";
import { BackButton, PageTitle, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "PaytmToday">;

const SHEET_NAVY = "#002E6E";
const SHEET_CYAN = "#00BAF2";

export function paytmReceiptsToday(entries: LedgerEntry[] | undefined): LedgerEntry[] {
  if (!entries) {
    return [];
  }
  const now = new Date();
  return entries
    .filter((entry) => {
      const when = new Date(entry.created_at);
      return (
        !Number.isNaN(when.getTime()) &&
        when.getFullYear() === now.getFullYear() &&
        when.getMonth() === now.getMonth() &&
        when.getDate() === now.getDate()
      );
    })
    .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
}

export function paytmTotalToday(entries: LedgerEntry[] | undefined, extras: LedgerEntry[] = []): string {
  const sum = paytmReceiptsToday([...(entries ?? []), ...extras]).reduce((total, entry) => total + Number(entry.gross_amount), 0);
  return sum.toFixed(2);
}

function receiptTimeLabel(iso: string): string {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) {
    return "";
  }
  return when.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function PaytmTodaySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const demo = useDemo();
  const insets = useSafeAreaInsets();
  const receipts = paytmReceiptsToday([...(demo.ledger?.entries ?? []), ...demo.paytmTestReceipts]);
  const totalToday = paytmTotalToday(demo.ledger?.entries, demo.paytmTestReceipts);
  const txnWord = receipts.length === 1 ? "txn" : "txns";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { paddingBottom: Math.max(insets.bottom, 14) + 16 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheetHost}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderCopy}>
                <Text style={styles.sheetTitle}>Online Payments Received Today</Text>
                <Text style={styles.sheetSubtitle}>
                  {rupee(totalToday)} across {receipts.length} Paytm QR {txnWord}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close payments sheet"
                onPress={onClose}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.simulateBar}>
              <Text style={styles.simulateCopy}>Simulate a customer scanning your Paytm QR:</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Receive a simulated Paytm QR payment"
                onPress={demo.recordTestPaytm}
                style={styles.receiveBtn}
              >
                <Text style={styles.receiveBtnText}>{"+ Receive\nPayment"}</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            >
              {receipts.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>No Paytm QR payments yet today</Text>
                  <Text style={styles.emptyBody}>
                    Tap + Receive Payment above to simulate a customer scanning your Paytm QR.
                  </Text>
                </View>
              ) : (
                receipts.map((entry, index) => {
                  const time = receiptTimeLabel(entry.created_at);
                  const channel = entry.channel ?? "Paytm UPI";
                  const subtitle = time ? `${channel} · ${time}` : channel;
                  const isLast = index === receipts.length - 1;
                  return (
                    <View key={entry.entry_id} style={[styles.txnRow, !isLast && styles.txnRowBorder]}>
                      <View style={styles.rupeeCircle}>
                        <Text style={styles.rupeeGlyph}>₹</Text>
                      </View>
                      <View style={styles.txnCopy}>
                        <Text style={styles.txnName}>{entry.payer_name ?? "Paytm Customer"}</Text>
                        <Text style={styles.txnMeta}>{subtitle}</Text>
                      </View>
                      <Text style={styles.txnAmount}>+{rupee(entry.gross_amount)}</Text>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss payments sheet"
            onPress={onClose}
            style={styles.downBtn}
          >
            <Ionicons name="arrow-down" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function PaytmTodayScreen({ navigation }: Props) {
  const demo = useDemo();
  const receipts = paytmReceiptsToday([...(demo.ledger?.entries ?? []), ...demo.paytmTestReceipts]);

  return (
    <ScreenScroll>
      <BackButton onPress={() => navigation.goBack()} />
      <PageTitle
        title="Paytm today"
        detail="Money customers paid on Paytm today. Cash in the drawer is separate."
      />
      <View style={[styles.total, cardShadow]}>
        <Text style={styles.kicker}>Received</Text>
        <Text style={styles.amount}>{rupee(paytmTotalToday(demo.ledger?.entries, demo.paytmTestReceipts))}</Text>
        <Text style={styles.meta}>
          {receipts.length === 0 ? "No Paytm receipt yet today." : `${receipts.length} ${receipts.length === 1 ? "receipt" : "receipts"}`}
        </Text>
      </View>
      {receipts.map((entry) => (
        <View key={entry.entry_id} style={[styles.row, cardShadow]}>
          <View style={styles.copy}>
            <Text style={styles.name}>{rupee(entry.gross_amount)}</Text>
            <Text style={styles.meta}>Shop keeps {rupee(entry.merchant_net)} · Loan {rupee(entry.loan_deduction)}</Text>
          </View>
        </View>
      ))}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
    justifyContent: "flex-end",
    paddingHorizontal: 14,
  },
  sheetHost: {
    maxHeight: "80%",
    width: "100%",
  },
  sheet: {
    flexShrink: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 28,
    elevation: 10,
  },
  sheetHeader: {
    backgroundColor: SHEET_NAVY,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sheetHeaderCopy: {
    flex: 1,
    gap: 4,
  },
  sheetTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  sheetSubtitle: {
    color: SHEET_CYAN,
    fontSize: 13,
    fontWeight: "700",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  simulateBar: {
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  simulateCopy: {
    flex: 1,
    color: "#475569",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  receiveBtn: {
    backgroundColor: SHEET_CYAN,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  receiveBtnText: {
    color: SHEET_NAVY,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "800",
    textAlign: "center",
  },
  listScroll: {
    flexShrink: 1,
    minHeight: 220,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 34,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyBody: {
    color: "#64748B",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    textAlign: "center",
    paddingHorizontal: 12,
  },
  txnRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  txnRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  rupeeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  rupeeGlyph: {
    color: "#10B981",
    fontSize: 15,
    fontWeight: "800",
  },
  txnCopy: {
    flex: 1,
    gap: 2,
  },
  txnName: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
  },
  txnMeta: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
  txnAmount: {
    color: "#059669",
    fontSize: 16,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  downBtn: {
    marginTop: -22,
    alignSelf: "center",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 12,
  },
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
  row: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  copy: {
    gap: 4,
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
});

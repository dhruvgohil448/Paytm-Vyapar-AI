import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDemo } from "../DemoContext";
import { phoneLabel, udharTotal, type UdharBill } from "../udhar";
import { rupee } from "../theme";
import { RemindLanguageSheet } from "./RemindLanguageSheet";

type CreditProduct = {
  id: string;
  name: string;
  packLabel: string;
  fullName: string;
  defaultVendor: string;
  sales30d: number;
  maxEligibleLoan: number;
  emoji: string;
};

const PRODUCTS: CreditProduct[] = [
  {
    id: "sugar",
    name: "Sugar",
    packLabel: "Sugar (50kg)",
    fullName: "Sugar — Loose / 50kg Bag",
    defaultVendor: "Shree Ganesh Wholesale",
    sales30d: 28000,
    maxEligibleLoan: 3500,
    emoji: "🍚",
  },
  {
    id: "tea",
    name: "Tea",
    packLabel: "Tea (10kg)",
    fullName: "Assam CTC Tea — 10kg Pack",
    defaultVendor: "Mahavir FMCG Wholesale",
    sales30d: 16400,
    maxEligibleLoan: 2100,
    emoji: "🫖",
  },
  {
    id: "oil",
    name: "Mustard oil",
    packLabel: "Mustard Oil (15L)",
    fullName: "Kachi Ghani Mustard Oil — 15L Tin",
    defaultVendor: "Shreeji Agro Agencies",
    sales30d: 22000,
    maxEligibleLoan: 2700,
    emoji: "🫗",
  },
  {
    id: "atta",
    name: "Aashirvaad Atta",
    packLabel: "Atta (50kg)",
    fullName: "Aashirvaad Shudh Chakki Atta — 50kg",
    defaultVendor: "Balaji Grain Traders",
    sales30d: 19000,
    maxEligibleLoan: 2400,
    emoji: "🌾",
  },
];

const TENURE_DAYS = 15;
const TENURE_RATE = 0.015;

function inr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function CreditScreen() {
  const demo = useDemo();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [sub, setSub] = useState<"restock" | "udhar">("restock");
  const [productId, setProductId] = useState("sugar");
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [remindedAt, setRemindedAt] = useState<Record<string, string>>({});
  const [remindBill, setRemindBill] = useState<UdharBill | null>(null);
  const [selectedBill, setSelectedBill] = useState<UdharBill | null>(null);

  const loans = demo.restockLoans;
  const bills = demo.udharBills;
  const totalLimit = 25000;
  const used = loans.reduce((sum, loan) => sum + (loan.totalRepayable - loan.paidSoFar), 0);
  const available = Math.max(0, totalLimit - used);
  const product = PRODUCTS.find((item) => item.id === productId) ?? PRODUCTS[0];
  const principal = Math.max(0, Math.min(product.maxEligibleLoan, available));
  const interest = Math.round(principal * TENURE_RATE);
  const totalRepayable = principal + interest;
  const daily = Math.ceil(totalRepayable / TENURE_DAYS);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast((current) => (current === message ? null : current)), 2800);
  }

  function creditAccount() {
    if (principal <= 0) {
      return;
    }
    demo.drawRestockCredit({
      productName: product.packLabel,
      vendorName: product.defaultVendor,
      principal,
      totalRepayable,
      paidSoFar: 0,
      dailyDeduction: daily,
      daysLeft: TENURE_DAYS,
      disbursedDate: "Today",
    });
    setConfirming(false);
    showToast(`${inr(principal)} credited to your bank account`);
  }

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.header, { marginTop: -insets.top, paddingTop: insets.top + 14 }]}>
        <View style={styles.switcher}>
          <Pressable onPress={() => setSub("restock")} style={[styles.switch, sub === "restock" && styles.switchOn]}>
            <Text style={[styles.switchText, sub === "restock" && styles.switchTextOn]}>Restock Credit</Text>
          </Pressable>
          <Pressable onPress={() => setSub("udhar")} style={[styles.switch, sub === "udhar" && styles.switchOn]}>
            <Text style={[styles.switchText, sub === "udhar" && styles.switchTextOn]} numberOfLines={1}>
              Customer Udhar ({bills.length})
            </Text>
          </Pressable>
        </View>
        <View style={styles.summary}>
          {sub === "restock" ? (
            <>
              <Text style={styles.summaryLabel}>Available Restock Limit</Text>
              <Text style={styles.summaryAmount}>{inr(available)}</Text>
              <Text style={styles.summaryHint}>Based on last 30 days Paytm QR sales</Text>
            </>
          ) : (
            <>
              <Text style={styles.summaryLabel}>Total Customer Udhar</Text>
              <Text style={styles.summaryAmount}>{rupee(udharTotal(bills))}</Text>
              <Text style={styles.summaryHint}>Pending across {bills.length} customers</Text>
            </>
          )}
        </View>
      </View>

      {sub === "restock" ? (
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <Text style={styles.fieldLabel}>Select product to restock</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {PRODUCTS.map((item) => {
              const on = item.id === product.id;
              return (
                <Pressable key={item.id} onPress={() => setProductId(item.id)} style={[styles.chip, on && styles.chipOn]}>
                  <Text style={styles.chipEmoji}>{item.emoji}</Text>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{item.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.card}>
            <View style={styles.productRow}>
              <Text style={styles.emoji}>{product.emoji}</Text>
              <View style={styles.copy}>
                <Text style={styles.productName} numberOfLines={2}>
                  {product.fullName}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  For restock from {product.defaultVendor}
                </Text>
              </View>
            </View>

            <View style={styles.lines}>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>30-Day Paytm Sales</Text>
                <Text style={styles.lineValue}>{inr(product.sales30d)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Eligible credit (15% minus stock)</Text>
                <Text style={styles.lineValueNavy}>{inr(principal)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>15-Day Interest (1.5%)</Text>
                <Text style={styles.lineValue}>{inr(interest)}</Text>
              </View>
            </View>

            <View style={styles.totalBox}>
              <View style={styles.copy}>
                <Text style={styles.totalTitle}>Total payable to Paytm</Text>
                <Text style={styles.meta}>Auto-deducted gently from daily QR sales</Text>
              </View>
              <Text style={styles.totalAmount}>{inr(totalRepayable)}</Text>
            </View>

            <Pressable onPress={() => setConfirming(true)} disabled={principal <= 0} style={[styles.creditBtn, principal <= 0 && styles.creditOff]}>
              <Text style={styles.creditText}>Credit {inr(principal)} to my account</Text>
            </Pressable>
          </View>

          {loans.length > 0 ? (
            <View style={styles.loanBlock}>
              <Text style={styles.fieldLabel}>Active restock loans</Text>
              {loans.map((loan) => {
                const remaining = Math.max(0, loan.totalRepayable - loan.paidSoFar);
                const pct = Math.min(100, Math.round((loan.paidSoFar / loan.totalRepayable) * 100));
                return (
                  <View key={loan.id} style={styles.loan}>
                    <View style={styles.loanTop}>
                      <View style={styles.copy}>
                        <Text style={styles.loanName}>{loan.productName}</Text>
                        <Text style={styles.meta}>Credited {loan.disbursedDate}</Text>
                      </View>
                      <Text style={styles.loanLeft}>{inr(remaining)} left</Text>
                    </View>
                    <View style={styles.track}>
                      <View style={[styles.trackFill, { width: `${Math.max(pct, 4)}%` }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {bills.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>All udhar settled</Text>
              <Text style={styles.meta}>No pending customer balances right now.</Text>
            </View>
          ) : (
            bills.map((bill) => (
              <Pressable key={bill.id} onPress={() => setSelectedBill(bill)} style={styles.udharRow}>
                <View style={styles.copy}>
                  <Text style={styles.loanName} numberOfLines={1}>
                    {bill.name}
                  </Text>
                  <Text style={styles.meta}>+91 {phoneLabel(bill.phone)}</Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {bill.item}
                  </Text>
                </View>
                <View style={styles.udharRight}>
                  <View style={styles.udharAmountWrap}>
                    <Text style={styles.udharAmount}>{rupee(bill.amount)}</Text>
                    {remindedAt[bill.id] ? <Text style={styles.reminded}>Reminded</Text> : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Send WhatsApp reminder to ${bill.name}`}
                    onPress={() => setRemindBill(bill)}
                    style={[styles.bell, remindedAt[bill.id] ? styles.bellSent : null]}
                  >
                    <Ionicons name="notifications" size={16} color={remindedAt[bill.id] ? "#059669" : "#002E6E"} />
                  </Pressable>
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}

      {toast ? (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={16} color="#00BAF2" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <Modal visible={confirming} transparent animationType="slide" onRequestClose={() => setConfirming(false)}>
        <Pressable style={styles.backdrop} onPress={() => setConfirming(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Credit your account</Text>
              <Pressable accessibilityLabel="Close" onPress={() => setConfirming(false)} style={styles.close}>
                <Ionicons name="close" size={18} color="#64748B" />
              </Pressable>
            </View>
            <Text style={styles.sheetHint}>
              This restock credit is added to your bank account. You repay Paytm from QR sales.
            </Text>
            <View style={styles.sheetBox}>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Credited to</Text>
                <Text style={styles.lineValue}>Your bank account</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Credit amount</Text>
                <Text style={styles.lineValue}>{inr(principal)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Total due ({TENURE_DAYS} days)</Text>
                <Text style={styles.lineValueNavy}>{inr(totalRepayable)}</Text>
              </View>
            </View>
            <Pressable onPress={creditAccount} style={styles.creditBtn}>
              <Text style={styles.creditText}>Credit {inr(principal)} to my account</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={selectedBill !== null} transparent animationType="slide" onRequestClose={() => setSelectedBill(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSelectedBill(null)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.sheetHead}>
              <View style={styles.copy}>
                <Text style={styles.sheetTitle}>{selectedBill?.name}</Text>
                <Text style={styles.meta}>{selectedBill ? `+91 ${phoneLabel(selectedBill.phone)}` : ""}</Text>
              </View>
              <Pressable accessibilityLabel="Close" onPress={() => setSelectedBill(null)} style={styles.close}>
                <Ionicons name="close" size={18} color="#64748B" />
              </Pressable>
            </View>
            <View style={styles.sheetBox}>
              <Text style={styles.meta}>Items: {selectedBill?.item}</Text>
              <Text style={styles.pending}>{selectedBill ? `Pending: ${rupee(selectedBill.amount)}` : ""}</Text>
            </View>
            <Pressable
              onPress={() => {
                if (!selectedBill) {
                  return;
                }
                demo.settleUdhar(selectedBill.id);
                showToast(`${rupee(selectedBill.amount)} udhar settled for ${selectedBill.name}`);
                setSelectedBill(null);
              }}
              style={styles.creditBtn}
            >
              <Text style={styles.creditText}>Mark udhar as paid</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <RemindLanguageSheet
        bill={remindBill}
        onClose={() => setRemindBill(null)}
        onSent={(sent) => {
          const time = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
          setRemindedAt((current) => ({ ...current, [sent.id]: time }));
          setRemindBill(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F7FA" },
  header: {
    backgroundColor: "#002E6E",
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 16,
  },
  switcher: { flexDirection: "row", backgroundColor: "#001F4D", borderRadius: 14, padding: 4, gap: 4 },
  switch: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  switchOn: { backgroundColor: "#FFFFFF" },
  switchText: { color: "#BAE6FD", fontSize: 13, fontWeight: "800" },
  switchTextOn: { color: "#002E6E" },
  summary: { paddingHorizontal: 4, gap: 2 },
  summaryLabel: { color: "#BAE6FD", fontSize: 13, fontWeight: "600" },
  summaryAmount: { color: "#FFFFFF", fontSize: 34, fontWeight: "800", letterSpacing: -0.6 },
  summaryHint: { color: "rgba(186, 230, 253, 0.85)", fontSize: 12, fontWeight: "600", marginTop: 2 },
  body: { padding: 16, paddingBottom: 28, gap: 12 },
  fieldLabel: { color: "#64748B", fontSize: 13, fontWeight: "800" },
  chips: { gap: 8, paddingBottom: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipOn: { backgroundColor: "#002E6E", borderColor: "#002E6E" },
  chipEmoji: { fontSize: 14 },
  chipText: { color: "#334155", fontSize: 13, fontWeight: "800" },
  chipTextOn: { color: "#FFFFFF" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E2E8F0", padding: 16, gap: 14 },
  productRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  emoji: { width: 44, height: 44, borderRadius: 12, backgroundColor: "#F8FAFC", textAlign: "center", lineHeight: 44, fontSize: 22 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  productName: { color: "#0F172A", fontSize: 15, fontWeight: "800" },
  meta: { color: "#64748B", fontSize: 12, fontWeight: "600" },
  lines: { gap: 0 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  lineLabel: { flex: 1, color: "#64748B", fontSize: 13, fontWeight: "600" },
  lineValue: { color: "#0F172A", fontSize: 13, fontWeight: "800" },
  lineValueNavy: { color: "#002E6E", fontSize: 13, fontWeight: "800" },
  totalBox: { backgroundColor: "#F8FAFC", borderRadius: 14, padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  totalTitle: { color: "#0F172A", fontSize: 13, fontWeight: "800" },
  totalAmount: { color: "#002E6E", fontSize: 18, fontWeight: "800" },
  creditBtn: { minHeight: 52, borderRadius: 14, backgroundColor: "#002E6E", alignItems: "center", justifyContent: "center" },
  creditOff: { opacity: 0.45 },
  creditText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  loanBlock: { gap: 8 },
  loan: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 14, gap: 8 },
  loanTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  loanName: { color: "#0F172A", fontSize: 14, fontWeight: "800" },
  loanLeft: { color: "#002E6E", fontSize: 13, fontWeight: "800" },
  track: { height: 6, borderRadius: 999, backgroundColor: "#F1F5F9", overflow: "hidden" },
  trackFill: { height: 6, borderRadius: 999, backgroundColor: "#00BAF2" },
  emptyCard: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 24, alignItems: "center", gap: 4 },
  emptyTitle: { color: "#0F172A", fontSize: 15, fontWeight: "800" },
  udharRow: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  udharRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  udharAmountWrap: { alignItems: "flex-end", gap: 2 },
  udharAmount: { color: "#E11D48", fontSize: 15, fontWeight: "800" },
  reminded: { color: "#059669", fontSize: 11, fontWeight: "700" },
  bell: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#E0F7FE", alignItems: "center", justifyContent: "center" },
  bellSent: { backgroundColor: "#ECFDF5" },
  toast: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toastText: { color: "#FFFFFF", flex: 1, fontSize: 13, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end", padding: 12 },
  sheet: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 18, gap: 12 },
  sheetHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  sheetTitle: { color: "#0F172A", fontSize: 18, fontWeight: "800" },
  sheetHint: { color: "#475569", fontSize: 13, lineHeight: 18 },
  sheetBox: { backgroundColor: "#F8FAFC", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", paddingHorizontal: 12, paddingVertical: 4, gap: 2 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  pending: { color: "#E11D48", fontSize: 18, fontWeight: "800", paddingVertical: 8 },
});

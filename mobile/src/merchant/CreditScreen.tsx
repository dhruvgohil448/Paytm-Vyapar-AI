import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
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
  currentStock: number;
  unit: string;
  suggestedQty: number;
  defaultVendor: string;
  vendorUpi: string;
  sales30d: number;
  unitsSold30d: string;
  cap15Percent: number;
  stockBufferDeduction: number;
  maxEligibleLoan: number;
  emoji: string;
  status: "low" | "critical" | "restocked";
};

const TENURES = [
  { days: 7, rate: 0.008, label: "7 Days", rateText: "0.8%" },
  { days: 15, rate: 0.015, label: "15 Days", rateText: "1.5%" },
  { days: 30, rate: 0.028, label: "30 Days", rateText: "2.8%" },
];

const PRODUCTS: CreditProduct[] = [
  {
    id: "sugar",
    name: "Sugar",
    packLabel: "Sugar (50kg)",
    fullName: "Sugar — Loose / 50kg Bag",
    currentStock: 10.8,
    unit: "kg",
    suggestedQty: 50,
    defaultVendor: "Shree Ganesh Wholesale",
    vendorUpi: "shreeganesh.wholesale@paytm",
    sales30d: 28000,
    unitsSold30d: "420 kg sold via QR",
    cap15Percent: 4200,
    stockBufferDeduction: 700,
    maxEligibleLoan: 3500,
    emoji: "🍚",
    status: "low",
  },
  {
    id: "tea",
    name: "Tea",
    packLabel: "Tea (10kg)",
    fullName: "Assam CTC Tea — 10kg Pack",
    currentStock: 2.4,
    unit: "pack",
    suggestedQty: 10,
    defaultVendor: "Mahavir FMCG Wholesale",
    vendorUpi: "mahavirfmcg@paytm",
    sales30d: 16400,
    unitsSold30d: "68 packs sold via QR",
    cap15Percent: 2460,
    stockBufferDeduction: 360,
    maxEligibleLoan: 2100,
    emoji: "🫖",
    status: "critical",
  },
  {
    id: "oil",
    name: "Mustard oil",
    packLabel: "Mustard Oil (15L)",
    fullName: "Kachi Ghani Mustard Oil — 15L Tin",
    currentStock: 4,
    unit: "L",
    suggestedQty: 15,
    defaultVendor: "Shreeji Agro Agencies",
    vendorUpi: "shreejiagro@paytm",
    sales30d: 22000,
    unitsSold30d: "145 L sold via QR",
    cap15Percent: 3300,
    stockBufferDeduction: 600,
    maxEligibleLoan: 2700,
    emoji: "🫗",
    status: "low",
  },
  {
    id: "atta",
    name: "Aashirvaad Atta",
    packLabel: "Atta (50kg)",
    fullName: "Aashirvaad Shudh Chakki Atta — 50kg",
    currentStock: 6,
    unit: "kg",
    suggestedQty: 50,
    defaultVendor: "Balaji Grain Traders",
    vendorUpi: "balajigrains@paytm",
    sales30d: 19000,
    unitsSold30d: "380 kg sold via QR",
    cap15Percent: 2850,
    stockBufferDeduction: 450,
    maxEligibleLoan: 2400,
    emoji: "🌾",
    status: "low",
  },
];

function inr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function CreditScreen() {
  const demo = useDemo();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [sub, setSub] = useState<"restock" | "udhar">("restock");
  const [products, setProducts] = useState(PRODUCTS);
  const loans = demo.restockLoans;
  const [productId, setProductId] = useState("sugar");
  const [amount, setAmount] = useState(3500);
  const [tenureDays, setTenureDays] = useState(15);
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [remindedAt, setRemindedAt] = useState<Record<string, string>>({});
  const [remindBill, setRemindBill] = useState<UdharBill | null>(null);

  const totalLimit = 25000;
  const bills = demo.udharBills;
  const used = loans.reduce((sum, loan) => sum + (loan.totalRepayable - loan.paidSoFar), 0);
  const available = Math.max(0, totalLimit - used);
  const product = products.find((item) => item.id === productId) ?? products[0];
  const maxLoan = Math.max(0, Math.min(product.maxEligibleLoan, available));
  const tenure = TENURES.find((item) => item.days === tenureDays) ?? TENURES[1];
  const principal = maxLoan <= 0 ? 0 : Math.min(Math.max(500, amount), maxLoan);
  const interest = Math.round(principal * tenure.rate);
  const totalRepayable = principal + interest;
  const daily = Math.ceil(totalRepayable / tenure.days);
  const presets = useMemo(() => {
    const mid = Math.round((maxLoan * 0.45) / 100) * 100;
    const high = Math.round((maxLoan * 0.72) / 100) * 100;
    return [mid, high, maxLoan];
  }, [maxLoan]);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast((current) => (current === message ? null : current)), 2800);
  }

  function chooseProduct(next: CreditProduct) {
    setProductId(next.id);
    setAmount(Math.min(next.maxEligibleLoan, available));
  }

  function confirmPay() {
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
      daysLeft: tenure.days,
      disbursedDate: "Today",
    });
    setProducts((current) =>
      current.map((item) =>
        item.id === product.id
          ? { ...item, currentStock: Number((item.currentStock + item.suggestedQty).toFixed(1)), status: "restocked" }
          : item,
      ),
    );
    setPaying(false);
    showToast(`${inr(principal)} credited to your Paytm merchant account`);
  }

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.header, { marginTop: -insets.top, paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <View style={styles.brand}>
            <Text style={styles.brandPay}>
              Pay<Text style={styles.brandTm}>tm</Text>
            </Text>
          </View>
          <Text style={styles.headerTitle}>Merchant Credit Hub</Text>
        </View>
        <View style={styles.switcher}>
          <Pressable onPress={() => setSub("restock")} style={[styles.switch, sub === "restock" && styles.switchOn]}>
            <Ionicons name="flash" size={14} color={sub === "restock" ? "#00BAF2" : "#7DD3FC"} />
            <Text style={[styles.switchText, sub === "restock" && styles.switchTextOn]}>Restock Credit</Text>
          </Pressable>
          <Pressable onPress={() => setSub("udhar")} style={[styles.switch, sub === "udhar" && styles.switchOn]}>
            <Ionicons name="book" size={14} color={sub === "udhar" ? "#002E6E" : "#7DD3FC"} />
            <Text style={[styles.switchText, sub === "udhar" && styles.switchTextOn]} numberOfLines={1}>
              Customer Udhar ({bills.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {sub === "restock" ? (
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.limitCard}>
            <View style={styles.limitTop}>
              <Text style={styles.limitKicker}>Paytm Instant Restock Limit</Text>
              <View style={styles.zeroPill}>
                <Ionicons name="shield-checkmark" size={12} color="#002E6E" />
                <Text style={styles.zeroText}>Zero Collateral</Text>
              </View>
            </View>
            <Text style={styles.limitAmount}>{inr(available)}</Text>
            <Text style={styles.limitMeta}>Available out of {inr(totalLimit)} limit</Text>
            <Text style={styles.limitActive}>{inr(used)} active</Text>
            <View style={styles.track}>
              <View style={[styles.trackFill, { width: `${Math.min(100, (available / totalLimit) * 100)}%` }]} />
            </View>
            <Text style={styles.limitNote}>
              Credit lands in your Paytm merchant account. Repay it from QR collections. The amount you still owe shows on Home.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.sectionKicker}>Select product to restock</Text>
              <Text style={styles.rulePill}>15% Sales Rule</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {products.map((item) => {
                const on = item.id === product.id;
                return (
                  <Pressable key={item.id} onPress={() => chooseProduct(item)} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={styles.chipEmoji}>{item.emoji}</Text>
                    <Text style={[styles.chipText, on && styles.chipTextOn]} numberOfLines={1}>
                      {item.packLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.productRow}>
              <Text style={styles.emoji}>{product.emoji}</Text>
              <View style={styles.productCopy}>
                <Text style={styles.productName} numberOfLines={2}>
                  {product.fullName}
                </Text>
                <Text style={styles.productMeta} numberOfLines={1}>
                  Vendor: {product.defaultVendor}
                </Text>
              </View>
              <Text style={styles.stockPill}>
                Stock: {product.currentStock} {product.unit}
              </Text>
            </View>

            <View style={styles.formula}>
              <View style={styles.formulaCol}>
                <Text style={styles.formulaLabel}>30d Paytm Sales</Text>
                <Text style={styles.formulaValue}>{inr(product.sales30d)}</Text>
                <Text style={styles.formulaHint} numberOfLines={2}>
                  {product.unitsSold30d}
                </Text>
              </View>
              <View style={styles.formulaCol}>
                <Text style={[styles.formulaLabel, styles.formulaNavy]}>15% Sales Cap</Text>
                <Text style={[styles.formulaValue, styles.formulaNavy]}>{inr(product.cap15Percent)}</Text>
                <Text style={styles.formulaHint}>15% of 30d QR</Text>
              </View>
              <View style={styles.formulaCol}>
                <Text style={[styles.formulaLabel, styles.formulaAmber]}>Shelf Stock Adj.</Text>
                <Text style={[styles.formulaValue, styles.formulaAmber]}>-{inr(product.stockBufferDeduction)}</Text>
                <Text style={styles.formulaHint}>
                  {product.currentStock} {product.unit} left
                </Text>
              </View>
            </View>
            <View style={styles.eligible}>
              <Text style={styles.eligibleLabel}>Max eligible loan for {product.name}</Text>
              <Text style={styles.eligibleAmount}>{inr(maxLoan)}</Text>
            </View>

            <View style={styles.amountHead}>
              <Text style={styles.fieldLabel}>Choose credit amount to pay vendor</Text>
              <Text style={styles.amountNow}>{inr(principal)}</Text>
            </View>
            <View style={styles.stepRow}>
              <Pressable
                accessibilityLabel="Decrease credit amount"
                onPress={() => setAmount(Math.max(500, principal - 100))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepBtnText}>−</Text>
              </Pressable>
              <View style={styles.amountTrack}>
                <View style={[styles.amountFill, { width: `${maxLoan <= 0 ? 0 : (principal / maxLoan) * 100}%` }]} />
              </View>
              <Pressable
                accessibilityLabel="Increase credit amount"
                onPress={() => setAmount(Math.min(maxLoan, principal + 100))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepBtnText}>+</Text>
              </Pressable>
            </View>
            <View style={styles.presetRow}>
              {presets.map((preset, index) => (
                <Pressable
                  key={`${preset}-${index}`}
                  onPress={() => setAmount(preset)}
                  style={[styles.preset, principal === preset && styles.presetOn]}
                >
                  <Text style={[styles.presetText, principal === preset && styles.presetTextOn]} numberOfLines={1}>
                    {inr(preset)}
                    {index === 2 ? " max" : ""}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Repayment tenure, taken from QR receipts</Text>
            <View style={styles.presetRow}>
              {TENURES.map((item) => {
                const on = tenureDays === item.days;
                return (
                  <Pressable key={item.days} onPress={() => setTenureDays(item.days)} style={[styles.tenure, on && styles.tenureOn]}>
                    <Text style={[styles.tenureLabel, on && styles.tenureLabelOn]}>{item.label}</Text>
                    <Text style={styles.tenureRate}>{item.rateText} fee</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.breakdown}>
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>Principal paid to vendor</Text>
                <Text style={styles.breakValue}>{inr(principal)}</Text>
              </View>
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>
                  Interest ({tenure.rateText} for {tenure.days}d)
                </Text>
                <Text style={styles.breakInterest}>+{inr(interest)}</Text>
              </View>
              <View style={styles.breakTotal}>
                <Text style={styles.breakTotalLabel}>Total repayable</Text>
                <Text style={styles.breakTotalValue}>{inr(totalRepayable)}</Text>
              </View>
              <View style={styles.daily}>
                <Text style={styles.dailyLabel}>Daily QR auto-deduction</Text>
                <Text style={styles.dailyValue}>~{inr(daily)} / day</Text>
              </View>
            </View>

            <Pressable onPress={() => setPaying(true)} disabled={principal <= 0} style={styles.payBtn}>
              <Text style={styles.payBtnText}>Credit {inr(principal)} to my account</Text>
              <Ionicons name="arrow-forward" size={16} color="#00BAF2" />
            </Pressable>
          </View>

          <Text style={styles.sectionKicker}>Other eligible products</Text>
          {products
            .filter((item) => item.id !== product.id)
            .map((item) => (
              <Pressable key={item.id} onPress={() => chooseProduct(item)} style={styles.other}>
                <Text style={styles.otherEmoji}>{item.emoji}</Text>
                <View style={styles.productCopy}>
                  <Text style={styles.otherName} numberOfLines={1}>
                    {item.packLabel}
                  </Text>
                  <Text style={styles.productMeta}>30d sales {inr(item.sales30d)}</Text>
                </View>
                <Text style={styles.upto}>Up to {inr(item.maxEligibleLoan)}</Text>
              </Pressable>
            ))}

          <Text style={styles.sectionKicker}>Active restock loans ({loans.length})</Text>
          {loans.length === 0 ? (
            <Text style={styles.empty}>No active product loans. Full {inr(totalLimit)} limit is available.</Text>
          ) : (
            loans.map((loan) => {
              const left = loan.totalRepayable - loan.paidSoFar;
              const pct = Math.round((loan.paidSoFar / loan.totalRepayable) * 100);
              return (
                <View key={loan.id} style={styles.loan}>
                  <View style={styles.loanTop}>
                    <View style={styles.productCopy}>
                      <Text style={styles.loanTag}>
                        Paid to {loan.vendorName} · {loan.disbursedDate}
                      </Text>
                      <Text style={styles.otherName}>{loan.productName}</Text>
                    </View>
                    <View style={styles.loanRight}>
                      <Text style={styles.loanLeft}>{inr(left)} left</Text>
                      <Text style={styles.productMeta}>of {inr(loan.totalRepayable)}</Text>
                    </View>
                  </View>
                  <View style={styles.loanTrack}>
                    <View style={[styles.loanFill, { width: `${Math.max(8, pct)}%` }]} />
                  </View>
                  <View style={styles.loanFoot}>
                    <Text style={styles.productMeta}>
                      {inr(loan.dailyDeduction)}/day · {loan.daysLeft}d left
                    </Text>
                    <Pressable
                      onPress={() => {
                        demo.settleRestockLoan(loan.id);
                        showToast(`${loan.productName} repaid to Paytm. Pending payment updated.`);
                      }}
                      style={styles.settle}
                    >
                      <Text style={styles.settleText}>Settle early</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.udharTotal}>
            <View>
              <Text style={styles.udharKicker}>Total customer udhar</Text>
              <Text style={styles.udharAmount}>{rupee(udharTotal(bills))}</Text>
            </View>
            <Text style={styles.udharCount}>{bills.length} pending</Text>
          </View>
          {bills.length === 0 ? (
            <Text style={styles.empty}>No customer still owes the shop.</Text>
          ) : (
            bills.map((bill) => (
              <View key={bill.id} style={styles.udharCard}>
                <View style={styles.loanTop}>
                  <View style={styles.productCopy}>
                    <View style={styles.nameRow}>
                      <Text style={styles.otherName} numberOfLines={1}>
                        {bill.name}
                      </Text>
                      <Text style={styles.duePill}>{bill.days <= 0 ? "Today" : `${bill.days}d due`}</Text>
                    </View>
                    <Text style={styles.productMeta}>+91 {phoneLabel(bill.phone)}</Text>
                    <Text style={styles.itemText} numberOfLines={2}>
                      {bill.item}
                    </Text>
                  </View>
                  <Text style={styles.udharDue}>{rupee(bill.amount)}</Text>
                </View>
                <View style={styles.udharActions}>
                  <Pressable
                    onPress={() => setRemindBill(bill)}
                    style={[styles.whatsapp, remindedAt[bill.id] ? styles.whatsappSent : null]}
                  >
                    <Ionicons name="notifications" size={14} color={remindedAt[bill.id] ? "#047857" : "#FFFFFF"} />
                    <Text style={[styles.whatsappText, remindedAt[bill.id] ? styles.whatsappSentText : null]} numberOfLines={1}>
                      {remindedAt[bill.id] ? `Reminded (${remindedAt[bill.id]})` : "WhatsApp reminder"}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => demo.settleUdhar(bill.id)} style={styles.markPaid}>
                    <Text style={styles.markPaidText}>Mark Paid</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {toast ? (
        <View style={[styles.toast, { bottom: 16 }]}>
          <Ionicons name="checkmark-circle" size={16} color="#00BAF2" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <Modal visible={paying} transparent animationType="slide" onRequestClose={() => setPaying(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPaying(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.sheetHead}>
              <View style={styles.productCopy}>
                <Text style={styles.sheetTitle}>Credit your Paytm account</Text>
                <Text style={styles.productMeta}>The loan is added to your merchant account, not paid to the vendor</Text>
              </View>
              <Pressable accessibilityLabel="Close" onPress={() => setPaying(false)} style={styles.close}>
                <Ionicons name="close" size={18} color="#64748B" />
              </Pressable>
            </View>
            <View style={styles.sheetBox}>
              <SheetLine label="Credited to" value="Your Paytm merchant account" />
              <SheetLine label="You still buy from" value={product.defaultVendor} />
              <SheetLine label="Stock item" value={product.packLabel} />
              <SheetLine label="Loan principal" value={inr(principal)} />
              <SheetLine label={`Interest (${tenure.days} days)`} value={`+${inr(interest)}`} />
              <SheetLine label={`Total due (${tenure.days} days)`} value={inr(totalRepayable)} strong />
            </View>
            <Pressable onPress={confirmPay} style={styles.payBtn}>
              <Text style={styles.payBtnText}>Credit {inr(principal)} to my account</Text>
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

function SheetLine({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.breakRow}>
      <Text style={styles.breakLabel}>{label}</Text>
      <Text style={[strong ? styles.breakTotalValue : styles.breakValue, styles.sheetValue]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F7FA" },
  header: {
    backgroundColor: "#002E6E",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 12,
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: {
    width: 36,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  brandPay: { color: "#002E6E", fontSize: 10, fontWeight: "900" },
  brandTm: { color: "#00BAF2" },
  headerTitle: { flex: 1, color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  switcher: { flexDirection: "row", backgroundColor: "#001F4D", borderRadius: 14, padding: 4, gap: 4 },
  switch: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  switchOn: { backgroundColor: "#FFFFFF" },
  switchText: { color: "#BAE6FD", fontSize: 12, fontWeight: "800" },
  switchTextOn: { color: "#002E6E" },
  body: { padding: 14, paddingBottom: 28, gap: 12 },
  limitCard: { backgroundColor: "#003885", borderRadius: 18, padding: 16, gap: 4 },
  limitTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  limitKicker: { flex: 1, color: "#BAE6FD", fontSize: 12, fontWeight: "700" },
  zeroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#00BAF2",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  zeroText: { color: "#002E6E", fontSize: 10, fontWeight: "800" },
  limitAmount: { color: "#FFFFFF", fontSize: 30, fontWeight: "800" },
  limitMeta: { color: "#BAE6FD", fontSize: 12, fontWeight: "600" },
  limitActive: { color: "#FCD34D", fontSize: 12, fontWeight: "800" },
  track: { height: 8, borderRadius: 999, backgroundColor: "#001B42", overflow: "hidden", marginTop: 8 },
  trackFill: { height: 8, borderRadius: 999, backgroundColor: "#00BAF2" },
  limitNote: { color: "#E0F2FE", fontSize: 12, lineHeight: 17, marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E2E8F0", padding: 14, gap: 12 },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  sectionKicker: { color: "#64748B", fontSize: 12, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.3 },
  rulePill: { color: "#002E6E", backgroundColor: "#E0F7FE", borderRadius: 999, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 3, fontSize: 10, fontWeight: "800" },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipOn: { backgroundColor: "#002E6E", borderColor: "#002E6E" },
  chipEmoji: { fontSize: 14 },
  chipText: { color: "#334155", fontSize: 12, fontWeight: "800" },
  chipTextOn: { color: "#FFFFFF" },
  productRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  emoji: { fontSize: 26, width: 44, height: 44, textAlign: "center", lineHeight: 44, backgroundColor: "#F0F9FF", borderRadius: 12, overflow: "hidden" },
  productCopy: { flex: 1, minWidth: 0, gap: 2 },
  productName: { color: "#0F172A", fontSize: 14, fontWeight: "800" },
  productMeta: { color: "#64748B", fontSize: 12, fontWeight: "600" },
  stockPill: { color: "#B45309", backgroundColor: "#FFFBEB", borderRadius: 8, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: "800" },
  formula: { flexDirection: "row", backgroundColor: "#F8FAFC", borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  formulaCol: { flex: 1, minWidth: 0, padding: 8, gap: 2, alignItems: "center" },
  formulaLabel: { color: "#64748B", fontSize: 10, fontWeight: "700", textAlign: "center" },
  formulaValue: { color: "#0F172A", fontSize: 13, fontWeight: "800", textAlign: "center" },
  formulaHint: { color: "#94A3B8", fontSize: 10, fontWeight: "600", textAlign: "center" },
  formulaNavy: { color: "#002E6E" },
  formulaAmber: { color: "#B45309" },
  eligible: {
    backgroundColor: "#E0F7FE",
    borderLeftWidth: 4,
    borderLeftColor: "#00BAF2",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  eligibleLabel: { flex: 1, color: "#002E6E", fontSize: 12, fontWeight: "800" },
  eligibleAmount: { color: "#002E6E", fontSize: 16, fontWeight: "800" },
  amountHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  fieldLabel: { flex: 1, color: "#334155", fontSize: 13, fontWeight: "800" },
  amountNow: { color: "#002E6E", fontSize: 16, fontWeight: "800" },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  stepBtnText: { color: "#0F172A", fontSize: 20, fontWeight: "700" },
  amountTrack: { flex: 1, height: 8, borderRadius: 999, backgroundColor: "#E2E8F0", overflow: "hidden" },
  amountFill: { height: 8, backgroundColor: "#002E6E" },
  presetRow: { flexDirection: "row", gap: 8 },
  preset: { flex: 1, minWidth: 0, minHeight: 36, borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  presetOn: { backgroundColor: "#E0F7FE", borderColor: "#00BAF2" },
  presetText: { color: "#475569", fontSize: 12, fontWeight: "800" },
  presetTextOn: { color: "#002E6E" },
  tenure: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", paddingVertical: 8, alignItems: "center", gap: 2 },
  tenureOn: { borderColor: "#002E6E", backgroundColor: "#F8FAFC" },
  tenureLabel: { color: "#475569", fontSize: 12, fontWeight: "800" },
  tenureLabelOn: { color: "#002E6E" },
  tenureRate: { color: "#00BAF2", fontSize: 11, fontWeight: "700" },
  breakdown: { backgroundColor: "#F8FAFC", borderRadius: 12, padding: 12, gap: 8 },
  breakRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  breakLabel: { flex: 1, color: "#64748B", fontSize: 12, fontWeight: "600" },
  breakValue: { color: "#0F172A", fontSize: 13, fontWeight: "800" },
  breakInterest: { color: "#B45309", fontSize: 13, fontWeight: "800" },
  breakTotal: { borderTopWidth: 1, borderTopColor: "#E2E8F0", paddingTop: 8, flexDirection: "row", justifyContent: "space-between" },
  breakTotalLabel: { color: "#002E6E", fontSize: 14, fontWeight: "800" },
  breakTotalValue: { color: "#002E6E", fontSize: 14, fontWeight: "800" },
  daily: { backgroundColor: "#ECFDF5", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, flexDirection: "row", justifyContent: "space-between", gap: 8 },
  dailyLabel: { color: "#047857", fontSize: 12, fontWeight: "700" },
  dailyValue: { color: "#047857", fontSize: 12, fontWeight: "800" },
  payBtn: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#002E6E",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  payBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", textAlign: "center" },
  other: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  otherEmoji: { fontSize: 20, width: 40, textAlign: "center" },
  otherName: { color: "#0F172A", fontSize: 14, fontWeight: "800" },
  upto: { color: "#047857", backgroundColor: "#ECFDF5", borderRadius: 999, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 4, fontSize: 11, fontWeight: "800" },
  empty: { color: "#64748B", fontSize: 14, lineHeight: 20, fontWeight: "600", backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14 },
  loan: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 12, gap: 8 },
  loanTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  loanRight: { alignItems: "flex-end" },
  loanTag: { color: "#047857", fontSize: 11, fontWeight: "700" },
  loanLeft: { color: "#002E6E", fontSize: 14, fontWeight: "800" },
  loanTrack: { height: 8, borderRadius: 999, backgroundColor: "#F1F5F9", overflow: "hidden" },
  loanFill: { height: 8, backgroundColor: "#10B981" },
  loanFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  settle: { borderWidth: 1, borderColor: "#002E6E", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  settleText: { color: "#002E6E", fontSize: 12, fontWeight: "800" },
  udharTotal: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA", borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  udharKicker: { color: "#9F1239", fontSize: 12, fontWeight: "800" },
  udharAmount: { color: "#E11D48", fontSize: 28, fontWeight: "800" },
  udharCount: { color: "#9F1239", backgroundColor: "#FFFFFF", borderRadius: 12, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, fontWeight: "800" },
  udharCard: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 12, gap: 10 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  duePill: { color: "#E11D48", backgroundColor: "#FEF2F2", borderRadius: 6, overflow: "hidden", paddingHorizontal: 6, paddingVertical: 2, fontSize: 10, fontWeight: "800" },
  itemText: { color: "#475569", fontSize: 12, fontWeight: "600" },
  udharDue: { color: "#E11D48", fontSize: 16, fontWeight: "800" },
  udharActions: { flexDirection: "row", gap: 8 },
  whatsapp: { flex: 1, minHeight: 40, borderRadius: 12, backgroundColor: "#25D366", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 8 },
  whatsappSent: { backgroundColor: "#ECFDF5", borderWidth: 1, borderColor: "#A7F3D0" },
  whatsappText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  whatsappSentText: { color: "#047857" },
  markPaid: { minHeight: 40, borderRadius: 12, backgroundColor: "#F1F5F9", paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  markPaidText: { color: "#334155", fontSize: 12, fontWeight: "800" },
  toast: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: "#0F172A",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toastText: { flex: 1, color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end", padding: 12 },
  sheet: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 16, gap: 14 },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  sheetTitle: { color: "#0F172A", fontSize: 17, fontWeight: "800" },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  sheetBox: { backgroundColor: "#F8FAFC", borderRadius: 14, padding: 12, gap: 8 },
  sheetValue: { flexShrink: 1, textAlign: "right" },
});

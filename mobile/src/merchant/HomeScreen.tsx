import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { shelfFor, shelfImage } from "../catalog";
import { useDemo } from "../DemoContext";
import type { MerchantStackParamList, MerchantTabParamList } from "../navigation";
import { colors, rupee, SHOP_NAME } from "../theme";
import { phoneLabel, udharTotal, type UdharBill } from "../udhar";
import { WHOLESALERS } from "../vendors";
import { ErrorNote } from "../ui";
import { PaytmTodaySheet, paytmReceiptsToday, paytmTotalToday } from "./PaytmTodayScreen";
import { RemindLanguageSheet } from "./RemindLanguageSheet";
import { vendorDueTotal, VendorDuesSheet } from "./VendorDuesScreen";

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, "Home">,
  NativeStackScreenProps<MerchantStackParamList>
>;

const NAVY = "#002E6E";
const CYAN = "#00BAF2";
const SLATE = "#64748B";
const INK = "#0F172A";
const LINE = "#E2E8F0";
const SCREEN = "#F5F7FA";

function quantityLabel(value: string, unit: string): string {
  const amount = Number(value);
  if (Number.isNaN(amount)) {
    return `${value} ${unit}`;
  }
  const shown = Number.isInteger(amount)
    ? amount.toLocaleString("en-IN")
    : amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return `${shown} ${unit}`;
}

export function HomeScreen({ navigation }: Props) {
  const demo = useDemo();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const focused = useIsFocused();
  const today = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  const dueToday = demo.inventory.filter((item) => item.alert === "RED");
  const paytmReceipts = paytmReceiptsToday([...(demo.ledger?.entries ?? []), ...demo.paytmTestReceipts]);
  const paytmToday = paytmTotalToday(demo.ledger?.entries, demo.paytmTestReceipts);
  const vendorDue = vendorDueTotal(demo.restocks);
  const udhar = udharTotal(demo.udharBills);
  const reminders = demo.udharBills.slice(0, 3);
  const [editingCash, setEditingCash] = useState(false);
  const [payingPaytm, setPayingPaytm] = useState(false);
  const [paytmPin, setPaytmPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const paytmPending = demo.restockLoans.reduce((sum, loan) => sum + (loan.totalRepayable - loan.paidSoFar), 0);
  const [paytmSheetOpen, setPaytmSheetOpen] = useState(false);
  const [vendorSheet, setVendorSheet] = useState(false);
  const [cashMode, setCashMode] = useState<"exact" | "add" | "expense">("exact");
  const [cashDraft, setCashDraft] = useState(demo.cashOnHand);
  const [cashError, setCashError] = useState<string | null>(null);
  const [reminded, setReminded] = useState<string | null>(null);
  const [remindBill, setRemindBill] = useState<UdharBill | null>(null);
  const announcement = demo.soundbox?.last_announcement ?? "";

  if (demo.loading && demo.inventory.length === 0) {
    return <ActivityIndicator style={styles.loader} color={CYAN} />;
  }

  function openCashEditor() {
    setCashMode("exact");
    setCashDraft(String(Number(demo.cashOnHand)));
    setCashError(null);
    setEditingCash(true);
  }

  function chooseCashMode(next: "exact" | "add" | "expense") {
    setCashMode(next);
    setCashError(null);
    setCashDraft(next === "exact" ? String(Number(demo.cashOnHand)) : "");
  }

  function nudgeCash(step: number) {
    const current = Number(cashDraft.replace(/,/g, "").trim());
    const base = Number.isFinite(current) ? current : 0;
    const next = Math.max(0, base + step);
    setCashDraft(String(next));
    setCashError(null);
  }

  function saveCash() {
    const parsed = Number(cashDraft.replace(/,/g, "").trim());
    const current = Number(demo.cashOnHand);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 9999999.99) {
      setCashError(cashMode === "exact" ? "Enter the cash you counted in the drawer." : "Enter an amount.");
      return;
    }
    let next = parsed;
    if (cashMode === "add") {
      next = current + parsed;
    } else if (cashMode === "expense") {
      if (parsed > current) {
        setCashError("That is more than the cash in the drawer.");
        return;
      }
      next = current - parsed;
    }
    if (next > 9999999.99) {
      setCashError("That amount is too large for the drawer.");
      return;
    }
    demo.setCashOnHand(next.toFixed(2));
    setCashError(null);
    setEditingCash(false);
  }

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { marginTop: -insets.top, paddingTop: insets.top + 12 }]}>
          <View style={styles.headerRow}>
            <View style={styles.brand}>
              <Text style={styles.brandPay}>
                Pay<Text style={styles.brandTm}>tm</Text>
              </Text>
              <Text style={styles.brandSub}>BUSINESS</Text>
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.store} numberOfLines={1}>
                {SHOP_NAME}
              </Text>
              <Text style={styles.date}>
                {today} · <Text style={styles.liveWord}>Live</Text>
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Test a Paytm QR payment"
              onPress={demo.recordTestPaytm}
              style={styles.qrPill}
            >
              <View style={styles.qrDotWrap}>
                <View style={styles.qrDot} />
              </View>
              <Text style={styles.qrText}>Test QR +₹</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.bankBar}>
          <View style={styles.bankCopy}>
            <Text style={styles.bankLabel}>Account balance in bank</Text>
            <Text style={styles.bankAmount}>{demo.bankBalanceVisible ? rupee(demo.bankBalance) : "₹ •••••"}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={demo.bankBalanceVisible ? "Hide bank balance" : "Show bank balance"}
            onPress={demo.toggleBankBalance}
            style={styles.eyeBtn}
          >
            <Ionicons name={demo.bankBalanceVisible ? "eye-outline" : "eye-off-outline"} size={22} color={NAVY} />
          </Pressable>
        </View>

        <View style={styles.grid}>
          <Pressable style={styles.card} onPress={openCashEditor}>
            <View style={styles.cardTop}>
              <View style={[styles.iconBadge, styles.iconCash]}>
                <Ionicons name="wallet-outline" size={18} color="#10B981" />
              </View>
              <View style={styles.updatePill}>
                <Ionicons name="pencil" size={11} color={NAVY} />
                <Text style={styles.updateText}>Update</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardLabel}>Cash in Shop</Text>
              <Text style={styles.cardValue}>{rupee(demo.cashOnHand)}</Text>
              <Text style={styles.cardHint}>Galla drawer count</Text>
            </View>
          </Pressable>

          <Pressable style={styles.card} onPress={() => setPaytmSheetOpen(true)}>
            <View style={styles.cardTop}>
              <View style={[styles.iconBadge, styles.iconPaytm]}>
                <Ionicons name="qr-code-outline" size={18} color={CYAN} />
              </View>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{paytmReceipts.length} QR</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardLabel}>Paytm Today</Text>
              <Text style={styles.cardValue}>{rupee(paytmToday)}</Text>
              <Text style={styles.cardHintCyan}>Soundbox UPI active</Text>
            </View>
          </Pressable>

          <Pressable style={styles.card} onPress={() => setVendorSheet(true)}>
            <View style={styles.cardTop}>
              <View style={[styles.iconBadge, styles.iconVendor]}>
                <MaterialCommunityIcons name="truck-outline" size={18} color="#F59E0B" />
              </View>
              <View style={styles.podPill}>
                <Text style={styles.podText}>POD only</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardLabel}>Due to Vendors</Text>
              <Text style={styles.cardValue}>{rupee(vendorDue)}</Text>
              <Text style={styles.cardHintAmber}>Vendor bills →</Text>
            </View>
          </Pressable>

          <Pressable style={styles.card} onPress={() => navigation.navigate("Udhar")}>
            <View style={styles.cardTop}>
              <View style={[styles.iconBadge, styles.iconUdhar]}>
                <Ionicons name="book-outline" size={18} color="#EF4444" />
              </View>
              <View style={styles.usersPill}>
                <Text style={styles.usersText}>{demo.udharBills.length} Users</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardLabel}>Udhar of User</Text>
              <Text style={[styles.cardValue, styles.cardValueRed]}>{rupee(udhar)}</Text>
              <Text style={styles.cardHint}>Send WhatsApp alert →</Text>
            </View>
          </Pressable>
        </View>

        {paytmPending > 0 ? (
          <Pressable
            style={styles.paytmDue}
            onPress={() => {
              setPaytmPin("");
              setPinError(null);
              setPayingPaytm(true);
            }}
          >
            <View style={styles.paytmDueCopy}>
              <Text style={styles.paytmDueLabel}>Pending payment to Paytm</Text>
              <Text style={styles.paytmDueHint}>Tap to pay this restock credit</Text>
            </View>
            <Text style={styles.paytmDueAmount}>{rupee(paytmPending.toFixed(2))}</Text>
          </Pressable>
        ) : null}

        <View style={styles.body}>
          <ErrorNote message={demo.error} />

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Restock today</Text>
              <View style={styles.sectionActions}>
                <Pressable onPress={() => navigation.navigate("Stock")} hitSlop={6}>
                  <Text style={styles.sectionLink}>All stock</Text>
                </Pressable>
                <Pressable style={styles.addPill} onPress={() => navigation.navigate("AddStock")}>
                  <Text style={styles.addPillText}>+ Add / Restock</Text>
                </Pressable>
              </View>
            </View>
            {dueToday.length === 0 ? (
              <Text style={styles.quiet}>Nothing runs out today. The shelf can wait.</Text>
            ) : (
              dueToday.map((item) => {
                const shelf = shelfFor(item.sku_name);
                const photo = shelfImage(shelf);
                const hours = Math.round(Number(item.runway_hours));
                return (
                  <View key={item.inventory_id} style={styles.stock}>
                    <Pressable
                      style={styles.stockMain}
                      onPress={() => navigation.navigate("ProductCategories", { sku: item.sku_name, correct: true })}
                    >
                      <View style={styles.stockPhoto}>
                        {photo ? (
                          <Image source={photo} style={styles.photoImage} resizeMode="cover" />
                        ) : (
                          <Text style={styles.emoji}>{shelf?.emoji ?? "📦"}</Text>
                        )}
                      </View>
                      <View style={styles.stockCopy}>
                        <Text style={styles.stockName}>{item.sku_name}</Text>
                        <Text style={styles.stockMeta}>
                          {quantityLabel(item.estimated_units_remaining, shelf?.unit ?? "units")} left
                          {Number.isNaN(hours) ? "" : ` • ${hours}h`}
                        </Text>
                        <View style={styles.needPill}>
                          <Text style={styles.needPillText}>Needs restock today</Text>
                        </View>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Restock ${item.sku_name}`}
                      onPress={() => navigation.navigate("Product", { sku: item.sku_name })}
                      style={styles.restockBtn}
                    >
                      <Text style={styles.restockBtnText}>+ Restock</Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Pending Udhar Reminders</Text>
              <Pressable onPress={() => navigation.navigate("Udhar")} hitSlop={6}>
                <Text style={styles.sectionLink}>All udhar</Text>
              </Pressable>
            </View>
            {reminders.length === 0 ? (
              <Text style={styles.quiet}>No customer still owes the shop.</Text>
            ) : null}
            {reminders.map((bill) => (
              <View key={bill.id} style={styles.remind}>
                <View style={styles.stockCopy}>
                  <Text style={styles.stockName}>{bill.name}</Text>
                  <Text style={styles.stockMeta}>+91 {phoneLabel(bill.phone)}</Text>
                  <Text style={styles.remindDue}>{rupee(bill.amount)} · {bill.item}</Text>
                  {reminded === bill.id ? <Text style={styles.reminded}>Message and QR photo are ready in WhatsApp.</Text> : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remind ${bill.name} on WhatsApp`}
                  onPress={() => setRemindBill(bill)}
                  style={styles.bell}
                >
                  <Ionicons name="notifications" size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
          </View>

          <Pressable style={styles.vendors} onPress={() => navigation.navigate("Vendors")}>
            <View style={styles.vendorBadge}>
              <Ionicons name="storefront" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.vendorCopy}>
              <Text style={styles.vendorsText}>Vendors</Text>
              <Text style={styles.vendorHint}>{WHOLESALERS.length} wholesalers with shop photos</Text>
            </View>
            <View style={styles.vendorFaces}>
              {WHOLESALERS.slice(0, 3).map((vendor, index) => (
                <Image
                  key={vendor.id}
                  source={vendor.image}
                  style={[styles.vendorFace, index === 0 && styles.vendorFaceFirst]}
                  fadeDuration={0}
                />
              ))}
            </View>
            <Ionicons name="chevron-forward" size={18} color={NAVY} />
          </Pressable>

          <View style={styles.box}>
            <View style={[styles.live, demo.soundbox?.online === false && styles.liveOff]} />
            <View style={styles.stockCopy}>
              <Text style={styles.boxName}>Soundbox {demo.soundbox?.online === false ? "offline" : "at the counter"}</Text>
              <Text style={styles.announcement}>{announcement || "Nothing new from the speaker."}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={editingCash} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setEditingCash(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={[
            styles.sheetBackdrop,
            {
              paddingTop: insets.top + 16,
              paddingBottom: Math.max(insets.bottom, 16),
              paddingLeft: Math.max(insets.left, 14),
              paddingRight: Math.max(insets.right, 14),
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditingCash(false)} />
          <View style={[styles.popup, { maxHeight: Math.min(580, windowHeight - insets.top - insets.bottom - 32) }]}>
            <ScrollView keyboardShouldPersistTaps="handled" bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.popupBody}>
              <View style={styles.popupHead}>
                <View style={styles.popupMark}>
                  <Ionicons name="wallet" size={18} color="#10B981" />
                </View>
                <View style={styles.popupTitles}>
                  <Text style={styles.popupTitle} numberOfLines={1}>Update shop cash</Text>
                  <Text style={styles.popupBalance} numberOfLines={1}>Galla · {rupee(demo.cashOnHand)} now</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setEditingCash(false)} style={styles.popupClose}>
                  <Ionicons name="close" size={18} color={SLATE} />
                </Pressable>
              </View>

              <View style={styles.modes}>
                {(
                  [
                    ["exact", "Set Exact"],
                    ["add", "+ Add"],
                    ["expense", "− Expense"],
                  ] as const
                ).map(([key, label]) => {
                  const on = cashMode === key;
                  return (
                    <Pressable key={key} onPress={() => chooseCashMode(key)} style={[styles.mode, on && styles.modeOn]}>
                      <Text style={[styles.modeText, on && styles.modeTextOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>
                {cashMode === "exact"
                  ? "Enter Physical Cash in Drawer (₹)"
                  : cashMode === "add"
                    ? "Cash to add (₹)"
                    : "Expense to take out (₹)"}
              </Text>
              <View style={styles.amountBox}>
                <Text style={styles.rupeeMark}>₹</Text>
                <TextInput
                  value={cashDraft}
                  onChangeText={(value) => {
                    setCashDraft(value.replace(/[^\d.]/g, ""));
                    setCashError(null);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor="#CBD5E1"
                  style={styles.amountInput}
                />
                <View style={styles.stepper}>
                  <Pressable accessibilityLabel="Increase amount" onPress={() => nudgeCash(100)} style={styles.step}>
                    <Ionicons name="chevron-up" size={14} color={SLATE} />
                  </Pressable>
                  <View style={styles.stepRule} />
                  <Pressable accessibilityLabel="Decrease amount" onPress={() => nudgeCash(-100)} style={styles.step}>
                    <Ionicons name="chevron-down" size={14} color={SLATE} />
                  </Pressable>
                </View>
              </View>
              {cashError ? <Text style={styles.cashError}>{cashError}</Text> : null}

              <View style={styles.quickGrid}>
                {[
                  [500, 1000],
                  [2000, 5000],
                ].map((row) => (
                  <View key={row[0]} style={styles.quickRow}>
                    {row.map((amount) => (
                      <Pressable key={amount} onPress={() => nudgeCash(amount)} style={styles.quick}>
                        <Text style={styles.quickText} numberOfLines={1}>
                          +₹{amount.toLocaleString("en-IN")}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>

              <Pressable onPress={saveCash} style={styles.saveCash}>
                <Text style={styles.saveCashText}>Save Cash Balance</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={payingPaytm} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPayingPaytm(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.sheetBackdrop}>
          <Pressable
            style={[styles.sheetBackdrop, { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 16) }]}
            onPress={() => setPayingPaytm(false)}
          >
            <Pressable style={styles.popup} onPress={() => undefined}>
              <View style={styles.popupBody}>
                <View style={styles.popupHead}>
                  <View style={styles.popupTitles}>
                    <Text style={styles.popupTitle} numberOfLines={1}>Pay Paytm</Text>
                    <Text style={styles.popupBalance} numberOfLines={2}>Restock credit due from the shop</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setPayingPaytm(false)} style={styles.popupClose}>
                    <Ionicons name="close" size={18} color={SLATE} />
                  </Pressable>
                </View>
                <Text style={styles.pinAmount}>{rupee(paytmPending.toFixed(2))}</Text>
                <Text style={styles.fieldLabel}>Enter demo PIN</Text>
                <TextInput
                  value={paytmPin}
                  onChangeText={(value) => {
                    setPaytmPin(value.replace(/\D/g, "").slice(0, 4));
                    setPinError(null);
                  }}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={4}
                  placeholder="••••"
                  placeholderTextColor="#CBD5E1"
                  style={styles.pinInput}
                />
                <Text style={styles.pinHint}>Dummy PIN is 1234</Text>
                {pinError ? <Text style={styles.cashError}>{pinError}</Text> : null}
                <Pressable
                  onPress={() => {
                    if (paytmPin !== "1234") {
                      setPinError("Wrong PIN. Use 1234 for this demo.");
                      return;
                    }
                    demo.payRestockCredit();
                    setPayingPaytm(false);
                    setPaytmPin("");
                  }}
                  style={styles.saveCash}
                >
                  <Text style={styles.saveCashText}>Pay {rupee(paytmPending.toFixed(2))}</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <RemindLanguageSheet
        bill={remindBill}
        onClose={() => setRemindBill(null)}
        onSent={(sent) => {
          setReminded(sent.id);
          setRemindBill(null);
        }}
      />
      <PaytmTodaySheet visible={paytmSheetOpen} onClose={() => setPaytmSheetOpen(false)} />
      <VendorDuesSheet visible={vendorSheet} onClose={() => setVendorSheet(false)} />
    </View>
  );
}

const cardShadow = {
  shadowColor: "#0F172A",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.06,
  shadowRadius: 8,
  elevation: 2,
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SCREEN,
  },
  loader: {
    marginTop: 40,
  },
  page: {
    paddingBottom: 28,
    backgroundColor: SCREEN,
  },
  header: {
    backgroundColor: NAVY,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brand: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  brandPay: {
    color: NAVY,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  brandTm: {
    color: CYAN,
  },
  brandSub: {
    color: "#64748B",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginTop: 1,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  store: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  date: {
    color: "#BAE6FD",
    fontSize: 13,
    fontWeight: "600",
  },
  liveWord: {
    color: CYAN,
    fontWeight: "800",
  },
  qrPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 186, 242, 0.16)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(0, 186, 242, 0.55)",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  qrDotWrap: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(0, 47, 110, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  qrDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: CYAN,
  },
  qrText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  paytmDue: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#00BAF2",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  paytmDueCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  paytmDueLabel: {
    color: NAVY,
    fontSize: 14,
    fontWeight: "800",
  },
  paytmDueHint: {
    color: SLATE,
    fontSize: 12,
    fontWeight: "600",
  },
  paytmDueAmount: {
    color: NAVY,
    fontSize: 18,
    fontWeight: "800",
  },
  pinAmount: {
    color: NAVY,
    fontSize: 34,
    fontWeight: "800",
    textAlign: "center",
  },
  pinInput: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    minHeight: 56,
    textAlign: "center",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 10,
    color: INK,
  },
  pinHint: {
    color: SLATE,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  bankBar: {
    marginHorizontal: 14,
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#002E6E",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...cardShadow,
  },
  bankCopy: { flex: 1, minWidth: 0, gap: 2 },
  bankLabel: { color: "#64748B", fontSize: 13, fontWeight: "700" },
  bankAmount: { color: "#002E6E", fontSize: 28, fontWeight: "800", letterSpacing: -0.4 },
  eyeBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#E0F7FE",
    borderWidth: 1,
    borderColor: "#00BAF2",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "48.2%",
    minHeight: 156,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#64748B",
    padding: 14,
    justifyContent: "space-between",
    ...cardShadow,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 6,
  },
  cardBody: {
    gap: 2,
    marginTop: 16,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCash: { backgroundColor: "#ECFDF5" },
  iconPaytm: { backgroundColor: "#E0F7FE" },
  iconVendor: { backgroundColor: "#FFFBEB" },
  iconUdhar: { backgroundColor: "#FEF2F2" },
  updatePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#E0F7FE",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  updateText: {
    color: NAVY,
    fontSize: 11,
    fontWeight: "800",
  },
  countPill: {
    backgroundColor: "#F1F5F9",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countPillText: {
    color: NAVY,
    fontSize: 11,
    fontWeight: "800",
  },
  podPill: {
    backgroundColor: "#FEF3C7",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  podText: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "800",
  },
  usersPill: {
    backgroundColor: "#FEE2E2",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  usersText: {
    color: "#E11D48",
    fontSize: 11,
    fontWeight: "800",
  },
  cardLabel: {
    color: SLATE,
    fontSize: 13,
    fontWeight: "600",
  },
  cardValue: {
    color: INK,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
    marginTop: 2,
  },
  cardValueRed: {
    color: "#DC2626",
  },
  cardHint: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  cardHintCyan: {
    color: CYAN,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  cardHintAmber: {
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  body: {
    padding: 16,
    gap: 18,
  },
  section: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: LINE,
    padding: 12,
    gap: 10,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: {
    color: NAVY,
    fontSize: 17,
    fontWeight: "700",
    flexShrink: 1,
  },
  sectionActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionLink: {
    color: CYAN,
    fontSize: 13,
    fontWeight: "700",
  },
  addPill: {
    backgroundColor: NAVY,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  quiet: {
    color: SLATE,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  stock: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stockMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stockPhoto: {
    width: 48,
    height: 48,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: SCREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  emoji: {
    fontSize: 22,
  },
  stockCopy: {
    flex: 1,
    gap: 3,
  },
  stockName: {
    color: INK,
    fontSize: 15,
    fontWeight: "700",
  },
  stockMeta: {
    color: SLATE,
    fontSize: 12,
    fontWeight: "600",
  },
  needPill: {
    alignSelf: "flex-start",
    backgroundColor: "#FEF2F2",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  needPillText: {
    color: "#DC2626",
    fontSize: 11,
    fontWeight: "700",
  },
  restockBtn: {
    backgroundColor: "#E0F7FE",
    borderColor: CYAN,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  restockBtnText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: "700",
  },
  remind: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  remindDue: {
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "700",
  },
  reminded: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "700",
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#075E54",
    alignItems: "center",
    justifyContent: "center",
  },
  vendors: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#BFDBFE",
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  vendorBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
  },
  vendorCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  vendorsText: {
    color: NAVY,
    fontSize: 16,
    fontWeight: "800",
  },
  vendorHint: {
    color: SLATE,
    fontSize: 12,
    fontWeight: "600",
  },
  vendorFaces: {
    flexDirection: "row",
    alignItems: "center",
  },
  vendorFace: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    marginLeft: -8,
    backgroundColor: "#E2E8F0",
  },
  vendorFaceFirst: {
    marginLeft: 0,
  },
  box: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  live: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.green,
    marginTop: 4,
  },
  liveOff: {
    backgroundColor: colors.red,
  },
  boxName: {
    color: INK,
    fontSize: 13,
    fontWeight: "700",
  },
  announcement: {
    color: INK,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.45)",
    justifyContent: "center",
  },
  popup: {
    width: "100%",
    maxWidth: 460,
    flexShrink: 1,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
  },
  popupBody: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    gap: 14,
  },
  popupHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  popupMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  popupTitles: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  popupTitle: {
    color: INK,
    fontSize: 18,
    fontWeight: "800",
  },
  popupBalance: {
    color: SLATE,
    fontSize: 13,
    fontWeight: "600",
  },
  popupClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  modes: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  mode: {
    flex: 1,
    minWidth: 0,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 4,
    minHeight: 40,
  },
  modeOn: {
    backgroundColor: NAVY,
  },
  modeText: {
    color: SLATE,
    fontSize: 13,
    fontWeight: "700",
  },
  modeTextOn: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  fieldLabel: {
    color: INK,
    fontSize: 14,
    fontWeight: "700",
  },
  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 8,
    minHeight: 64,
    gap: 8,
  },
  rupeeMark: {
    color: SLATE,
    fontSize: 22,
    fontWeight: "700",
  },
  amountInput: {
    flex: 1,
    color: INK,
    fontSize: 28,
    fontWeight: "800",
    paddingVertical: 8,
  },
  stepper: {
    width: 36,
    borderRadius: 10,
    backgroundColor: "#EEF2F6",
    overflow: "hidden",
  },
  step: {
    alignItems: "center",
    justifyContent: "center",
    height: 26,
  },
  stepRule: {
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  cashError: {
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "700",
  },
  quickGrid: {
    gap: 8,
  },
  quickRow: {
    flexDirection: "row",
    gap: 8,
  },
  quick: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    minHeight: 44,
  },
  quickText: {
    color: INK,
    fontSize: 13,
    fontWeight: "700",
  },
  saveCash: {
    backgroundColor: NAVY,
    borderRadius: 14,
    alignItems: "center",
    paddingVertical: 15,
  },
  saveCashText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});

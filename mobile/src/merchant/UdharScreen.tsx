import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { useDemo } from "../DemoContext";
import type { MerchantStackParamList } from "../navigation";
import { cardShadow, colors, rupee } from "../theme";
import { phoneLabel, remindUdhar, udharTotal, type UdharBill } from "../udhar";
import { BackButton, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "Udhar">;

function dueLabel(days: number): string {
  if (days <= 0) {
    return "Today";
  }
  return `${days}d due`;
}

function clockNow(): string {
  return new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function UdharCard({
  bill,
  remindedAt,
  onRemind,
  onPaid,
}: {
  bill: UdharBill;
  remindedAt: string | null;
  onRemind: () => void;
  onPaid: () => void;
}) {
  return (
    <View style={[styles.card, cardShadow]}>
      <View style={styles.top}>
        <Text style={styles.name} numberOfLines={1}>
          {bill.name}
        </Text>
        <View style={styles.age}>
          <Text style={styles.ageText}>{dueLabel(bill.days)}</Text>
        </View>
        <Text style={styles.amount}>{rupee(bill.amount)}</Text>
      </View>
      <Text style={styles.phone}>+91 {phoneLabel(bill.phone)}</Text>
      <View style={styles.items}>
        <Text style={styles.itemsText}>Items: {bill.item}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={remindedAt ? `${bill.name} was reminded at ${remindedAt}` : `Send WhatsApp reminder to ${bill.name}`}
          onPress={onRemind}
          style={[styles.remind, remindedAt ? styles.reminded : null]}
        >
          <Ionicons name="notifications" size={16} color={remindedAt ? "#16A34A" : "#FFFFFF"} />
          <Text style={[styles.remindText, remindedAt ? styles.remindedText : null]} numberOfLines={1}>
            {remindedAt ? `Reminded (${remindedAt})` : "Send WhatsApp Reminder"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mark ${bill.name} paid`}
          onPress={onPaid}
          style={styles.paid}
        >
          <Text style={styles.paidText}>Mark Paid</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function UdharScreen({ navigation }: Props) {
  const demo = useDemo();
  const bills = demo.udharBills;
  const people = bills.length === 1 ? "customer" : "customers";
  const [remindedAt, setRemindedAt] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function closeForm() {
    setName("");
    setPhone("");
    setItem("");
    setAmount("");
    setFormError(null);
    setAdding(false);
  }

  function saveBill() {
    const rupees = Number(amount);
    if (!name.trim()) {
      setFormError("Enter the customer's name.");
      return;
    }
    if (!Number.isFinite(rupees) || rupees <= 0) {
      setFormError("Enter how much they still owe.");
      return;
    }
    demo.addUdhar({ name, phone, item, amount: String(rupees) });
    closeForm();
  }

  return (
    <View style={styles.screen}>
    <ScreenScroll>
      <BackButton onPress={() => navigation.goBack()} />
      <View style={styles.summary}>
        <View style={styles.summaryCopy}>
          <Text style={styles.kicker}>Total Pending Udhar</Text>
          <Text style={styles.total}>{rupee(udharTotal(bills))}</Text>
          <Text style={styles.across}>
            {bills.length === 0 ? "No customer still owes the shop" : `Across ${bills.length} regular ${people}`}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Add udhar" onPress={() => setAdding(true)} style={styles.add}>
          <Text style={styles.addText}>+ Add Udhar</Text>
        </Pressable>
      </View>

      {failed ? <Text style={styles.failed}>{failed}</Text> : null}

      {bills.length === 0 ? (
        <Text style={styles.empty}>Tap + Add Udhar when a customer takes goods on credit.</Text>
      ) : (
        bills.map((bill) => (
          <UdharCard
            key={bill.id}
            bill={bill}
            remindedAt={remindedAt[bill.id] ?? null}
            onRemind={() => {
              const opened = remindUdhar(bill);
              if (!opened) {
                setFailed("This number cannot open WhatsApp.");
                return;
              }
              setFailed(null);
              setRemindedAt((current) => ({ ...current, [bill.id]: clockNow() }));
            }}
            onPaid={() => demo.settleUdhar(bill.id)}
          />
        ))
      )}
    </ScreenScroll>

      <Modal visible={adding} transparent animationType="fade" onRequestClose={closeForm}>
        <Pressable style={styles.backdrop} onPress={closeForm}>
          <Pressable style={styles.form} onPress={() => undefined}>
            <Text style={styles.formTitle}>Add Udhar</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Customer name" placeholderTextColor="#94A3B8" style={styles.input} />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TextInput value={item} onChangeText={setItem} placeholder="What they took" placeholderTextColor="#94A3B8" style={styles.input} />
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="Amount"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
              style={styles.input}
            />
            {formError ? <Text style={styles.failed}>{formError}</Text> : null}
            <Pressable accessibilityRole="button" onPress={saveBill} style={styles.save}>
              <Text style={styles.saveText}>Save udhar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  summary: {
    backgroundColor: "#002E6E",
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  summaryCopy: {
    flex: 1,
    gap: 2,
  },
  kicker: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  total: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  across: {
    color: "#7DD3FC",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2,
  },
  add: {
    backgroundColor: "#00BAF2",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  addText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 8,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  name: {
    flexShrink: 1,
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  age: {
    backgroundColor: "#FEE2E2",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ageText: {
    color: "#E11D48",
    fontSize: 11,
    fontWeight: "800",
  },
  amount: {
    marginLeft: "auto",
    color: "#EF4444",
    fontSize: 18,
    fontWeight: "800",
  },
  phone: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
  items: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemsText: {
    color: "#475569",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  remind: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: "#22C55E",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 10,
  },
  reminded: {
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#86EFAC",
  },
  remindText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    flexShrink: 1,
  },
  remindedText: {
    color: "#16A34A",
  },
  paid: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  paidText: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "800",
  },
  failed: {
    color: "#E11D48",
    fontSize: 13,
    fontWeight: "700",
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    padding: 22,
  },
  form: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    gap: 10,
  },
  formTitle: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "800",
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "600",
  },
  save: {
    backgroundColor: "#002E6E",
    borderRadius: 12,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
});

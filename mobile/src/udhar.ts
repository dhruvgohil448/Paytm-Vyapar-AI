import { Linking } from "react-native";

import { rupee, SHOP_NAME } from "./theme";

/** Paytm UPI QR photo sent with an udhar reminder. */
export const PAYTM_QR = require("../assets/paytm-upi-qr.jpg");

export type ReminderLanguage = "en" | "hi";

export type UdharBill = {
  id: string;
  name: string;
  phone: string;
  item: string;
  amount: string;
  /** How many days this credit has been open. */
  days: number;
};

/** Neighbours who still owe the shop. Shown until a real credit book is connected. */
export const UDHAR: UdharBill[] = [
  { id: "raju", name: "Raju Patil", phone: "9820133421", item: "Sugar, 2 kg", amount: "100.00", days: 3 },
  { id: "meena", name: "Meena Joshi", phone: "9876511220", item: "Tea, 1 pack", amount: "40.00", days: 5 },
  { id: "imran", name: "Imran Shaikh", phone: "9765422018", item: "Rice, 5 kg", amount: "275.00", days: 1 },
  { id: "sunita", name: "Sunita Kamble", phone: "9819144567", item: "Mustard oil, 1 L", amount: "160.00", days: 7 },
  { id: "prakash", name: "Prakash Yadav", phone: "9920011834", item: "Maggi, 10 packs", amount: "150.00", days: 2 },
  { id: "fatima", name: "Fatima Qureshi", phone: "9833177654", item: "Toor dal, 2 kg", amount: "180.00", days: 4 },
];

export function udharTotal(bills: readonly UdharBill[] = UDHAR): string {
  const sum = bills.reduce((total, bill) => total + Number(bill.amount), 0);
  return sum.toFixed(2);
}

export function phoneLabel(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

function whatsappPhone(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  if (digits.length < 8 || digits.length > 15) {
    return null;
  }
  return digits;
}

export function canRemind(bill: UdharBill): boolean {
  return whatsappPhone(bill.phone) !== null;
}

export function reminderText(bill: UdharBill, language: ReminderLanguage): string {
  const amount = rupee(bill.amount);
  const item = bill.item.trim();
  if (language === "hi") {
    const lines = [
      `नमस्ते ${bill.name} जी, यह ${SHOP_NAME} से है।`,
      "",
      `आपके खाते में ${amount} का उधार बाकी है।`,
    ];
    if (item) {
      lines.push(`सामान: ${item}`);
    }
    lines.push("", "जब हो सके, कृपया यह उधार जमा कर दें।");
    return lines.join("\n");
  }
  const lines = [
    `Namaste ${bill.name}, this is ${SHOP_NAME}.`,
    "",
    `${amount} is still pending on your udhar.`,
  ];
  if (item) {
    lines.push(`Items: ${item}`);
  }
  lines.push("", "Please clear it when you can.");
  return lines.join("\n");
}

function openWhatsApp(digits: string, text: string): void {
  const encoded = encodeURIComponent(text);
  const urls = [
    `whatsapp://send?phone=${digits}&text=${encoded}`,
    `whatsapp-business://send?phone=${digits}&text=${encoded}`,
    `https://wa.me/${digits}?text=${encoded}`,
  ];
  const [first, second, third] = urls;
  Linking.openURL(first).catch(() => {
    Linking.openURL(second).catch(() => {
      Linking.openURL(third).catch(() => undefined);
    });
  });
}

/**
 * Opens WhatsApp with the reminder in the chosen language and the Paytm QR.
 * Returns false when the number cannot be used.
 * Call this directly from a press handler so iOS still allows WhatsApp to open.
 */
export function remindUdhar(bill: UdharBill, language: ReminderLanguage): boolean {
  const digits = whatsappPhone(bill.phone);
  if (!digits) {
    return false;
  }
  openWhatsApp(digits, reminderText(bill, language));
  return true;
}

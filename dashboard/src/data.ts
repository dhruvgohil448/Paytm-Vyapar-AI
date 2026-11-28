export type StockItem = {
  id: string;
  name: string;
  qty: number;
  threshold: number;
  unit: string;
};

export type VendorBill = {
  id: string;
  item: string;
  vendor: string;
  qty: number;
  unit: string;
  amount: number;
  paid: boolean;
};

export type UdharBill = {
  id: string;
  name: string;
  phone: string;
  items: string;
  amount: number;
  remindedAt: string | null;
  settled: boolean;
};

export type PaytmReceipt = {
  id: string;
  amount: number;
  at: string;
  label: string;
};

export type TabId = "home" | "udhar" | "stock" | "vendors";

export const STORE = "Gohil Kirana Store";

export const INITIAL_CASH = 12450;

export const INITIAL_STOCK: StockItem[] = [
  { id: "milk", name: "Amul Taaza Milk 1L", qty: 0, threshold: 8, unit: "pkt" },
  { id: "atta", name: "Aashirvaad Atta 5kg", qty: 2, threshold: 4, unit: "bag" },
  { id: "salt", name: "Tata Salt 1kg", qty: 1, threshold: 6, unit: "pkt" },
  { id: "oil", name: "Fortune Sunflower Oil 1L", qty: 0, threshold: 4, unit: "btl" },
  { id: "parle", name: "Parle-G Gold 800g", qty: 14, threshold: 6, unit: "pkt" },
  { id: "maggi", name: "Maggi Masala 70g", qty: 22, threshold: 10, unit: "pkt" },
];

export const INITIAL_BILLS: VendorBill[] = [
  { id: "bill-oil", item: "Fortune Sunflower Oil 1L", vendor: "Dadar Super Stockist", qty: 6, unit: "btl", amount: 960, paid: false },
  { id: "bill-salt", item: "Tata Salt 1kg", vendor: "Lalbaug Oil Depot", qty: 10, unit: "pkt", amount: 220, paid: false },
];

export const INITIAL_UDHAR: UdharBill[] = [
  { id: "rajesh", name: "Rajesh Sharma", phone: "9820133445", items: "2x Milk, 1x Bread", amount: 86, remindedAt: null, settled: false },
  { id: "sneha", name: "Sneha Patel", phone: "9876543210", items: "1x Atta 5kg", amount: 280, remindedAt: null, settled: false },
  { id: "vikram", name: "Vikram Desai", phone: "9765432109", items: "2x Oil, 1x Salt", amount: 340, remindedAt: null, settled: false },
  { id: "meena", name: "Meena Joshi", phone: "9811122233", items: "3x Maggi, 1x Milk", amount: 75, remindedAt: null, settled: false },
];

export const INITIAL_RECEIPTS: PaytmReceipt[] = [
  { id: "pay-1", amount: 160, at: "9:18 AM", label: "QR · counter" },
  { id: "pay-2", amount: 85, at: "11:05 AM", label: "UPI · atta" },
];

export const QR_AMOUNTS = [40, 80, 120, 160, 250, 500];

export function inr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function phoneLabel(phone: string): string {
  return `+91 ${phone.slice(0, 2)}XXX XX${phone.slice(-3)}`;
}

export function phoneFull(phone: string): string {
  return `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
}

export function clockLabel(date = new Date()): string {
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function needsRestock(item: StockItem): boolean {
  return item.qty <= item.threshold;
}

export function stockBadge(item: StockItem): { label: string; tone: "out" | "low" | "ok" } {
  if (item.qty <= 0) {
    return { label: "Out of Stock", tone: "out" };
  }
  if (item.qty <= item.threshold) {
    return { label: `Low: ${item.qty} left`, tone: "low" };
  }
  return { label: "In Stock", tone: "ok" };
}

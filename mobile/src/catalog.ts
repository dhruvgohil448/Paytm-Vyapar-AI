export type ShelfItem = {
  sku: string;
  price: string;
  unit: string;
  /** Emoji fallback shown while the real image is unavailable. */
  emoji: string;
  /** Local require() handle for the product photo. Undefined when no image exists yet. */
  image?: ReturnType<typeof require>;
  /** Photo the merchant picked when they added the item. */
  photoUri?: string;
};

export type ProductCategory = {
  id: string;
  name: string;
  detail?: string;
  /** Multiplier relative to the base SKU restock cost from the API. */
  priceFactor?: number;
  /** Optional custom unit restock cost set by the merchant. */
  customCost?: string;
};

/** Shelf prices for the seeded Ramesh Kirana SKUs. Restock cost stays on the API. */
export const SHELF: ShelfItem[] = [
  { sku: "Sugar",        price: "50.00",  unit: "kg",   emoji: "🍬", image: require("../assets/products/sugar.png") },
  { sku: "Mustard oil",  price: "160.00", unit: "L",    emoji: "🫙", image: require("../assets/products/mustard_oil.png") },
  { sku: "Tea",          price: "40.00",  unit: "pack", emoji: "🍵", image: require("../assets/products/tea.png") },
  { sku: "Milk powder",  price: "120.00", unit: "pack", emoji: "🥛", image: require("../assets/products/milk_powder.png") },
  { sku: "Turmeric",     price: "30.00",  unit: "pack", emoji: "🌿", image: require("../assets/products/turmeric.png") },
  { sku: "Toor dal",     price: "90.00",  unit: "kg",   emoji: "🫘", image: require("../assets/products/toor_dal.png") },
  { sku: "Rice",         price: "55.00",  unit: "kg",   emoji: "🍚", image: require("../assets/products/rice.png") },
  { sku: "Maggi",        price: "15.00",  unit: "pack", emoji: "🍜", image: require("../assets/products/maggi.png") },
  { sku: "Sunflower oil",price: "150.00", unit: "L",    emoji: "🌻", image: require("../assets/products/sunflower_oil.png") },
  { sku: "Wheat flour",  price: "42.00",  unit: "kg",   emoji: "🌾", image: require("../assets/products/wheat_flour.png") },
  { sku: "Salt",         price: "22.00",  unit: "kg",   emoji: "🧂", image: require("../assets/products/salt.png") },
  { sku: "Soap",         price: "25.00",  unit: "bar",  emoji: "🧼", image: require("../assets/products/soap.png") },
  { sku: "Biscuits",     price: "20.00",  unit: "pack", emoji: "🍪", image: require("../assets/products/biscuits.png") },
  { sku: "Chana dal",    price: "80.00",  unit: "kg",   emoji: "🫘", image: require("../assets/products/chana_dal.png") },
  { sku: "Poha",         price: "48.00",  unit: "kg",   emoji: "🥣" },
];

export const DEFAULT_CATEGORIES: Record<string, ProductCategory[]> = {
  Sugar: [
    { id: "sugar-white", name: "Refined White Sugar", detail: "1 kg everyday pack", priceFactor: 1 },
    { id: "sugar-sulphur-free", name: "Sulphur-Free Crystal Sugar", detail: "1 kg pouch", priceFactor: 1.08 },
    { id: "sugar-brown", name: "Brown Cane Sugar", detail: "500g pack", priceFactor: 1.18 },
    { id: "sugar-fine", name: "Fine Breakfast Sugar", detail: "1 kg fine grain", priceFactor: 1.05 },
  ],
  "Mustard oil": [
    { id: "mustard-kachi-ghani", name: "Kachi Ghani Mustard Oil", detail: "1 L bottle", priceFactor: 1 },
    { id: "mustard-yellow", name: "Cold-Pressed Yellow Mustard", detail: "1 L jar", priceFactor: 1.12 },
    { id: "mustard-pouch", name: "Everyday Mustard Pouch", detail: "1 L refill pouch", priceFactor: 0.94 },
    { id: "mustard-black", name: "Pure Black Mustard Oil", detail: "500 ml bottle", priceFactor: 1.06 },
  ],
  Tea: [
    { id: "tea-assam-ctc", name: "Assam CTC Tea", detail: "250g strong chai pack", priceFactor: 1 },
    { id: "tea-masala", name: "Masala Chai Blend", detail: "250g spiced pack", priceFactor: 1.1 },
    { id: "tea-darjeeling", name: "Darjeeling Leaf Tea", detail: "200g whole leaf", priceFactor: 1.35 },
    { id: "tea-green", name: "Green Tea Bags", detail: "25 tea bags box", priceFactor: 1.25 },
  ],
  "Milk powder": [
    { id: "milk-whitener", name: "Everyday Dairy Whitener", detail: "400g pouch", priceFactor: 1 },
    { id: "milk-full-cream", name: "Full Cream Milk Powder", detail: "500g tin", priceFactor: 1.18 },
    { id: "milk-skimmed", name: "Skimmed Milk Powder", detail: "400g pack", priceFactor: 0.92 },
  ],
  Turmeric: [
    { id: "turmeric-salem", name: "Salem Haldi Powder", detail: "200g standard pack", priceFactor: 1 },
    { id: "turmeric-erode", name: "Erode Organic Turmeric", detail: "200g pouch", priceFactor: 1.2 },
    { id: "turmeric-lakadong", name: "Lakadong High-Curcumin Haldi", detail: "100g specialty pack", priceFactor: 1.35 },
  ],
  "Toor dal": [
    { id: "toor-unpolished", name: "Unpolished Arhar Toor Dal", detail: "1 kg pack", priceFactor: 1 },
    { id: "toor-deshi", name: "Deshi Yellow Toor Dal", detail: "1 kg loose grain", priceFactor: 0.94 },
    { id: "toor-oily", name: "Oily Gujarati Toor Dal", detail: "1 kg pack", priceFactor: 1.08 },
  ],
  Rice: [
    { id: "rice-kolam", name: "Kolam Daily Rice", detail: "1 kg pack", priceFactor: 1 },
    { id: "rice-basmati", name: "Aged Basmati Rice", detail: "1 kg long grain", priceFactor: 1.45 },
    { id: "rice-sona-masoori", name: "Sona Masoori Rice", detail: "1 kg pack", priceFactor: 1.08 },
    { id: "rice-indrayani", name: "Indrayani Steam Rice", detail: "1 kg aromatic pack", priceFactor: 1.16 },
  ],
  Maggi: [
    { id: "maggi-masala", name: "2-Minute Masala Noodles", detail: "70g single pack", priceFactor: 1 },
    { id: "maggi-atta", name: "Atta Masala Noodles", detail: "72g wheat pack", priceFactor: 1.25 },
    { id: "maggi-oats", name: "Oats Masala Noodles", detail: "73g pack", priceFactor: 1.35 },
    { id: "maggi-multipack", name: "Masala Family Pack", detail: "4-pack bundle", priceFactor: 0.95 },
  ],
  "Sunflower oil": [
    { id: "sunflower-refined", name: "Refined Sunflower Oil", detail: "1 L pouch", priceFactor: 1 },
    { id: "sunflower-cold-pressed", name: "Cold-Pressed Sunflower Oil", detail: "1 L bottle", priceFactor: 1.18 },
    { id: "sunflower-blended", name: "Lite Heart Blended Oil", detail: "1 L jar", priceFactor: 1.14 },
  ],
  "Wheat flour": [
    { id: "atta-sharbati", name: "MP Sharbati Chakki Atta", detail: "1 kg pack", priceFactor: 1 },
    { id: "atta-multigrain", name: "Multigrain Chakki Atta", detail: "1 kg pack", priceFactor: 1.22 },
    { id: "atta-khapli", name: "Whole Wheat Khapli Atta", detail: "1 kg pack", priceFactor: 1.3 },
  ],
  Salt: [
    { id: "salt-iodised", name: "Iodised Vacuum Salt", detail: "1 kg pack", priceFactor: 1 },
    { id: "salt-rock", name: "Pink Himalayan Rock Salt", detail: "1 kg pouch", priceFactor: 1.6 },
    { id: "salt-lite", name: "Low-Sodium Lite Salt", detail: "1 kg pack", priceFactor: 1.45 },
  ],
  Soap: [
    { id: "soap-neem", name: "Neem & Tulsi Bath Soap", detail: "100g bar", priceFactor: 1 },
    { id: "soap-sandal", name: "Sandalwood Beauty Bar", detail: "100g bar", priceFactor: 1.12 },
    { id: "soap-glycerin", name: "Glycerin Moisturising Bar", detail: "100g bar", priceFactor: 1.24 },
  ],
  Biscuits: [
    { id: "biscuits-glucose", name: "Classic Glucose Biscuits", detail: "100g pack", priceFactor: 1 },
    { id: "biscuits-marie", name: "Marie Light Tea Biscuits", detail: "120g pack", priceFactor: 1.15 },
    { id: "biscuits-jeera", name: "Butter Jeera Cookies", detail: "150g pack", priceFactor: 1.35 },
    { id: "biscuits-bourbon", name: "Chocolate Cream Bourbon", detail: "120g pack", priceFactor: 1.3 },
  ],
  "Chana dal": [
    { id: "chana-deshi", name: "Deshi Split Chana Dal", detail: "1 kg pack", priceFactor: 1 },
    { id: "chana-besan", name: "Premium Besan Chana Dal", detail: "1 kg pack", priceFactor: 1.08 },
    { id: "chana-dalia", name: "Roasted Split Dalia", detail: "500g pack", priceFactor: 1.15 },
  ],
  Poha: [
    { id: "poha-thick", name: "Thick Kolhapuri Kanda Poha", detail: "1 kg pack", priceFactor: 1 },
    { id: "poha-thin", name: "Thin Paper Nylon Poha", detail: "500g pack", priceFactor: 1.05 },
    { id: "poha-red", name: "Red Rice Poha", detail: "500g pack", priceFactor: 1.32 },
  ],
};

export function initialCategoriesMap(): Record<string, ProductCategory[]> {
  const copy: Record<string, ProductCategory[]> = {};
  for (const [sku, list] of Object.entries(DEFAULT_CATEGORIES)) {
    copy[sku] = list.map((entry) => ({ ...entry }));
  }
  return copy;
}

export function categoryUnitCost(baseCost: string, category?: ProductCategory): string {
  if (!category) {
    return baseCost;
  }
  if (category.customCost) {
    return category.customCost;
  }
  const base = Number(baseCost);
  const factor = category.priceFactor ?? 1;
  if (!Number.isFinite(base) || factor === 1) {
    return baseCost;
  }
  return Math.max(1, base * factor).toFixed(2);
}

const addedShelf: ShelfItem[] = [];

export function rememberShelf(item: ShelfItem): void {
  const index = addedShelf.findIndex((entry) => entry.sku.toLowerCase() === item.sku.toLowerCase());
  if (index >= 0) {
    addedShelf[index] = item;
    return;
  }
  addedShelf.unshift(item);
}

export function shelfFor(sku: string): ShelfItem | undefined {
  return addedShelf.find((item) => item.sku.toLowerCase() === sku.toLowerCase()) ?? SHELF.find((item) => item.sku === sku);
}

export function shelfImage(item?: ShelfItem): ShelfItem["image"] | { uri: string } | undefined {
  if (!item) {
    return undefined;
  }
  if (item.photoUri) {
    return { uri: item.photoUri };
  }
  return item.image;
}

export function paise(value: string): number {
  return Math.round(Number(value) * 100);
}

export function linePaise(sku: string, qty: number): number {
  const item = shelfFor(sku);
  if (!item || qty <= 0) {
    return 0;
  }
  return paise(item.price) * qty;
}

export function moneyFromPaise(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

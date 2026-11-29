import { shelfFor } from "../catalog";
import { rupee } from "../theme";
import { quotesFor } from "../vendors";

/**
 * One task at a time. The shopkeeper hears the plan, says yes to run it,
 * or says a change. A change replaces the plan and asks "Ye sahi hai?"
 * Only the plan on screen runs, and only after a clear yes.
 */

export type OpenScreen = "Home" | "Stock" | "Credit" | "Offer" | "Profile" | "Udhar" | "PaytmToday" | "AddStock";

export type RestockStage = "vendor" | "pay" | "confirm";

export type Plan =
  | { type: "stock"; sku: string | null }
  | { type: "balance" }
  | {
      type: "restock";
      name: string;
      qty: number;
      vendorName: string | null;
      payOnDelivery: boolean | null;
      totalRupees: number | null;
      stage: RestockStage;
      fromLow: boolean;
    }
  | { type: "udhar"; name: string; amount: string; item: string; phone: string }
  | { type: "udhar_list" }
  | {
      type: "udhar_add";
      name: string;
      phone: string;
      item: string;
      amount: string;
      phoneAsked: boolean;
      itemAsked: boolean;
    }
  | { type: "test_pay" }
  | { type: "show_qr" }
  | { type: "open"; screen: OpenScreen }
  | { type: "accept_loan" };

export type Pending = { plan: Plan; corrected: boolean };

export type Decision =
  | { type: "ask"; plan: Plan; corrected: boolean }
  | { type: "confirm"; plan: Plan }
  | { type: "cancel" }
  | { type: "clarify"; text: string }
  | { type: "repeat" }
  | { type: "help" };

export type UdharFact = {
  id: string;
  name: string;
  phone: string;
  item: string;
  amount: string;
  days: number;
};

export type ShopFacts = {
  costs: Record<string, number>;
  lowNames: string[];
  udhar: UdharFact[];
  offer: { status: string; principal: string; sku: string } | null;
};

export type RestockChoice = { label: string; say: string };

const HELP =
  "Main balance, stock, restock, udhar list, naya udhar customer, Paytm QR, test payment, aur loan kar sakta hoon. Jaise boliye: udhar customer ka list do.";

const YES = new Set([
  "haan",
  "han",
  "ha",
  "haa",
  "yes",
  "yeah",
  "yep",
  "ok",
  "okay",
  "theek",
  "thik",
  "sahi",
  "ji",
  "karo",
  "kardo",
  "kar do",
  "theek hai",
  "thik hai",
  "sahi hai",
  "ye sahi hai",
  "yeh sahi hai",
  "ab sahi hai",
  "ab ye sahi hai",
  "haan sahi hai",
  "correct",
  "haan karo",
  "haan ji",
  "ha ji",
  "yes please",
  "bilkul",
  "done",
  "confirm",
  "go ahead",
  "हाँ",
  "हां",
  "हा",
  "ठीक",
  "ठीक है",
  "सही",
  "सही है",
  "करो",
  "कर दो",
  "हां करो",
  "हाँ करो",
]);

const NO = new Set([
  "nahi",
  "nahin",
  "no",
  "nope",
  "cancel",
  "mat",
  "mat karo",
  "rehne do",
  "ruk",
  "stop",
  "band karo",
  "nahi karo",
  "नहीं",
  "नही",
  "ना",
  "मत",
  "मत करो",
  "रहने दो",
]);

const ALIASES: [string, string][] = [
  ["sunflower oil", "Sunflower oil"],
  ["mustard oil", "Mustard oil"],
  ["milk powder", "Milk powder"],
  ["wheat flour", "Wheat flour"],
  ["toor dal", "Toor dal"],
  ["chana dal", "Chana dal"],
  ["surajmukhi", "Sunflower oil"],
  ["sarson ka tel", "Mustard oil"],
  ["sarson", "Mustard oil"],
  ["sarso", "Mustard oil"],
  ["doodh powder", "Milk powder"],
  ["milk", "Milk powder"],
  ["wheat", "Wheat flour"],
  ["gehun", "Wheat flour"],
  ["atta", "Wheat flour"],
  ["aata", "Wheat flour"],
  ["arhar", "Toor dal"],
  ["tuar", "Toor dal"],
  ["toor", "Toor dal"],
  ["chana", "Chana dal"],
  ["chane", "Chana dal"],
  ["shakkar", "Sugar"],
  ["shakar", "Sugar"],
  ["cheeni", "Sugar"],
  ["chini", "Sugar"],
  ["sugar", "Sugar"],
  ["turmeric", "Turmeric"],
  ["haldi", "Turmeric"],
  ["biscuit", "Biscuits"],
  ["biscuits", "Biscuits"],
  ["chawal", "Rice"],
  ["rice", "Rice"],
  ["maggi", "Maggi"],
  ["namak", "Salt"],
  ["salt", "Salt"],
  ["sabun", "Soap"],
  ["soap", "Soap"],
  ["poha", "Poha"],
  ["chai", "Tea"],
  ["tea", "Tea"],
  ["dal", "Toor dal"],
  ["daal", "Toor dal"],
  ["tel", "Mustard oil"],
  ["oil", "Mustard oil"],
];

const VENDORS: [string, string][] = [
  ["dadar", "Dadar Super Stockist"],
  ["masjid", "Masjid Bunder Grains"],
  ["crawford", "Crawford Wholesale"],
  ["lalbaug", "Lalbaug Oil Depot"],
  ["parel", "Parel Kirana Mandi"],
  ["grant road", "Grant Road Traders"],
  ["grant", "Grant Road Traders"],
  ["byculla", "Byculla Supply"],
  ["worli", "Worli Dry Goods"],
  ["elphinstone", "Elphinstone Depot"],
  ["sewri", "Sewri Staples"],
  ["mahavir", "Mahavir FMCG Wholesale"],
];

const SCREENS: [string, OpenScreen][] = [
  ["add item", "AddStock"],
  ["add stock", "AddStock"],
  ["naya samaan", "AddStock"],
  ["paytm today", "PaytmToday"],
  ["aaj ka paytm", "PaytmToday"],
  ["udhar list", "Udhar"],
  ["udhar screen", "Udhar"],
  ["loan screen", "Credit"],
  ["credit", "Credit"],
  ["whatsapp", "Offer"],
  ["offer", "Offer"],
  ["profile", "Profile"],
  ["stock", "Stock"],
  ["home", "Home"],
  ["ghar", "Home"],
];

const SCREEN_LABEL: Record<OpenScreen, string> = {
  Home: "Home",
  Stock: "Stock",
  Credit: "Credit",
  Offer: "Offer",
  Profile: "Profile",
  Udhar: "Udhar",
  PaytmToday: "Paytm Today",
  AddStock: "Add item",
};

const WORD_NUMBER: Record<string, number> = {
  ek: 1,
  do: 2,
  teen: 3,
  tin: 3,
  char: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  bees: 20,
  pachaas: 50,
  pachas: 50,
  sau: 100,
  hazaar: 1000,
  hazar: 1000,
};

const STOP = new Set([
  "udhar",
  "baaki",
  "baki",
  "credit",
  "ka",
  "ke",
  "ki",
  "ko",
  "se",
  "me",
  "mein",
  "par",
  "pe",
  "hai",
  "hain",
  "ho",
  "kaam",
  "karo",
  "kar",
  "karun",
  "karna",
  "do",
  "de",
  "dena",
  "likh",
  "likho",
  "likhun",
  "likhna",
  "bhai",
  "ji",
  "please",
  "mera",
  "mere",
  "main",
  "mujhe",
  "uska",
  "unka",
  "naam",
  "rupee",
  "rupees",
  "rupaye",
  "rupye",
  "rs",
  "amount",
  "wala",
  "wale",
  "wali",
  "and",
  "the",
  "a",
  "an",
  "for",
  "of",
  "add",
  "note",
  "jama",
  "diya",
  "dedo",
  "payment",
  "delivery",
  "paid",
  "pehle",
  "already",
  "test",
  "balance",
  "stock",
  "batao",
  "bata",
  "dikhao",
  "dikha",
  "kholo",
  "open",
  "screen",
  "list",
  "customer",
  "customers",
  "grahak",
  "naya",
  "naye",
  "nayi",
  "jodo",
  "jod",
  "phone",
  "number",
  "nambar",
  "mobile",
  "samaan",
  "item",
  "reminder",
  "whatsapp",
  "bhejo",
  "bhej",
  "restock",
  "manga",
  "mangwa",
  "order",
  "kharid",
  "kharido",
  "bharo",
  "bhar",
  "loan",
  "karz",
  "qarz",
  "qr",
  "paytm",
  "bank",
  "account",
  "haan",
  "nahi",
  "yes",
  "no",
  "theek",
  "thik",
  "sahi",
  "ab",
  "ye",
  "yeh",
  "now",
  "ok",
  "okay",
]);

const UNIT = "kg|kilo|kgs|packet|packets|pack|packs|piece|pcs|bori|unit";

export function decide(pending: Pending | null, raw: string): Decision {
  const text = normalize(raw);
  if (!text) {
    return { type: "help" };
  }
  if (/^(hi|hello|namaste|namaskar|hey|help|madad)$/.test(text)) {
    return { type: "help" };
  }
  if (pending?.plan.type === "restock") {
    if (isNo(text)) {
      return { type: "cancel" };
    }
    const parsed = parse(text);
    if (
      parsed.kind === "plan" &&
      parsed.plan.type === "restock" &&
      (parsed.plan.name !== pending.plan.name || parsed.plan.qty !== pending.plan.qty) &&
      (findSku(text) != null || new RegExp(`\\b(${UNIT})\\b`).test(text))
    ) {
      return { type: "ask", plan: parsed.plan, corrected: false };
    }
    if (parsed.kind === "plan" && parsed.plan.type !== "restock" && !pickVendor(text) && findPay(text) == null) {
      return { type: "ask", plan: parsed.plan, corrected: false };
    }
    const stepped = stepRestock(pending.plan, text);
    if (stepped) {
      return { type: "ask", plan: stepped, corrected: pending.plan.stage === "confirm" && stepped.stage === "confirm" };
    }
    if (pending.plan.stage === "confirm" && isYes(text)) {
      return { type: "confirm", plan: pending.plan };
    }
    return { type: "repeat" };
  }
  if (pending?.plan.type === "udhar_list") {
    if (isNo(text)) {
      return { type: "cancel" };
    }
    const parsed = parse(text);
    if (parsed.kind === "plan" && parsed.plan.type !== "udhar_list") {
      return { type: "ask", plan: parsed.plan, corrected: false };
    }
    return { type: "repeat" };
  }
  if (pending?.plan.type === "udhar_add") {
    const stage = udharAddStage(pending.plan);
    if (isNo(text) && !isSkip(text)) {
      return { type: "cancel" };
    }
    if (isNo(text) && stage !== "phone" && stage !== "item") {
      return { type: "cancel" };
    }
    const parsed = parse(text);
    if (
      parsed.kind === "plan" &&
      parsed.plan.type !== "udhar_add" &&
      parsed.plan.type !== "udhar" &&
      !looksLikeAddAnswer(pending.plan, text)
    ) {
      return { type: "ask", plan: parsed.plan, corrected: false };
    }
    if (stage === "confirm" && isYes(text)) {
      return { type: "confirm", plan: pending.plan };
    }
    const stepped = stepUdharAdd(pending.plan, text);
    if (stepped) {
      return { type: "ask", plan: stepped, corrected: stage === "confirm" };
    }
    return { type: "repeat" };
  }
  if (pending && isYes(text)) {
    return { type: "confirm", plan: pending.plan };
  }
  if (pending && isNo(text)) {
    return { type: "cancel" };
  }

  const parsed = parse(text);
  if (pending && parsed.kind === "plan" && parsed.plan.type !== pending.plan.type) {
    return { type: "ask", plan: parsed.plan, corrected: false };
  }
  if (pending) {
    const revised = revise(pending.plan, text);
    if (revised && !samePlan(revised, pending.plan)) {
      return { type: "ask", plan: revised, corrected: true };
    }
    if (parsed.kind === "clarify") {
      return { type: "clarify", text: parsed.text };
    }
    return { type: "repeat" };
  }
  if (parsed.kind === "plan") {
    return { type: "ask", plan: parsed.plan, corrected: false };
  }
  if (parsed.kind === "clarify") {
    return { type: "clarify", text: parsed.text };
  }
  return { type: "help" };
}

export function present(plan: Plan, corrected: boolean, facts: ShopFacts): { plan: Plan; text: string } {
  if (plan.type === "accept_loan" && facts.offer?.status !== "PENDING") {
    const open: Plan = { type: "open", screen: "Credit" };
    return {
      plan: open,
      text: corrected
        ? "Abhi loan offer nahi hai. Main Credit screen kholun? Ye sahi hai?"
        : "Abhi koi loan offer nahi hai. Main Credit screen kholun?",
    };
  }
  if (plan.type === "restock") {
    const settled = settleRestock(plan, facts);
    if (!settled.name) {
      return { plan: settled, text: "Abhi koi samaan kam nahi hai. Kaunsi cheez restock karun? Jaise: 2 kg toor dal." };
    }
    const intro = !plan.name || settled.name !== plan.name ? `${settled.name} kam hai. ` : "";
    return { plan: settled, text: `${intro}${questionFor(settled, corrected, facts)}` };
  }
  return { plan, text: questionFor(plan, corrected, facts) };
}

export function helpText(): string {
  return HELP;
}

export function cancelText(): string {
  return "Theek hai, maine ye kaam nahi kiya.";
}

export function repeatText(pending: Pending, facts: ShopFacts): { plan: Plan; text: string } {
  const shown = present(pending.plan, pending.corrected, facts);
  return {
    plan: shown.plan,
    text: `Samajh nahi aaya. Badalna ho to naya naam ya number boliye. ${shown.text}`,
  };
}

export function screenLabel(screen: OpenScreen): string {
  return SCREEN_LABEL[screen];
}

function questionFor(plan: Plan, corrected: boolean, facts: ShopFacts): string {
  if (plan.type === "stock") {
    return plan.sku
      ? corrected
        ? `Ab ${plan.sku} ka stock bataun? Ye sahi hai?`
        : `Main ${plan.sku} ka stock bataun?`
      : corrected
        ? "Ab jo samaan kam hai woh bataun? Ye sahi hai?"
        : "Main bataun kaun sa samaan kam hai?";
  }
  if (plan.type === "balance") {
    return corrected ? "Ab bank ka balance bataun? Ye sahi hai?" : "Main bank ka balance bataun?";
  }
  if (plan.type === "restock") {
    return restockQuestion(plan, corrected, facts);
  }
  if (plan.type === "udhar_list") {
    return udharListText(facts);
  }
  if (plan.type === "udhar_add") {
    return udharAddQuestion(plan, corrected);
  }
  if (plan.type === "udhar") {
    const item = plan.item ? `, samaan ${plan.item}` : "";
    const amount = rupee(Number(plan.amount).toFixed(2));
    return corrected
      ? `Ab ${plan.name} ka ${amount} udhar${item}. Ye sahi hai?`
      : `Main ${plan.name} ka ${amount} udhar likhun${item}?`;
  }
  if (plan.type === "test_pay") {
    return corrected
      ? "Ab ek test Paytm payment bank balance mein jodun? Ye sahi hai?"
      : "Main ek test Paytm payment bank balance mein jodun?";
  }
  if (plan.type === "show_qr") {
    return corrected
      ? "Ab Paytm QR dikhaun? Paytm app se pay karke offer redeem karna. Ye sahi hai?"
      : "Main Paytm QR dikhaun? Paytm app se pay karke offer redeem karna.";
  }
  if (plan.type === "open") {
    const label = SCREEN_LABEL[plan.screen];
    return corrected ? `Ab ${label} kholun? Ye sahi hai?` : `Main ${label} kholun?`;
  }
  const offer = facts.offer;
  const amount = offer ? rupee(offer.principal) : "";
  const sku = offer?.sku ?? "loan";
  return corrected
    ? `Ab ${sku} ka ${amount} loan accept karun? Ye sahi hai?`
    : `Main ${sku} ka ${amount} loan accept karun?`;
}

function parse(text: string): { kind: "plan"; plan: Plan } | { kind: "clarify"; text: string } | { kind: "none" } {
  if (/(test qr|test payment|test paytm|sample payment|test wala payment)/.test(text)) {
    return { kind: "plan", plan: { type: "test_pay" } };
  }
  if (/\bqr\b/.test(text) || text.includes("qr code")) {
    return { kind: "plan", plan: { type: "show_qr" } };
  }
  if (/(balance|bank|account|kitna paisa|paisa kitna|kitne paise)/.test(text)) {
    return { kind: "plan", plan: { type: "balance" } };
  }
  if (/(loan|karz|qarz)/.test(text) && /(accept|le lo|lelo|approve|chahiye|lena hai|le lo)/.test(text)) {
    return { kind: "plan", plan: { type: "accept_loan" } };
  }

  const sku = findSku(text);
  const qty = restockQty(text);
  const unitHit = new RegExp(`\\b(${UNIT})\\b`).test(text);
  const restockWord = /(\brestock\b|\bmanga\b|\bmangwa\b|\border kar\b|\bkharid\b|\bkharido\b|\bstock bharo\b|\bbhar do\b|\bbharo\b)/.test(text);
  if (restockWord || (sku && qty != null && unitHit)) {
    if (!sku && restockWord && /(kam|khatam|low)/.test(text)) {
      return { kind: "plan", plan: blankRestock(qty ?? 2) };
    }
    if (!sku || qty == null) {
      return { kind: "clarify", text: "Kaun si cheez aur kitni? Jaise: ek do dal restock karo." };
    }
    return { kind: "plan", plan: makeRestock(sku, qty, text) };
  }

  if (wantsUdharList(text)) {
    return { kind: "plan", plan: { type: "udhar_list" } };
  }
  if (wantsUdharAdd(text)) {
    return { kind: "plan", plan: startUdharAdd(text) };
  }

  if (/(udhar|baaki|baki)/.test(text)) {
    const amount = findAmount(text);
    const name = findPerson(text);
    const openWord = /(kholo|open|dikhao|dikha|list|screen|batao|bata)/.test(text);
    if (amount == null && openWord) {
      return { kind: "plan", plan: { type: "open", screen: "Udhar" } };
    }
    if (amount == null || !name) {
      return { kind: "clarify", text: "Naam aur raqam bataiye. Jaise: Ramesh ka 200 udhar." };
    }
    return {
      kind: "plan",
      plan: {
        type: "udhar",
        name,
        amount: amount.toFixed(2),
        item: sku ?? "",
        phone: findPhone(text),
      },
    };
  }

  if (/(kholo|open|le chalo|screen)/.test(text)) {
    const screen = findScreen(text);
    if (screen) {
      return { kind: "plan", plan: { type: "open", screen } };
    }
  }

  if (sku || /(stock|kitna|kitni|khatam|kam hai|bacha|bachi|samaan)/.test(text)) {
    return { kind: "plan", plan: { type: "stock", sku } };
  }

  if (/(loan|karz|qarz|credit)/.test(text)) {
    return { kind: "plan", plan: { type: "open", screen: "Credit" } };
  }

  return { kind: "none" };
}

function revise(plan: Plan, text: string): Plan | null {
  if (plan.type === "restock") {
    return null;
  }
  if (plan.type === "udhar") {
    const amount = findAmount(text);
    const name = findPerson(text);
    const sku = findSku(text);
    const phone = findPhone(text);
    if (amount == null && !name && !sku && !phone) {
      return null;
    }
    return {
      type: "udhar",
      name: name ?? plan.name,
      amount: amount != null ? amount.toFixed(2) : plan.amount,
      item: sku ?? plan.item,
      phone: phone || plan.phone,
    };
  }
  if (plan.type === "stock") {
    if (/(sab|saara|sare|kam|khatam|low)/.test(text) && !findSku(text)) {
      return plan.sku == null ? null : { type: "stock", sku: null };
    }
    const sku = findSku(text);
    if (!sku) {
      return null;
    }
    return { type: "stock", sku };
  }
  if (plan.type === "open") {
    const screen = findScreen(text);
    if (!screen) {
      return null;
    }
    return { type: "open", screen };
  }
  return null;
}

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/₹/g, " ₹ ")
    .replace(/[.,!?।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isYes(text: string): boolean {
  return YES.has(text);
}

function isNo(text: string): boolean {
  return NO.has(text);
}

function findSku(text: string): string | null {
  const padded = ` ${text} `;
  const ranked = [...ALIASES].sort((left, right) => right[0].length - left[0].length);
  for (const [alias, sku] of ranked) {
    if (padded.includes(` ${alias} `)) {
      return sku;
    }
  }
  return null;
}

function findVendor(text: string): string | null {
  const padded = ` ${text} `;
  const ranked = [...VENDORS].sort((left, right) => right[0].length - left[0].length);
  for (const [alias, name] of ranked) {
    if (padded.includes(` ${alias} `)) {
      return name;
    }
  }
  return null;
}

function findScreen(text: string): OpenScreen | null {
  const padded = ` ${text} `;
  const ranked = [...SCREENS].sort((left, right) => right[0].length - left[0].length);
  for (const [alias, screen] of ranked) {
    if (padded.includes(` ${alias} `)) {
      return screen;
    }
  }
  return null;
}

function restockQty(text: string): number | null {
  if (/\bek do\b|\b1 2\b|\bone two\b/.test(text) && !new RegExp(`\\d+(?:\\.\\d+)?\\s*(${UNIT})\\b`).test(text)) {
    return 2;
  }
  return findQty(text);
}

function makeRestock(name: string, qty: number, text: string): Plan {
  const vendorName = findVendor(text);
  const pay = findPay(text);
  const genericDal = /\b(dal|daal)\b/.test(text) && !/\b(toor|tuar|arhar|chana|chane)\b/.test(text);
  const stage = vendorName && pay != null ? "confirm" : vendorName ? "pay" : "vendor";
  return {
    type: "restock",
    name,
    qty,
    vendorName,
    payOnDelivery: pay,
    totalRupees: findExplicitTotal(text),
    stage,
    fromLow: genericDal || !name,
  };
}

function blankRestock(qty: number): Plan {
  return makeRestock("", qty, "");
}

function settleRestock(plan: Extract<Plan, { type: "restock" }>, facts: ShopFacts): Extract<Plan, { type: "restock" }> {
  const lowDal = facts.lowNames.find((item) => /dal/i.test(item));
  let name = plan.name;
  if (plan.fromLow && !plan.name) {
    name = lowDal ?? facts.lowNames[0] ?? "";
  } else if (plan.fromLow && /dal/i.test(plan.name)) {
    name = lowDal ?? plan.name;
  }
  const selected = restockQuotes(name, facts).find((quote) => quote.name === plan.vendorName);
  return {
    ...plan,
    name,
    totalRupees: selected ? (selected.unitPaise * plan.qty) / 100 : plan.totalRupees,
  };
}

function restockQuotes(name: string, facts: ShopFacts) {
  const cost = facts.costs[name] ?? 0;
  return quotesFor((cost > 0 ? cost : 1).toFixed(2));
}

function paiseLabel(amount: number): string {
  return rupee((amount / 100).toFixed(2));
}

function restockQuestion(plan: Extract<Plan, { type: "restock" }>, corrected: boolean, facts: ShopFacts): string {
  const unit = shelfFor(plan.name)?.unit ?? "unit";
  const quotes = restockQuotes(plan.name, facts);
  const selected = quotes.find((quote) => quote.name === plan.vendorName) ?? null;
  if (plan.stage === "vendor" || !selected) {
    const lines = quotes.map((quote, index) => {
      const best = quote.best ? " — sabse sasta" : "";
      return `${index + 1}. ${quote.name} — ${paiseLabel(quote.unitPaise)}/${unit}, kul ${paiseLabel(quote.unitPaise * plan.qty)}${best}`;
    });
    return `${plan.qty} ${unit} ${plan.name} ke vendors:\n${lines.join("\n")}\nKaunsa vendor? Number ya naam boliye.`;
  }
  const total = paiseLabel(selected.unitPaise * plan.qty);
  if (plan.stage === "pay" || plan.payOnDelivery == null) {
    return `${selected.name} se ${plan.qty} ${unit} ${plan.name}, kul ${total}. Payment delivery pe karni hai, ya Paytm se?`;
  }
  const pay = plan.payOnDelivery ? "Payment delivery pe" : "Paytm se";
  return corrected
    ? `Ab ${plan.qty} ${unit} ${plan.name}, ${selected.name}, kul ${total}. ${pay}. Ye sahi hai?`
    : `Main ${selected.name} se ${plan.qty} ${unit} ${plan.name} restock karun? Kul ${total}. ${pay}. Karun?`;
}

export function restockChoices(plan: Plan, facts: ShopFacts): RestockChoice[] {
  if (plan.type !== "restock" || !plan.name || plan.stage === "confirm") {
    return [];
  }
  if (plan.stage === "pay") {
    return [
      { label: "Delivery pe", say: "delivery pe" },
      { label: "Paytm se", say: "paytm se" },
    ];
  }
  const unit = shelfFor(plan.name)?.unit ?? "unit";
  return restockQuotes(plan.name, facts).map((quote, index) => ({
    label: `${index + 1}. ${quote.name}${quote.best ? " · sabse sasta" : ""} · ${paiseLabel(quote.unitPaise)}/${unit} · kul ${paiseLabel(quote.unitPaise * plan.qty)}`,
    say: String(index + 1),
  }));
}

function stepRestock(plan: Extract<Plan, { type: "restock" }>, text: string): Extract<Plan, { type: "restock" }> | null {
  const vendor = pickVendor(text);
  const pay = findPay(text);
  const sku = findSku(text);
  const qty = new RegExp(`\\b(${UNIT})\\b`).test(text) ? findQty(text) : /\bek do\b/.test(text) ? 2 : null;
  if (!vendor && pay == null && !sku && qty == null) {
    return null;
  }
  let next: Extract<Plan, { type: "restock" }> = { ...plan, fromLow: sku && sku !== plan.name ? false : plan.fromLow };
  if (sku && sku !== plan.name) {
    next = { ...next, name: sku, vendorName: null, payOnDelivery: null, totalRupees: null, stage: "vendor" };
  }
  if (qty != null) {
    next = { ...next, qty, totalRupees: null };
  }
  if (vendor) {
    next = { ...next, vendorName: vendor, stage: next.stage === "confirm" && pay == null ? "confirm" : "pay" };
  }
  if (pay != null && next.vendorName) {
    next = { ...next, payOnDelivery: pay, stage: "confirm" };
  }
  return samePlan(next, plan) ? null : next;
}

function pickVendor(text: string): string | null {
  const named = findVendor(text);
  if (named) {
    return named;
  }
  const quotes = quotesFor("1.00");
  if (/\b(sabse sasta|sasta wala|sasta|best)\b/.test(text)) {
    return quotes[0]?.name ?? null;
  }
  const ordinals: [RegExp, number][] = [
    [/\b(dusra|dusri|doosra|doosri|second)\b/, 2],
    [/\b(teesra|teesri|third)\b/, 3],
    [/\b(chautha|fourth)\b/, 4],
    [/\b(paanchva|fifth)\b/, 5],
    [/\b(pehla|pehli|first)\b/, 1],
  ];
  for (const [pattern, index] of ordinals) {
    if (pattern.test(text)) {
      return quotes[index - 1]?.name ?? null;
    }
  }
  if (new RegExp(`\\b(${UNIT})\\b`).test(text)) {
    return null;
  }
  const bare = text.match(/^(?:number |nambar |no |vendor )?([1-9]|10)$/);
  if (!bare) {
    return null;
  }
  return quotes[Number(bare[1]) - 1]?.name ?? null;
}

export function udharAddStage(plan: Extract<Plan, { type: "udhar_add" }>): "name" | "phone" | "item" | "amount" | "confirm" {
  if (!plan.name) {
    return "name";
  }
  if (!plan.phoneAsked) {
    return "phone";
  }
  if (!plan.itemAsked) {
    return "item";
  }
  if (!plan.amount) {
    return "amount";
  }
  return "confirm";
}

function udharListText(facts: ShopFacts): string {
  if (facts.udhar.length === 0) {
    return "Abhi kisi customer ka udhar baki nahi hai. Naya customer add karne ke liye neeche tap karein.";
  }
  const total = facts.udhar.reduce((sum, bill) => sum + Number(bill.amount), 0);
  const lines = facts.udhar.map((bill, index) => {
    const item = bill.item ? ` · ${bill.item}` : "";
    return `${index + 1}. ${bill.name} — ${rupee(Number(bill.amount).toFixed(2))}${item}`;
  });
  return `In customers ka udhar baki hai. Kul ${rupee(total.toFixed(2))}.\n${lines.join("\n")}\nReminder bhejne ke liye customer pe tap karein.`;
}

function udharAddQuestion(plan: Extract<Plan, { type: "udhar_add" }>, corrected: boolean): string {
  const stage = udharAddStage(plan);
  if (stage === "name") {
    return "Naye customer ka naam?";
  }
  if (stage === "phone") {
    return `${plan.name} ka phone number? Nahi hai to nahi boliye.`;
  }
  if (stage === "item") {
    return "Kya samaan liya? Nahi pata to nahi boliye.";
  }
  if (stage === "amount") {
    return "Kitna udhar baki hai?";
  }
  const amount = rupee(Number(plan.amount).toFixed(2));
  const phone = plan.phone ? ` Phone ${plan.phone}.` : " Phone nahi diya.";
  const item = plan.item ? ` Samaan ${plan.item}.` : " Samaan nahi diya.";
  return corrected
    ? `Ab ${plan.name} ka ${amount} udhar.${phone}${item} Ye sahi hai?`
    : `Main ${plan.name} ka ${amount} udhar list mein add karun?${phone}${item} Karun?`;
}

function wantsUdharList(text: string): boolean {
  if (!/(udhar|baaki|baki)/.test(text) || findAmount(text) != null || wantsUdharAdd(text)) {
    return false;
  }
  if (/(screen|kholo|open)/.test(text) && !/(list|customer|grahak)/.test(text)) {
    return false;
  }
  return /(list|customers?|grahak|\bkaun\b|\blog\b|dikhao|dikha|batao|bata)/.test(text);
}

function wantsUdharAdd(text: string): boolean {
  const adding = /(\badd\b|\bjodo\b|\bjod do\b|\bjod\b|\bnaya customer\b|\bnaye customer\b|\bnayi customer\b|\bnaya grahak\b)/.test(text);
  return adding && /(udhar|baaki|baki|customer|grahak)/.test(text);
}

function startUdharAdd(text: string): Extract<Plan, { type: "udhar_add" }> {
  return stepUdharAdd(
    { type: "udhar_add", name: "", phone: "", item: "", amount: "", phoneAsked: false, itemAsked: false },
    text,
  );
}

function stepUdharAdd(plan: Extract<Plan, { type: "udhar_add" }>, text: string): Extract<Plan, { type: "udhar_add" }> {
  const stage = udharAddStage(plan);
  const phone = findPhone(text);
  const amount = findAmount(text);
  const person = findPerson(text);
  const sku = findSku(text);
  let next: Extract<Plan, { type: "udhar_add" }> = { ...plan };
  if ((stage === "name" || stage === "confirm") && person && !/^\d+$/.test(person)) {
    next = { ...next, name: person };
  } else if (
    stage === "name" &&
    !person &&
    !/^\d/.test(text) &&
    !isOtherTask(text) &&
    !wantsUdharAdd(text) &&
    !wantsUdharList(text) &&
    text.split(" ").length <= 4
  ) {
    next = { ...next, name: titleCase(text) };
  }
  if (phone && (stage === "name" || stage === "phone" || stage === "confirm")) {
    next = { ...next, phone, phoneAsked: true };
  } else if (stage === "phone" && isSkip(text)) {
    next = { ...next, phoneAsked: true };
  }
  if (stage === "item") {
    next = isSkip(text) ? { ...next, item: "", itemAsked: true } : { ...next, item: asItem(text), itemAsked: true };
  } else if (sku && (stage === "name" || stage === "confirm") && (stage !== "name" || person || phone || amount != null)) {
    next = { ...next, item: sku, itemAsked: true };
  }
  if (amount != null && amount > 0 && (stage === "amount" || stage === "confirm" || (stage === "name" && (person || phone)))) {
    next = { ...next, amount: amount.toFixed(2) };
  }
  return next;
}

function looksLikeAddAnswer(plan: Extract<Plan, { type: "udhar_add" }>, text: string): boolean {
  if (isOtherTask(text)) {
    return false;
  }
  const stage = udharAddStage(plan);
  if (stage === "name") {
    return findPerson(text) != null || (!/^\d/.test(text) && text.split(" ").length <= 4);
  }
  if (stage === "phone") {
    return findPhone(text) !== "" || isSkip(text);
  }
  if (stage === "item") {
    return true;
  }
  if (stage === "amount") {
    return findAmount(text) != null;
  }
  return findPerson(text) != null || findPhone(text) !== "" || findAmount(text) != null || findSku(text) != null;
}

function isOtherTask(text: string): boolean {
  return /(balance|restock|\bqr\b|loan|udhar list|customer list|reminder|whatsapp)/.test(text);
}

function isSkip(text: string): boolean {
  return /^(nahi|nahin|no|skip|koi nahi|kuch nahi|nahi pata|pata nahi|nahi hai|phone nahi|number nahi|samaan nahi)$/.test(text);
}

function asItem(text: string): string {
  const cleaned = text.replace(/\b(samaan|item|liya|liye|tha|thi|hai)\b/g, " ").replace(/\s+/g, " ").trim();
  return titleCase(cleaned || findSku(text) || "");
}

function titleCase(text: string): string {
  return text
    .split(" ")
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ");
}

function findPay(text: string): boolean | null {
  const paytm = /\bpaytm\b|\bupi\b/.test(text);
  const delivery = /(pay on delivery|delivery pe|delivery par|baad mein|baad me|delivery)/.test(text);
  if (paytm && !delivery) {
    return false;
  }
  if (delivery && !paytm) {
    return true;
  }
  if (/(already paid|pehle se|paid hai|advance|pehle pay)/.test(text)) {
    return false;
  }
  return null;
}

function findQty(text: string): number | null {
  const unit = text.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNIT})\\b`));
  if (unit) {
    return Number(unit[1]);
  }
  const wordUnit = text.match(new RegExp(`\\b(${Object.keys(WORD_NUMBER).join("|")})\\s*(${UNIT})\\b`));
  if (wordUnit) {
    return WORD_NUMBER[wordUnit[1]] ?? null;
  }
  const bare = text.match(/\b(\d+(?:\.\d+)?)\b/g) ?? [];
  const qty = bare.find((value) => value.replace(".", "").length <= 4);
  return qty ? Number(qty) : null;
}

function findAmount(text: string): number | null {
  const money = text.match(/(?:₹|rs\.?|rupees?|rupaye|rupye)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupees?|rupaye|rupye)/);
  if (money) {
    return Number(money[1] || money[2]);
  }
  const wordMoney = text.match(
    new RegExp(`\\b(${Object.keys(WORD_NUMBER).join("|")})\\s*(?:₹|rs\\.?|rupees?|rupaye|rupye)\\b`),
  );
  if (wordMoney) {
    return WORD_NUMBER[wordMoney[1]] ?? null;
  }
  const stripped = text.replace(new RegExp(`\\d+(?:\\.\\d+)?\\s*(${UNIT})\\b`, "g"), " ");
  const bare = stripped.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  const amount = bare.find((value) => value.replace(".", "").length <= 6);
  return amount ? Number(amount) : null;
}

function findExplicitTotal(text: string): number | null {
  const money = text.match(/(?:₹|rs\.?|rupees?|rupaye|rupye)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupees?|rupaye|rupye)/);
  if (!money) {
    return null;
  }
  return Number(money[1] || money[2]);
}

function findPhone(text: string): string {
  const squashed = text.replace(/(\d)\s+(?=\d)/g, "$1");
  const match = squashed.match(/(?:\+?91[\s-]*)?[6-9]\d{9}/);
  return match ? match[0].replace(/\D/g, "").slice(-10) : "";
}

function findPerson(text: string): string | null {
  let rest = text;
  rest = rest.replace(/(?:₹|rs\.?|rupees?|rupaye|rupye)\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:₹|rs\.?|rupees?|rupaye|rupye)/g, " ");
  rest = rest.replace(new RegExp(`\\d+(?:\\.\\d+)?\\s*(${UNIT})\\b`, "g"), " ");
  rest = rest.replace(/\b\d+(?:\.\d+)?\b/g, " ");
  rest = rest.replace(/(?:\+?91[\s-]*)?[6-9]\d{9}/g, " ");
  const ranked = [...ALIASES].sort((left, right) => right[0].length - left[0].length);
  for (const [alias] of ranked) {
    rest = rest.replace(new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"), " ");
  }
  for (const [alias] of VENDORS) {
    rest = rest.replace(new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"), " ");
  }
  const tokens = rest.split(" ").filter((token) => token && !STOP.has(token) && !WORD_NUMBER[token]);
  if (!tokens.length) {
    return null;
  }
  return tokens.map((token) => token.charAt(0).toUpperCase() + token.slice(1)).join(" ");
}

function samePlan(left: Plan, right: Plan): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

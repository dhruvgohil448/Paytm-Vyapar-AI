/** Paytm merchant cover.
 * Health Saathi is Paytm's published plan (from ₹35 a month, July 2024).
 * Shop plans follow the standard Bharat Sookshma shop policy a broker such as
 * Paytm Insurance places. Yearly prices sit in the published kirana band
 * (about ₹5,000–₹15,000 for ₹5–10 lakh of stock and fittings). Each claim
 * keeps the first ₹5,000, which that policy states as the excess.
 */

export type InsurancePayout = {
  label: string;
  amount: string;
};

export type InsurancePlan = {
  id: string;
  kind: "health" | "shop";
  name: string;
  summary: string;
  priceLabel: string;
  priceNote: string;
  claimLabel: string;
  claimShort: string;
  payouts: InsurancePayout[];
  covered: string[];
  notCovered: string[];
  steps: string[];
  papers: string[];
};

export const INSURANCE_PLANS: InsurancePlan[] = [
  {
    id: "health-saathi",
    kind: "health",
    name: "Health Saathi",
    summary: "For you, and for days the shop must stay shut.",
    priceLabel: "From ₹35 a month",
    priceNote: "Paytm's published starting price. You pay every month. A higher plan costs more.",
    claimLabel: "Doctor help, and income if the shop stays shut",
    claimShort: "Doctor calls and income help",
    payouts: [
      { label: "Doctor on the phone", amount: "Unlimited calls, through MediBuddy" },
      { label: "Visit a clinic", amount: "Partner clinics only" },
      { label: "Medicines and tests", amount: "A discount, not a cash payout" },
      { label: "Shop stays shut", amount: "Income help after an accident, flood, fire, or strike. Paytm has not published a rupee cap." },
    ],
    covered: [
      "You can call a doctor as often as you need.",
      "You can visit a doctor in Paytm's partner clinics.",
      "You pay less at partner pharmacies and for lab tests.",
      "If an accident, flood, fire, or strike forces the shop to stay closed, the plan helps replace that lost income.",
    ],
    notCovered: [
      "It does not pay for the sugar, oil, or shelves that were damaged. That is the shop plan.",
      "Paytm has not published a rupee limit for the income help, so this screen does not invent one.",
    ],
    steps: [
      "Open this plan from the Paytm for Business account already on this phone.",
      "Pick the monthly price you can pay. The lowest published price is ₹35.",
      "Pay the month. Cover starts after that payment.",
      "If you need a doctor, start the call or the clinic visit from the app.",
      "If the shop must stay shut, raise the claim in the app the same day. Paytm says this takes a few taps. Send a photo or the report that shows why the shop closed.",
    ],
    papers: [
      "The Paytm merchant account for this shop. The name and phone should match the shop.",
      "For an income claim: what closed the shop (accident, flood, fire, or strike), the dates it stayed shut, and a photo or a report.",
      "Paytm has not published a longer document list for this plan.",
    ],
  },
  {
    id: "shop-counter",
    kind: "shop",
    name: "Shop cover · Counter",
    summary: "A small kirana shelf, the counter, and cash in a safe.",
    priceLabel: "₹5,000 a year",
    priceNote: "About ₹417 a month, paid once a year. Usual price for a city kirana at this size. Paytm confirms it after seeing the shop.",
    claimLabel: "Up to ₹5,00,000",
    claimShort: "Up to ₹5,00,000",
    payouts: [
      { label: "Goods on the shelf", amount: "Up to ₹3,50,000" },
      { label: "Shelves, counter, fridge", amount: "Up to ₹1,00,000" },
      { label: "Cash in a locked safe", amount: "Up to ₹50,000" },
      { label: "You pay first", amount: "₹5,000 of every claim" },
    ],
    covered: [
      "Fire, including stock that heats up and catches fire on its own.",
      "Storm, flood, earthquake, or a landslide.",
      "A riot or a strike that breaks the shop.",
      "A vehicle, an animal, or a falling tree hitting the shutter.",
      "A burst tank or pipe that soaks the goods.",
      "Someone forcing the lock and taking goods, or cash from the safe.",
      "Goods stolen in the seven days after a fire, flood, or storm.",
    ],
    notCovered: [
      "The first ₹5,000 of each claim. You bear that.",
      "Cash in the till, a drawer, or a pocket. Only a locked safe.",
      "Rats, damp, or goods that go bad on their own.",
      "A loss you cannot show in the stock register.",
    ],
    steps: [
      "Choose this plan if the goods, fittings, and safe cash are worth about ₹5 lakh.",
      "Keep the papers below ready. The shop address must match the electricity bill or the rent paper.",
      "Pay ₹5,000 for the year in one payment. Cover starts only after Paytm receives it.",
      "Paytm sends the policy. Keep it on the phone, and keep a stock register.",
      "If something happens, tell Paytm the same day. For theft, file an FIR. For a fire, take the fire brigade report. Send photos, the stock register, and a repair bill within 30 days.",
    ],
    papers: [
      "Your name, phone, and what the shop sells.",
      "Shop address, and proof it is there: electricity bill, rent agreement, or property paper.",
      "Aadhaar, passport, driving licence, or voter ID.",
      "GST certificate, if the shop has one. PAN is needed only if the yearly price is over ₹50,000, so this plan does not need it.",
      "What the stock, shelves, and safe cash are worth, whether the shop is pucca, and that the shutter has a lock.",
      "Any insurance claim the shop made before.",
    ],
  },
  {
    id: "shop-shelf",
    kind: "shop",
    name: "Shop cover · Shelf",
    summary: "A full kirana shelf, fittings, and a larger safe.",
    priceLabel: "₹9,000 a year",
    priceNote: "About ₹750 a month, paid once a year. Inside the usual ₹5,000–₹15,000 band for ₹5–10 lakh of cover. Paytm confirms it after seeing the shop.",
    claimLabel: "Up to ₹10,00,000",
    claimShort: "Up to ₹10,00,000",
    payouts: [
      { label: "Goods on the shelf", amount: "Up to ₹7,00,000" },
      { label: "Shelves, counter, fridge", amount: "Up to ₹2,00,000" },
      { label: "Cash in a locked safe", amount: "Up to ₹1,00,000" },
      { label: "You pay first", amount: "₹5,000 of every claim" },
    ],
    covered: [
      "Fire, including stock that heats up and catches fire on its own.",
      "Storm, flood, earthquake, or a landslide.",
      "A riot or a strike that breaks the shop.",
      "A vehicle, an animal, or a falling tree hitting the shutter.",
      "A burst tank or pipe that soaks the goods.",
      "Someone forcing the lock and taking goods, or cash from the safe.",
      "Goods stolen in the seven days after a fire, flood, or storm.",
    ],
    notCovered: [
      "The first ₹5,000 of each claim. You bear that.",
      "Cash in the till, a drawer, or a pocket. Only a locked safe.",
      "Rats, damp, or goods that go bad on their own.",
      "A loss you cannot show in the stock register.",
    ],
    steps: [
      "Choose this plan if the goods, fittings, and safe cash are worth about ₹10 lakh.",
      "Keep the papers below ready. The shop address must match the electricity bill or the rent paper.",
      "Pay ₹9,000 for the year in one payment. Cover starts only after Paytm receives it.",
      "Paytm sends the policy. Keep it on the phone, and keep a stock register.",
      "If something happens, tell Paytm the same day. For theft, file an FIR. For a fire, take the fire brigade report. Send photos, the stock register, and a repair bill within 30 days.",
    ],
    papers: [
      "Your name, phone, and what the shop sells.",
      "Shop address, and proof it is there: electricity bill, rent agreement, or property paper.",
      "Aadhaar, passport, driving licence, or voter ID.",
      "GST certificate, if the shop has one. PAN is needed only if the yearly price is over ₹50,000, so this plan does not need it.",
      "What the stock, shelves, and safe cash are worth, whether the shop is pucca, and that the shutter has a lock.",
      "Any insurance claim the shop made before.",
    ],
  },
  {
    id: "shop-store",
    kind: "shop",
    name: "Shop cover · Store",
    summary: "A larger store, with more stock and fittings.",
    priceLabel: "₹18,000 a year",
    priceNote: "About ₹1,500 a month, paid once a year. In the published band for a shop insured around ₹15–25 lakh. Paytm confirms it after seeing the shop.",
    claimLabel: "Up to ₹25,00,000",
    claimShort: "Up to ₹25,00,000",
    payouts: [
      { label: "Goods on the shelf", amount: "Up to ₹18,00,000" },
      { label: "Shelves, counter, fridge", amount: "Up to ₹5,00,000" },
      { label: "Cash in a locked safe", amount: "Up to ₹2,00,000" },
      { label: "You pay first", amount: "₹5,000 of every claim" },
    ],
    covered: [
      "Fire, including stock that heats up and catches fire on its own.",
      "Storm, flood, earthquake, or a landslide.",
      "A riot or a strike that breaks the shop.",
      "A vehicle, an animal, or a falling tree hitting the shutter.",
      "A burst tank or pipe that soaks the goods.",
      "Someone forcing the lock and taking goods, or cash from the safe.",
      "Goods stolen in the seven days after a fire, flood, or storm.",
    ],
    notCovered: [
      "The first ₹5,000 of each claim. You bear that.",
      "Cash in the till, a drawer, or a pocket. Only a locked safe.",
      "Rats, damp, or goods that go bad on their own.",
      "A loss you cannot show in the stock register.",
    ],
    steps: [
      "Choose this plan if the goods, fittings, and safe cash are worth about ₹25 lakh.",
      "Keep the papers below ready. The shop address must match the electricity bill or the rent paper.",
      "Pay ₹18,000 for the year in one payment. Cover starts only after Paytm receives it.",
      "Paytm sends the policy. Keep it on the phone, and keep a stock register.",
      "If something happens, tell Paytm the same day. For theft, file an FIR. For a fire, take the fire brigade report. Send photos, the stock register, and a repair bill within 30 days.",
    ],
    papers: [
      "Your name, phone, and what the shop sells.",
      "Shop address, and proof it is there: electricity bill, rent agreement, or property paper.",
      "Aadhaar, passport, driving licence, or voter ID.",
      "GST certificate, if the shop has one. PAN is needed only if the yearly price is over ₹50,000, so this plan does not need it.",
      "What the stock, shelves, and safe cash are worth, whether the shop is pucca, and that the shutter has a lock.",
      "Any insurance claim the shop made before.",
    ],
  },
];

export function insurancePlan(id: string): InsurancePlan | undefined {
  return INSURANCE_PLANS.find((plan) => plan.id === id);
}

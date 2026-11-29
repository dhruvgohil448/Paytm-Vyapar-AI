import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import * as api from "./api";
import { ApiError } from "./api";
import { initialCategoriesMap, rememberShelf, type ProductCategory } from "./catalog";
import { RAMESH_MERCHANT_ID } from "./config";
import { playSoundboxClip } from "./sound";
import type { Campaign, CreditOffer, ForecastItem, Ledger, LedgerEntry, SoundboxState } from "./types";
import { UDHAR, type UdharBill } from "./udhar";
import { nextDeliveryDate, type RestockOrder } from "./vendors";

export type RestockCreditLoan = {
  id: string;
  productName: string;
  vendorName: string;
  principal: number;
  totalRepayable: number;
  paidSoFar: number;
  dailyDeduction: number;
  daysLeft: number;
  disbursedDate: string;
};

export type RestockIntent = {
  sku: string;
  units: number;
  totalPaise: number;
  vendorName: string;
};

type DemoValue = {
  online: boolean;
  checking: boolean;
  loading: boolean;
  busy: boolean;
  error: string | null;
  inventory: ForecastItem[];
  chosenSku: string | null;
  offer: CreditOffer | null;
  campaign: Campaign | null;
  ledger: Ledger | null;
  soundbox: SoundboxState | null;
  recipientCount: number | null;
  payLink: string | null;
  watchSkus: string[];
  restocks: RestockOrder[];
  restockIntent: RestockIntent | null;
  cashOnHand: string;
  setCashOnHand: (amount: string) => void;
  bankBalance: string;
  bankBalanceVisible: boolean;
  toggleBankBalance: () => void;
  restockLoans: RestockCreditLoan[];
  drawRestockCredit: (loan: Omit<RestockCreditLoan, "id">) => void;
  settleRestockLoan: (loanId: string) => void;
  payRestockCredit: () => void;
  settleVendorDue: (orderId: string) => void;
  udharBills: UdharBill[];
  settleUdhar: (billId: string) => void;
  addUdhar: (input: { name: string; phone: string; item: string; amount: string }) => void;
  paytmTestReceipts: LedgerEntry[];
  recordTestPaytm: () => { payer: string; channel: string; amount: number };
  categoriesFor: (sku: string) => ProductCategory[];
  addCategory: (sku: string, input: { name: string; detail?: string; customCost?: string }) => ProductCategory;
  addStockItem: (input: {
    name: string;
    unit: string;
    units: string;
    price: string;
    restockCost: string;
    photoUri?: string;
  }) => void;
  recordManualRestock: (input: {
    name: string;
    qty: number;
    totalPaise: number;
    vendorName: string;
    payOnDelivery: boolean;
  }) => Promise<void>;
  connect: () => Promise<void>;
  addWatchSku: (sku: string) => void;
  setRestockIntent: (intent: RestockIntent) => void;
  placeRestock: (order: Omit<RestockOrder, "id">) => Promise<void>;
  correctStock: (sku: string, units: string) => Promise<void>;
  confirmPaytmRestock: (order: Omit<RestockOrder, "id">) => Promise<string | null>;
  refresh: () => Promise<void>;
  chooseSku: (sku: string) => void;
  requestOffer: (sku: string, purchase?: string | null) => Promise<void>;
  acceptLoan: () => Promise<void>;
  previewCampaign: (sku: string) => Promise<void>;
  sendOffer: () => string | null;
};

const DemoContext = createContext<DemoValue | null>(null);

function byRunway(items: ForecastItem[]): ForecastItem[] {
  return [...items].sort((left, right) => Number(left.runway_hours) - Number(right.runway_hours));
}

function withRunway(item: ForecastItem, units: number): ForecastItem {
  const burn = Number(item.burn_rate_units_per_day) || 1;
  const hours = units <= 0 ? 0 : (units / burn) * 24;
  const alert = hours < 24 ? "RED" : hours < 48 ? "YELLOW" : "GREEN";
  const cost = Number(item.restock_cost_per_unit) || 0;
  const reorderUnits = burn * 7;
  return {
    ...item,
    estimated_units_remaining: units.toFixed(2),
    runway_hours: hours.toFixed(2),
    alert,
    projected_stockout_timestamp: new Date(Date.now() + hours * 3600 * 1000).toISOString(),
    reorder: {
      sku_name: item.sku_name,
      units: reorderUnits.toFixed(2),
      cost: (reorderUnits * cost).toFixed(2),
    },
  };
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inventory, setInventory] = useState<ForecastItem[]>([]);
  const [chosenSku, setChosenSku] = useState<string | null>(null);
  const [offer, setOffer] = useState<CreditOffer | null>(null);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [soundbox, setSoundbox] = useState<SoundboxState | null>(null);
  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const [payLink, setPayLink] = useState<string | null>(null);
  const [watchSkus, setWatchSkus] = useState<string[]>([]);
  const [restocks, setRestocks] = useState<RestockOrder[]>([]);
  const [cashOnHand, setCashOnHandState] = useState("6500.00");
  const [bankBalance, setBankBalance] = useState("18500.00");
  const [bankBalanceVisible, setBankBalanceVisible] = useState(true);
  const [restockLoans, setRestockLoans] = useState<RestockCreditLoan[]>([
    {
      id: "loan-1",
      productName: "Fortune Sunflower Oil (15L)",
      vendorName: "Balaji Traders",
      principal: 3000,
      totalRepayable: 3045,
      paidSoFar: 1845,
      dailyDeduction: 203,
      daysLeft: 6,
      disbursedDate: "19 Nov",
    },
  ]);
  const [udharBills, setUdharBills] = useState<UdharBill[]>(UDHAR);
  const [paytmTestReceipts, setPaytmTestReceipts] = useState<LedgerEntry[]>([]);
  const testPaytmTick = useRef(0);
  const [restockIntent, setRestockIntentState] = useState<RestockIntent | null>(null);
  const [categoriesBySku, setCategoriesBySku] = useState<Record<string, ProductCategory[]>>(() => initialCategoriesMap());
  const offerRef = useRef<CreditOffer | null>(null);
  const addedStock = useRef<ForecastItem[]>([]);
  const heardAnnouncement = useRef<string | null>(null);
  offerRef.current = offer;

  const refresh = useCallback(async () => {
    const [stock, latest, speaker] = await Promise.all([
      api.fetchInventory(),
      api.fetchLatestCampaign(),
      api.fetchSoundbox(),
    ]);
    const serverNames = new Set(stock.items.map((item) => item.sku_name.toLowerCase()));
    const extras = addedStock.current.filter((item) => !serverNames.has(item.sku_name.toLowerCase()));
    setInventory(byRunway([...stock.items, ...extras]));
    setCampaign(latest);
    setSoundbox(speaker);
    const current = offerRef.current;
    if (current && current.status !== "SETTLED") {
      const updated = await api.fetchOffer(current.sku_name);
      setOffer(updated);
      setLedger(await api.fetchLedger(updated.loan_id));
    }
    setError(null);
  }, []);

  const connect = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      await api.probeHealth();
      setLoading(true);
      await refresh();
      setOnline(true);
    } catch (err: unknown) {
      setOnline(false);
      setError(err instanceof Error ? err.message : "Cannot reach the API");
    } finally {
      setChecking(false);
      setLoading(false);
    }
  }, [refresh]);

  useEffect(() => {
    void connect();
  }, [connect]);

  useEffect(() => {
    if (!online) {
      return undefined;
    }
    const timer = setInterval(() => {
      api.fetchSoundbox().then(setSoundbox).catch(() => undefined);
      const current = offerRef.current;
      if (current && (current.status === "DISBURSED" || current.status === "REPAYING")) {
        api.fetchLedger(current.loan_id).then(setLedger).catch(() => undefined);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [online]);

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 0) {
        setOnline(false);
      }
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }, []);

  const chooseSku = useCallback((sku: string) => {
    setChosenSku(sku);
  }, []);

  const addWatchSku = useCallback((sku: string) => {
    setWatchSkus((current) => (current.includes(sku) ? current : [...current, sku]));
  }, []);

  const categoriesFor = useCallback(
    (sku: string): ProductCategory[] => categoriesBySku[sku] ?? [],
    [categoriesBySku],
  );

  const addCategory = useCallback(
    (sku: string, input: { name: string; detail?: string; customCost?: string }): ProductCategory => {
      const slug = input.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const created: ProductCategory = {
        id: `${slug || "cat"}-${Date.now()}`,
        name: input.name.trim(),
        ...(input.detail ? { detail: input.detail } : {}),
        ...(input.customCost ? { customCost: input.customCost } : { priceFactor: 1 }),
      };
      setCategoriesBySku((current) => ({
        ...current,
        [sku]: [created, ...(current[sku] ?? [])],
      }));
      return created;
    },
    [],
  );

  const setRestockIntent = useCallback((intent: RestockIntent) => {
    setRestockIntentState((current) => {
      if (
        current &&
        current.sku === intent.sku &&
        current.units === intent.units &&
        current.totalPaise === intent.totalPaise &&
        current.vendorName === intent.vendorName
      ) {
        return current;
      }
      return intent;
    });
  }, []);

  const setCashOnHand = useCallback((amount: string) => {
    setCashOnHandState(amount);
  }, []);

  const toggleBankBalance = useCallback(() => {
    setBankBalanceVisible((current) => !current);
  }, []);

  const drawRestockCredit = useCallback((loan: Omit<RestockCreditLoan, "id">) => {
    setRestockLoans((current) => [{ ...loan, id: `loan-${Date.now()}` }, ...current]);
    setBankBalance((current) => (Number(current) + loan.principal).toFixed(2));
  }, []);

  const settleRestockLoan = useCallback((loanId: string) => {
    setRestockLoans((current) => {
      const loan = current.find((item) => item.id === loanId);
      if (loan) {
        const due = loan.totalRepayable - loan.paidSoFar;
        setBankBalance((balance) => Math.max(0, Number(balance) - due).toFixed(2));
      }
      return current.filter((item) => item.id !== loanId);
    });
  }, []);

  const payRestockCredit = useCallback(() => {
    setRestockLoans((current) => {
      const due = current.reduce((sum, loan) => sum + (loan.totalRepayable - loan.paidSoFar), 0);
      if (due > 0) {
        setBankBalance((balance) => Math.max(0, Number(balance) - due).toFixed(2));
      }
      return [];
    });
  }, []);

  const settleVendorDue = useCallback((orderId: string) => {
    setRestocks((current) => current.map((order) => (order.id === orderId ? { ...order, vendorSettled: true } : order)));
  }, []);

  const settleUdhar = useCallback((billId: string) => {
    setUdharBills((current) => current.filter((bill) => bill.id !== billId));
  }, []);

  const addUdhar = useCallback((input: { name: string; phone: string; item: string; amount: string }) => {
    const amount = Number(input.amount);
    const bill: UdharBill = {
      id: `udhar-${Date.now()}`,
      name: input.name.trim(),
      phone: input.phone.replace(/\D/g, "").slice(-10),
      item: input.item.trim() || "Udhar",
      amount: amount.toFixed(2),
      days: 0,
    };
    setUdharBills((current) => [bill, ...current]);
  }, []);

  const recordTestPaytm = useCallback(() => {
    const samples = [
      { payer: "Sneha Patil", channel: "Paytm UPI", amount: 340 },
      { payer: "Rohan Mehta", channel: "Soundbox QR", amount: 120 },
      { payer: "Farhan Shaikh", channel: "Paytm UPI", amount: 680 },
      { payer: "Kavita Iyer", channel: "Soundbox QR", amount: 95 },
      { payer: "Amit Verma", channel: "Paytm UPI", amount: 210 },
    ] as const;
    const sample = samples[testPaytmTick.current % samples.length];
    testPaytmTick.current += 1;
    const gross = sample.amount;
    const deduction = Math.round(gross * 0.15);
    const net = gross - deduction;
    const stamp = Date.now();
    const entry: LedgerEntry = {
      entry_id: `qr-${stamp}-${testPaytmTick.current}`,
      gross_amount: gross.toFixed(2),
      loan_deduction: deduction.toFixed(2),
      merchant_net: net.toFixed(2),
      payment_reference: `QR-${stamp}`,
      created_at: new Date().toISOString(),
      payer_name: sample.payer,
      channel: sample.channel,
    };
    setPaytmTestReceipts((current) => [entry, ...current]);
    setBankBalance((current) => (Number(current) + gross).toFixed(2));
    return { payer: sample.payer, channel: sample.channel, amount: gross };
  }, []);

  const addStockItem = useCallback(
    (input: { name: string; unit: string; units: string; price: string; restockCost: string; photoUri?: string }) => {
      const name = input.name.trim();
      const counted = Number(input.units);
      const burn = "1.00";
      const draft: ForecastItem = {
        inventory_id: `local-${Date.now()}`,
        merchant_id: RAMESH_MERCHANT_ID,
        sku_name: name,
        estimated_units_remaining: counted.toFixed(2),
        burn_rate_units_per_day: burn,
        effective_burn_rate_units_per_day: burn,
        runway_hours: "0.00",
        alert: "GREEN",
        projected_stockout_timestamp: new Date().toISOString(),
        restock_cost_per_unit: input.restockCost,
        demand_factors: ["Added by the shop"],
        reorder: { sku_name: name, units: "0.00", cost: "0.00" },
      };
      const created = withRunway(draft, counted);
      rememberShelf({
        sku: name,
        price: input.price,
        unit: input.unit,
        emoji: "📦",
        photoUri: input.photoUri,
      });
      addedStock.current = [created, ...addedStock.current.filter((item) => item.sku_name.toLowerCase() !== name.toLowerCase())];
      setInventory((current) =>
        byRunway([created, ...current.filter((item) => item.sku_name.toLowerCase() !== name.toLowerCase())]),
      );
    },
    [],
  );

  const correctStock = useCallback(async (sku: string, units: string) => {
    const counted = Number(units);
    if (!Number.isFinite(counted) || counted < 0) {
      throw new Error("Enter the units you actually have on the shelf.");
    }
    const apply = (item: ForecastItem) => withRunway(item, counted);
    const local = addedStock.current.find((item) => item.sku_name === sku);
    if (local) {
      addedStock.current = addedStock.current.map((item) => (item.sku_name === sku ? apply(item) : item));
    }
    setInventory((current) => byRunway(current.map((item) => (item.sku_name === sku ? apply(item) : item))));
    setError(null);
    if (local) {
      return;
    }
    try {
      const updated = await api.setStockCount(sku, counted.toFixed(2));
      setInventory((current) => byRunway(current.map((item) => (item.sku_name === updated.sku_name ? updated : item))));
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 0) {
        setOnline(false);
      }
    }
  }, []);

  const placeRestock = useCallback(async (order: Omit<RestockOrder, "id">) => {
    const placedAt = order.placedAt || new Date().toISOString();
    const deliveryDate = order.deliveryDate || nextDeliveryDate();
    setRestocks((current) => [
      { ...order, id: `${order.sku}-${Date.now()}-${current.length}`, deliveryDate, placedAt },
      ...current,
    ]);
    const bump = (item: ForecastItem) => {
      const nextUnits = Number(item.estimated_units_remaining) + Math.max(1, Math.round(order.units));
      return withRunway(item, nextUnits);
    };
    const local = addedStock.current.find((item) => item.sku_name === order.sku);
    if (local) {
      addedStock.current = addedStock.current.map((item) => (item.sku_name === order.sku ? bump(item) : item));
    }
    setInventory((current) => byRunway(current.map((item) => (item.sku_name === order.sku ? bump(item) : item))));
    setError(null);
    if (local) {
      return;
    }
    try {
      const updated = await api.restockSku(order.sku, `${Math.max(1, Math.round(order.units)).toFixed(2)}`);
      setInventory((current) => byRunway(current.map((item) => (item.sku_name === updated.sku_name ? updated : item))));
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 0) {
        setOnline(false);
      }
    }
  }, []);

  const confirmPaytmRestock = useCallback(
    async (order: Omit<RestockOrder, "id">) => {
      let funded: string | null = null;
      if (offer && offer.status === "PENDING") {
        setBusy(true);
        setError(null);
        try {
          await api.acceptLoan(offer.loan_id);
          const updated = await api.fetchOffer(offer.sku_name);
          setOffer(updated);
          setLedger(await api.fetchLedger(updated.loan_id));
          funded = updated.principal_amount;
        } catch (err: unknown) {
          if (err instanceof ApiError && err.status === 0) {
            setOnline(false);
          }
          setError(err instanceof Error ? err.message : "Could not draw the Paytm loan");
          throw err;
        } finally {
          setBusy(false);
        }
      } else if (offer && offer.status !== "SETTLED") {
        funded = offer.principal_amount;
      }
      await placeRestock(order);
      return funded;
    },
    [offer, placeRestock],
  );

  const recordManualRestock = useCallback(
    async (input: {
      name: string;
      qty: number;
      totalPaise: number;
      vendorName: string;
      payOnDelivery: boolean;
    }) => {
      const trimmed = input.name.trim();
      const units = Math.max(1, Math.round(input.qty));
      const unitPaise = input.totalPaise > 0 ? Math.round(input.totalPaise / units) : 0;
      const placedAt = new Date().toISOString();
      const paidWith = input.payOnDelivery ? "Pay on delivery" : "Already paid";
      const existing = inventory.find((item) => item.sku_name.toLowerCase() === trimmed.toLowerCase());

      if (existing) {
        await placeRestock({
          sku: existing.sku_name,
          vendorName: input.vendorName.trim(),
          units,
          unitPaise,
          totalPaise: input.totalPaise,
          deliveryDate: nextDeliveryDate(),
          placedAt,
          paidWith,
          vendorSettled: !input.payOnDelivery,
        });
        return;
      }

      const unitPrice = (unitPaise / 100).toFixed(2);
      addStockItem({
        name: trimmed,
        unit: "unit",
        units: units.toFixed(2),
        price: unitPrice,
        restockCost: unitPrice,
      });
      setRestocks((current) => [
        {
          id: `${trimmed}-${Date.now()}-${current.length}`,
          sku: trimmed,
          vendorName: input.vendorName.trim(),
          units,
          unitPaise,
          totalPaise: input.totalPaise,
          deliveryDate: nextDeliveryDate(),
          placedAt,
          paidWith,
          vendorSettled: !input.payOnDelivery,
        },
        ...current,
      ]);
    },
    [addStockItem, inventory, placeRestock],
  );

  const requestOffer = useCallback(
    (sku: string, purchase?: string | null) =>
      run(async () => {
        const credit = await api.fetchOffer(sku, purchase);
        setOffer(credit);
        setChosenSku(sku);
        setLedger(await api.fetchLedger(credit.loan_id));
      }),
    [run],
  );

  const acceptLoan = useCallback(
    () =>
      run(async () => {
        if (!offer || offer.status !== "PENDING") {
          return;
        }
        await api.acceptLoan(offer.loan_id);
        const updated = await api.fetchOffer(offer.sku_name);
        setOffer(updated);
        setLedger(await api.fetchLedger(updated.loan_id));
      }),
    [offer, run],
  );

  const previewCampaign = useCallback(
    (sku: string) =>
      run(async () => {
        if (campaign?.featured_sku === sku) {
          return;
        }
        setPayLink(null);
        setRecipientCount(null);
        setCampaign(await api.createCampaign(sku));
      }),
    [campaign?.featured_sku, run],
  );

  const sendOffer = useCallback((): string | null => {
    if (!campaign) {
      setError("Write the offer before sending it");
      return null;
    }
    const text = campaign.whatsapp_broadcast_message.trim();
    if (!text) {
      setError("The offer message is empty");
      return null;
    }
    setError(null);
    return payLink ? `${text}\n${payLink}` : text;
  }, [campaign, payLink]);

  useEffect(() => {
    const text = soundbox?.last_announcement;
    if (!text) {
      return;
    }
    if (heardAnnouncement.current === null) {
      heardAnnouncement.current = text;
      return;
    }
    if (heardAnnouncement.current === text) {
      return;
    }
    heardAnnouncement.current = text;
    void playSoundboxClip();
  }, [soundbox?.last_announcement]);

  const value = useMemo(
    () => ({
      online,
      checking,
      loading,
      busy,
      error,
      inventory,
      chosenSku,
      offer,
      campaign,
      ledger,
      soundbox,
      recipientCount,
      payLink,
      watchSkus,
      restocks,
      restockIntent,
      cashOnHand,
      setCashOnHand,
      bankBalance,
      bankBalanceVisible,
      toggleBankBalance,
      restockLoans,
      drawRestockCredit,
      settleRestockLoan,
      payRestockCredit,
      settleVendorDue,
      udharBills,
      settleUdhar,
      addUdhar,
      paytmTestReceipts,
      recordTestPaytm,
      categoriesFor,
      addCategory,
      addStockItem,
      recordManualRestock,
      connect,
      addWatchSku,
      setRestockIntent,
      placeRestock,
      correctStock,
      confirmPaytmRestock,
      refresh,
      chooseSku,
      requestOffer,
      acceptLoan,
      previewCampaign,
      sendOffer,
    }),
    [
      online,
      checking,
      loading,
      busy,
      error,
      inventory,
      chosenSku,
      offer,
      campaign,
      ledger,
      soundbox,
      recipientCount,
      payLink,
      watchSkus,
      restocks,
      restockIntent,
      cashOnHand,
      setCashOnHand,
      bankBalance,
      bankBalanceVisible,
      toggleBankBalance,
      restockLoans,
      drawRestockCredit,
      settleRestockLoan,
      payRestockCredit,
      settleVendorDue,
      udharBills,
      settleUdhar,
      addUdhar,
      paytmTestReceipts,
      recordTestPaytm,
      categoriesFor,
      addCategory,
      addStockItem,
      recordManualRestock,
      connect,
      addWatchSku,
      setRestockIntent,
      placeRestock,
      correctStock,
      confirmPaytmRestock,
      refresh,
      chooseSku,
      requestOffer,
      acceptLoan,
      previewCampaign,
      sendOffer,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoValue {
  const value = useContext(DemoContext);
  if (!value) {
    throw new Error("useDemo must be used inside DemoProvider");
  }
  return value;
}

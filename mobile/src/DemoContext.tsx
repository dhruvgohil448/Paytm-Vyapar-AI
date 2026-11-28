import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import * as api from "./api";
import { ApiError } from "./api";
import { initialCategoriesMap, type ProductCategory } from "./catalog";
import { playSoundboxClip } from "./sound";
import type { Campaign, CreditOffer, ForecastItem, Ledger, SoundboxState } from "./types";
import { nextDeliveryDate, type RestockOrder } from "./vendors";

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
  categoriesFor: (sku: string) => ProductCategory[];
  addCategory: (sku: string, input: { name: string; detail?: string; customCost?: string }) => ProductCategory;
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
  const [restockIntent, setRestockIntentState] = useState<RestockIntent | null>(null);
  const [categoriesBySku, setCategoriesBySku] = useState<Record<string, ProductCategory[]>>(() => initialCategoriesMap());
  const offerRef = useRef<CreditOffer | null>(null);
  const heardAnnouncement = useRef<string | null>(null);
  offerRef.current = offer;

  const refresh = useCallback(async () => {
    const [stock, latest, speaker] = await Promise.all([
      api.fetchInventory(),
      api.fetchLatestCampaign(),
      api.fetchSoundbox(),
    ]);
    setInventory(byRunway(stock.items));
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

  const correctStock = useCallback(async (sku: string, units: string) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.setStockCount(sku, units);
      setInventory((current) => byRunway(current.map((item) => (item.sku_name === updated.sku_name ? updated : item))));
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 0) {
        setOnline(false);
      }
      setError(err instanceof Error ? err.message : "Could not update stock");
      throw err;
    } finally {
      setBusy(false);
    }
  }, []);

  const placeRestock = useCallback(async (order: Omit<RestockOrder, "id">) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.restockSku(order.sku, `${Math.max(1, Math.round(order.units)).toFixed(2)}`);
      setInventory((current) => {
        const exists = current.some((item) => item.sku_name === updated.sku_name);
        const next = exists
          ? current.map((item) => (item.sku_name === updated.sku_name ? updated : item))
          : [...current, updated];
        return byRunway(next);
      });
      setRestocks((current) => [
        { ...order, id: `${order.sku}-${Date.now()}-${current.length}`, deliveryDate: order.deliveryDate || nextDeliveryDate() },
        ...current,
      ]);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 0) {
        setOnline(false);
      }
      setError(err instanceof Error ? err.message : "Could not update stock");
      throw err;
    } finally {
      setBusy(false);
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
      categoriesFor,
      addCategory,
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
      categoriesFor,
      addCategory,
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

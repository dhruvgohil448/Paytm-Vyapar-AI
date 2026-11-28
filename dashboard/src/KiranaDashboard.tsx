import { useMemo, useState } from "react";
import {
  BatteryFull,
  BellRing,
  Check,
  Home,
  Minus,
  Package,
  Pencil,
  Plus,
  QrCode,
  Signal,
  Store,
  Truck,
  Users,
  Wallet,
  Wifi,
  X,
} from "lucide-react";
import {
  INITIAL_BILLS,
  INITIAL_CASH,
  INITIAL_RECEIPTS,
  INITIAL_STOCK,
  INITIAL_UDHAR,
  QR_AMOUNTS,
  STORE,
  clockLabel,
  inr,
  needsRestock,
  phoneFull,
  stockBadge,
  type PaytmReceipt,
  type StockItem,
  type TabId,
  type UdharBill,
  type VendorBill,
} from "./data";

type RestockDraft = {
  name: string;
  qty: number;
  unitCost: string;
  vendor: string;
  payOnDelivery: boolean;
  existingId?: string;
};

const EMPTY_RESTOCK: RestockDraft = {
  name: "",
  qty: 1,
  unitCost: "",
  vendor: "Dadar Super Stockist",
  payOnDelivery: true,
};

function reminderText(bill: UdharBill): string {
  return `Namaste ${bill.name}, this is ${STORE}. Your udhar for ${bill.items} is still pending at ${inr(bill.amount)}. Please clear it when you visit. Thank you.`;
}

export function KiranaDashboard() {
  const [tab, setTab] = useState<TabId>("home");
  const [cash, setCash] = useState(INITIAL_CASH);
  const [stock, setStock] = useState<StockItem[]>(INITIAL_STOCK);
  const [bills, setBills] = useState<VendorBill[]>(INITIAL_BILLS);
  const [udhar, setUdhar] = useState<UdharBill[]>(INITIAL_UDHAR);
  const [receipts, setReceipts] = useState<PaytmReceipt[]>(INITIAL_RECEIPTS);
  const [qrTick, setQrTick] = useState(0);
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [cashOpen, setCashOpen] = useState(false);
  const [cashDraft, setCashDraft] = useState(String(INITIAL_CASH));
  const [restock, setRestock] = useState<RestockDraft | null>(null);
  const [remind, setRemind] = useState<UdharBill | null>(null);
  const [receiptsOpen, setReceiptsOpen] = useState(false);

  const todayPaytm = receipts.reduce((sum, row) => sum + row.amount, 0);
  const openBills = bills.filter((bill) => !bill.paid);
  const vendorDue = openBills.reduce((sum, bill) => sum + bill.amount, 0);
  const openUdhar = udhar.filter((bill) => !bill.settled);
  const udharDue = openUdhar.reduce((sum, bill) => sum + bill.amount, 0);
  const restockToday = stock.filter(needsRestock);
  const now = useMemo(() => new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }), []);

  function flash(body: string, title = "Gohil Kirana") {
    setToast({ title, body });
    window.setTimeout(() => setToast(null), 3200);
  }

  function simulateQr() {
    const amount = QR_AMOUNTS[qrTick % QR_AMOUNTS.length];
    setQrTick((value) => value + 1);
    setReceipts((rows) => [
      { id: `pay-${Date.now()}`, amount, at: clockLabel(), label: "QR · Soundbox" },
      ...rows,
    ]);
    flash(`Paytm received ${inr(amount)}`, "Paytm Soundbox");
  }

  function saveCash() {
    const parsed = Number(cashDraft.replace(/,/g, "").trim());
    if (!Number.isFinite(parsed) || parsed < 0) {
      flash("Enter the cash you counted in the galla.");
      return;
    }
    setCash(Math.round(parsed));
    setCashOpen(false);
    flash(`Galla updated to ${inr(parsed)}`);
  }

  function nudgeCash(delta: number) {
    setCashDraft((current) => {
      const base = Number(current.replace(/,/g, "")) || 0;
      return String(Math.max(0, Math.round(base + delta)));
    });
  }

  function openRestock(item?: StockItem) {
    setRestock(
      item
        ? { name: item.name, qty: Math.max(1, item.threshold), unitCost: "", vendor: "Dadar Super Stockist", payOnDelivery: true, existingId: item.id }
        : { ...EMPTY_RESTOCK },
    );
  }

  function confirmRestock() {
    if (!restock) {
      return;
    }
    const name = restock.name.trim();
    const unitCost = Number(restock.unitCost);
    if (!name) {
      flash("Enter the item name.");
      return;
    }
    if (!Number.isFinite(restock.qty) || restock.qty < 1) {
      flash("Enter how many units to add.");
      return;
    }
    if (!Number.isFinite(unitCost) || unitCost <= 0) {
      flash("Enter the unit cost.");
      return;
    }
    const total = Math.round(unitCost * restock.qty);
    const match = stock.find((item) => item.id === restock.existingId || item.name.toLowerCase() === name.toLowerCase());
    const unit = match?.unit ?? "unit";
    setStock((items) => {
      if (!match) {
        return [{ id: `sku-${Date.now()}`, name, qty: restock.qty, threshold: 5, unit }, ...items];
      }
      return items.map((item) => (item.id === match.id ? { ...item, qty: item.qty + restock.qty } : item));
    });
    if (restock.payOnDelivery) {
      setBills((rows) => [
        {
          id: `bill-${Date.now()}`,
          item: name,
          vendor: restock.vendor.trim() || "Vendor",
          qty: restock.qty,
          unit,
          amount: total,
          paid: false,
        },
        ...rows,
      ]);
      flash(`${name} restocked. ${inr(total)} added to vendor dues.`);
    } else {
      flash(`${name} restocked. Bill of ${inr(total)} is already paid.`);
    }
    setRestock(null);
  }

  function markBillPaid(id: string) {
    const bill = bills.find((row) => row.id === id);
    setBills((rows) => rows.map((row) => (row.id === id ? { ...row, paid: true } : row)));
    if (bill) {
      flash(`${bill.vendor} marked paid. Pending dropped by ${inr(bill.amount)}.`);
    }
  }

  function sendReminder() {
    if (!remind) {
      return;
    }
    const text = reminderText(remind);
    const stamp = clockLabel();
    setUdhar((rows) => rows.map((row) => (row.id === remind.id ? { ...row, remindedAt: stamp } : row)));
    window.open(`https://wa.me/91${remind.phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    flash(`WhatsApp reminder ready for ${remind.name}.`);
    setRemind(null);
  }

  function settleUdhar(id: string) {
    const bill = udhar.find((row) => row.id === id);
    setUdhar((rows) => rows.map((row) => (row.id === id ? { ...row, settled: true } : row)));
    if (bill) {
      setCash((value) => value + bill.amount);
      flash(`${bill.name} settled. ${inr(bill.amount)} added to the galla.`);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#D5DEE8] p-4 font-sans text-navy">
      <div className="relative flex h-[min(844px,calc(100vh-32px))] w-full max-w-[404px] flex-col overflow-hidden rounded-[36px] border border-[#C5D0DC] bg-canvas shadow-[0_24px_60px_rgba(0,46,110,0.28)]">
        <header className="bg-navy px-4 pb-4 pt-3 text-white">
          <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-white/80">
            <span className="tabular-nums">{clockLabel()}</span>
            <span className="flex items-center gap-1.5">
              <Signal size={13} />
              <Wifi size={13} />
              <BatteryFull size={15} />
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan">Paytm for Business</p>
              <h1 className="mt-0.5 text-[22px] font-extrabold leading-6">{STORE}</h1>
              <p className="mt-1 text-xs font-semibold text-white/70">{now}</p>
            </div>
            <button
              type="button"
              onClick={simulateQr}
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-extrabold ring-1 ring-white/20"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-80" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan" />
              </span>
              <QrCode size={14} />
              Test QR +₹
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-3.5 py-3.5">
          {tab === "home" ? (
            <HomeView
              cash={cash}
              todayPaytm={todayPaytm}
              receiptCount={receipts.length}
              vendorDue={vendorDue}
              vendorCount={openBills.length}
              udharDue={udharDue}
              udharCount={openUdhar.length}
              restockToday={restockToday}
              onCash={() => {
                setCashDraft(String(cash));
                setCashOpen(true);
              }}
              onPaytm={() => setReceiptsOpen(true)}
              onVendors={() => setTab("vendors")}
              onUdhar={() => setTab("udhar")}
              onAdd={() => openRestock()}
              onRestock={openRestock}
            />
          ) : null}
          {tab === "udhar" ? <UdharView rows={udhar} onRemind={setRemind} onSettle={settleUdhar} /> : null}
          {tab === "stock" ? <StockView items={stock} onAdd={() => openRestock()} onRestock={openRestock} /> : null}
          {tab === "vendors" ? <VendorsView bills={bills} onPaid={markBillPaid} /> : null}
        </main>

        <nav className="grid grid-cols-4 border-t border-line bg-white px-1 pb-3 pt-1.5">
          <NavButton id="home" current={tab} label="Home" icon={Home} onSelect={setTab} />
          <NavButton id="udhar" current={tab} label="Udhar" icon={Users} onSelect={setTab} />
          <NavButton id="stock" current={tab} label="Stock" icon={Package} onSelect={setTab} />
          <NavButton id="vendors" current={tab} label="Vendors" icon={Store} onSelect={setTab} />
        </nav>

        {toast ? (
          <div className="pointer-events-none absolute left-3 right-3 top-[118px] z-30 rounded-2xl bg-navy px-3.5 py-3 text-white shadow-card ring-1 ring-cyan/50">
            <p className="text-[11px] font-bold uppercase tracking-wide text-cyan">{toast.title}</p>
            <p className="mt-0.5 text-sm font-bold">{toast.body}</p>
          </div>
        ) : null}

        {cashOpen ? (
          <Sheet title="Cash in the galla" onClose={() => setCashOpen(false)}>
            <p className="text-sm font-semibold text-slate-500">Set the notes and coins you counted, or tap a chip.</p>
            <input
              inputMode="numeric"
              value={cashDraft}
              onChange={(event) => setCashDraft(event.target.value)}
              className="mt-3 w-full rounded-2xl border border-line bg-canvas px-4 py-3 text-3xl font-extrabold tabular-nums outline-none ring-cyan focus:ring-2"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[100, 500, 2000, -500].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => nudgeCash(delta)}
                  className="min-h-[44px] rounded-2xl border border-line bg-white text-sm font-extrabold"
                >
                  {delta > 0 ? `+${inr(delta)}` : `−${inr(Math.abs(delta))}`}
                </button>
              ))}
            </div>
            <button type="button" onClick={saveCash} className="mt-4 min-h-[48px] w-full rounded-2xl bg-navy text-sm font-extrabold text-white">
              Save cash
            </button>
          </Sheet>
        ) : null}

        {receiptsOpen ? (
          <Sheet title="Online payments today" onClose={() => setReceiptsOpen(false)}>
            <p className="text-3xl font-extrabold tabular-nums">{inr(todayPaytm)}</p>
            <p className="text-sm font-semibold text-slate-500">{receipts.length} Paytm receipts today</p>
            <ul className="mt-3 space-y-2">
              {receipts.map((row) => (
                <li key={row.id} className="flex items-center justify-between rounded-2xl border border-line bg-canvas px-3 py-3">
                  <span>
                    <span className="block text-sm font-extrabold">{row.label}</span>
                    <span className="text-xs font-semibold text-slate-500">{row.at}</span>
                  </span>
                  <span className="text-base font-extrabold tabular-nums text-emerald-600">{inr(row.amount)}</span>
                </li>
              ))}
            </ul>
          </Sheet>
        ) : null}

        {restock ? (
          <Sheet title={restock.existingId ? "Restock item" : "Add / restock"} onClose={() => setRestock(null)}>
            <label className="block text-xs font-extrabold text-slate-500">
              Item name
              <input
                value={restock.name}
                onChange={(event) => setRestock({ ...restock, name: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-line bg-white px-3 py-3 text-base font-bold text-navy outline-none focus:ring-2 focus:ring-cyan"
              />
            </label>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-500">Quantity to add</span>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Decrease quantity" onClick={() => setRestock({ ...restock, qty: Math.max(1, restock.qty - 1) })} className="grid h-11 w-11 place-items-center rounded-full bg-canvas">
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center text-lg font-extrabold tabular-nums">{restock.qty}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => setRestock({ ...restock, qty: restock.qty + 1 })} className="grid h-11 w-11 place-items-center rounded-full bg-navy text-white">
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <label className="mt-3 block text-xs font-extrabold text-slate-500">
              Unit cost (₹)
              <input
                inputMode="decimal"
                value={restock.unitCost}
                onChange={(event) => setRestock({ ...restock, unitCost: event.target.value })}
                placeholder="0"
                className="mt-1 w-full rounded-2xl border border-line px-3 py-3 text-base font-bold tabular-nums outline-none focus:ring-2 focus:ring-cyan"
              />
            </label>
            <p className="mt-2 text-sm font-extrabold">
              Total bill {inr((Number(restock.unitCost) || 0) * restock.qty)}
            </p>
            <label className="mt-3 block text-xs font-extrabold text-slate-500">
              Vendor
              <input
                value={restock.vendor}
                onChange={(event) => setRestock({ ...restock, vendor: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-line px-3 py-3 text-base font-bold outline-none focus:ring-2 focus:ring-cyan"
              />
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRestock({ ...restock, payOnDelivery: true })}
                className={`min-h-[44px] rounded-2xl px-2 text-xs font-extrabold ${restock.payOnDelivery ? "bg-amber-500 text-white" : "border border-line bg-white"}`}
              >
                Pay on Delivery
              </button>
              <button
                type="button"
                onClick={() => setRestock({ ...restock, payOnDelivery: false })}
                className={`min-h-[44px] rounded-2xl px-2 text-xs font-extrabold ${restock.payOnDelivery ? "border border-line bg-white" : "bg-emerald-600 text-white"}`}
              >
                Already Paid
              </button>
            </div>
            <button type="button" onClick={confirmRestock} className="mt-4 min-h-[48px] w-full rounded-2xl bg-navy text-sm font-extrabold text-white">
              Update stock
            </button>
          </Sheet>
        ) : null}

        {remind ? (
          <Sheet title="WhatsApp reminder" onClose={() => setRemind(null)}>
            <p className="text-sm font-extrabold">{remind.name}</p>
            <p className="text-sm font-semibold text-slate-500">{phoneFull(remind.phone)}</p>
            <div className="mt-3 rounded-2xl bg-[#DCF8C6] px-3 py-3 text-sm font-semibold leading-5 text-[#102A43]">
              {reminderText(remind)}
            </div>
            <button type="button" onClick={sendReminder} className="mt-4 min-h-[48px] w-full rounded-2xl bg-[#075E54] text-sm font-extrabold text-white">
              Send via WhatsApp
            </button>
          </Sheet>
        ) : null}
      </div>
    </div>
  );
}

function HomeView({
  cash,
  todayPaytm,
  receiptCount,
  vendorDue,
  vendorCount,
  udharDue,
  udharCount,
  restockToday,
  onCash,
  onPaytm,
  onVendors,
  onUdhar,
  onAdd,
  onRestock,
}: {
  cash: number;
  todayPaytm: number;
  receiptCount: number;
  vendorDue: number;
  vendorCount: number;
  udharDue: number;
  udharCount: number;
  restockToday: StockItem[];
  onCash: () => void;
  onPaytm: () => void;
  onVendors: () => void;
  onUdhar: () => void;
  onAdd: () => void;
  onRestock: (item: StockItem) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        <SummaryCard tone="emerald" icon={Wallet} label="Cash in shop" value={inr(cash)} hint="Galla" action="Edit" onClick={onCash} />
        <SummaryCard tone="cyan" icon={QrCode} label="Online today" value={inr(todayPaytm)} hint={`${receiptCount} Paytm receipts`} onClick={onPaytm} />
        <SummaryCard tone="amber" icon={Truck} label="Pending vendors" value={inr(vendorDue)} hint={`${vendorCount} pay on delivery`} onClick={onVendors} />
        <SummaryCard tone="rose" icon={Users} label="Udhar of user" value={inr(udharDue)} hint={`${udharCount} customers`} onClick={onUdhar} />
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-extrabold">Restock today</h2>
          <button type="button" onClick={onAdd} className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-navy px-3 text-xs font-extrabold text-white">
            <Plus size={14} /> Add / Restock
          </button>
        </div>
        {restockToday.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white px-3 py-4 text-sm font-semibold text-slate-500">Every item is above its threshold.</p>
        ) : (
          <ul className="space-y-2">
            {restockToday.map((item) => {
              const badge = stockBadge(item);
              return (
                <li key={item.id} className="flex items-center gap-2.5 rounded-2xl border border-line bg-white p-2.5 shadow-card">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{item.name}</p>
                    <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-extrabold ${badge.tone === "out" ? "bg-[#FEF2F2] text-[#EF4444]" : "bg-[#FFFBEB] text-[#B45309]"}`}>
                      {badge.label}
                    </span>
                  </div>
                  <button type="button" onClick={() => onRestock(item)} className="min-h-[44px] shrink-0 rounded-full bg-cyan px-3 text-xs font-extrabold text-navy">
                    + Restock
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  tone,
  icon: Icon,
  label,
  value,
  hint,
  action,
  onClick,
}: {
  tone: "emerald" | "cyan" | "amber" | "rose";
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
  action?: string;
  onClick: () => void;
}) {
  const wash = {
    emerald: "bg-[#ECFDF5] text-[#047857]",
    cyan: "bg-[#E0F7FE] text-navy",
    amber: "bg-[#FFFBEB] text-[#B45309]",
    rose: "bg-[#FEF2F2] text-[#EF4444]",
  }[tone];
  return (
    <button type="button" onClick={onClick} className="min-h-[132px] rounded-2xl border border-line bg-white p-3 text-left shadow-card">
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-extrabold ${wash}`}>
        <Icon size={12} />
        {label}
      </span>
      <span className="mt-2 block text-[22px] font-extrabold leading-7 tabular-nums">{value}</span>
      <span className="mt-1 flex items-center justify-between text-[11px] font-bold text-slate-500">
        {hint}
        {action ? (
          <span className="inline-flex items-center gap-0.5 text-navy">
            <Pencil size={11} /> {action}
          </span>
        ) : null}
      </span>
    </button>
  );
}

function UdharView({
  rows,
  onRemind,
  onSettle,
}: {
  rows: UdharBill[];
  onRemind: (bill: UdharBill) => void;
  onSettle: (id: string) => void;
}) {
  const open = rows.filter((row) => !row.settled);
  const settled = rows.filter((row) => row.settled);
  return (
    <div className="space-y-2">
      <h2 className="text-base font-extrabold">Udhar of user</h2>
      {open.map((bill) => (
        <article key={bill.id} className="rounded-2xl border border-line bg-white p-3 shadow-card">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">{bill.name}</p>
              <p className="text-xs font-semibold text-slate-500">{phoneFull(bill.phone)}</p>
              <p className="mt-1 text-sm font-semibold">{bill.items}</p>
              <p className="text-lg font-extrabold tabular-nums text-[#EF4444]">{inr(bill.amount)}</p>
              {bill.remindedAt ? <p className="text-[11px] font-extrabold text-emerald-700">Reminded · {bill.remindedAt}</p> : null}
            </div>
            <button type="button" aria-label={`Remind ${bill.name}`} onClick={() => onRemind(bill)} className="grid h-12 w-12 place-items-center rounded-2xl bg-[#E0F7FE] text-navy">
              <BellRing size={20} />
            </button>
          </div>
          <button type="button" onClick={() => onSettle(bill.id)} className="mt-2 min-h-[44px] w-full rounded-2xl bg-[#ECFDF5] text-sm font-extrabold text-[#047857]">
            Mark settled
          </button>
        </article>
      ))}
      {settled.length > 0 ? (
        <div className="pt-2">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-400">Settled</h3>
          {settled.map((bill) => (
            <p key={bill.id} className="mb-1 rounded-2xl bg-[#ECFDF5] px-3 py-2 text-sm font-bold text-[#047857]">
              {bill.name} · {inr(bill.amount)}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function StockView({
  items,
  onAdd,
  onRestock,
}: {
  items: StockItem[];
  onAdd: () => void;
  onRestock: (item: StockItem) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-extrabold">Shelf</h2>
        <button type="button" onClick={onAdd} className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-navy px-3 text-xs font-extrabold text-white">
          <Plus size={14} /> Add / Restock
        </button>
      </div>
      <ul className="space-y-2">
        {items.map((item) => {
          const badge = stockBadge(item);
          const wash = badge.tone === "out" ? "bg-[#FEF2F2] text-[#EF4444]" : badge.tone === "low" ? "bg-[#FFFBEB] text-[#B45309]" : "bg-[#ECFDF5] text-[#047857]";
          return (
            <li key={item.id} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-3 shadow-card">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold">{item.name}</p>
                <p className="text-xs font-semibold text-slate-500">{item.qty} {item.unit} on hand</p>
                <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-extrabold ${wash}`}>{badge.label}</span>
              </div>
              <button type="button" onClick={() => onRestock(item)} className="min-h-[44px] rounded-full bg-navy px-3 text-xs font-extrabold text-white">
                + Restock
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function VendorsView({ bills, onPaid }: { bills: VendorBill[]; onPaid: (id: string) => void }) {
  const open = bills.filter((bill) => !bill.paid);
  const paid = bills.filter((bill) => bill.paid);
  return (
    <div className="space-y-2">
      <h2 className="text-base font-extrabold">Pending to vendors</h2>
      <p className="text-sm font-semibold text-slate-500">Pay on delivery only. Already paid restocks stay off this list.</p>
      {open.length === 0 ? <p className="rounded-2xl bg-white px-3 py-4 text-sm font-semibold text-slate-500">No vendor bill is waiting.</p> : null}
      {open.map((bill) => (
        <article key={bill.id} className="rounded-2xl border border-amber-100 bg-white p-3 shadow-card">
          <p className="text-sm font-extrabold">{bill.item}</p>
          <p className="text-xs font-semibold text-slate-500">
            {bill.qty} {bill.unit} · {bill.vendor}
          </p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-[#B45309]">{inr(bill.amount)}</p>
          <button type="button" onClick={() => onPaid(bill.id)} className="mt-2 inline-flex min-h-[44px] items-center gap-1 rounded-2xl bg-navy px-4 text-sm font-extrabold text-white">
            <Check size={16} /> Mark paid
          </button>
        </article>
      ))}
      {paid.length > 0 ? (
        <div className="pt-2">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-400">Settled</h3>
          {paid.map((bill) => (
            <p key={bill.id} className="mb-1 rounded-2xl bg-[#ECFDF5] px-3 py-2 text-sm font-bold text-[#047857]">
              {bill.vendor} · {inr(bill.amount)}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function NavButton({
  id,
  current,
  label,
  icon: Icon,
  onSelect,
}: {
  id: TabId;
  current: TabId;
  label: string;
  icon: typeof Home;
  onSelect: (id: TabId) => void;
}) {
  const active = id === current;
  return (
    <button type="button" onClick={() => onSelect(id)} className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${active ? "text-navy" : "text-slate-400"}`}>
      <span className={`grid h-7 w-12 place-items-center rounded-full ${active ? "bg-[#E0F7FE]" : ""}`}>
        <Icon size={18} />
      </span>
      {label}
    </button>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-navy/50">
      <button type="button" aria-label="Close" className="absolute inset-0" onClick={onClose} />
      <div className="relative max-h-[82%] w-full overflow-y-auto rounded-t-[28px] bg-white px-4 pb-6 pt-3 shadow-card">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" aria-label="Close sheet" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-canvas">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

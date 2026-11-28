import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { moneyFromPaise, shelfFor } from "../catalog";
import { useDemo } from "../DemoContext";
import { colors, rupee } from "../theme";
import { arrivalLabel, nextDeliveryDate, quotesFor } from "../vendors";
import { PrimaryButton, SecondaryButton } from "../ui";

type Stage = "choose" | "pay" | "done";

export function VendorQuotes({
  sku,
  categoryId,
  categoryName,
  unitCost,
  defaultUnits,
  onOrderPlaced,
}: {
  sku: string;
  categoryId?: string;
  categoryName?: string;
  unitCost: string;
  defaultUnits: number;
  onOrderPlaced?: (order: {
    payment: string;
    vendorName: string;
    itemLabel: string;
    units: number;
    unitLabel: string;
    totalLabel: string;
  }) => void;
}) {
  const demo = useDemo();
  const quotes = quotesFor(unitCost);
  const [vendorId, setVendorId] = useState(quotes[0]?.id ?? "");
  const [stage, setStage] = useState<Stage>("choose");
  const [note, setNote] = useState<string | null>(null);
  const selected = quotes.find((quote) => quote.id === vendorId) ?? quotes[0];
  const placed = demo.restocks.find(
    (order) => order.sku === sku && (!categoryName || order.categoryName === categoryName),
  );
  const unitLabel = shelfFor(sku)?.unit ?? "units";
  const itemLabel = categoryName ?? sku;
  const [units, setUnits] = useState(() => Math.max(1, defaultUnits));
  const [funded, setFunded] = useState<string | null>(null);
  const [paidWith, setPaidWith] = useState<string | null>(null);

  const total = selected ? selected.unitPaise * units : 0;
  const vendorName = selected?.name ?? "";

  useEffect(() => {
    if (!vendorName) {
      return;
    }
    demo.setRestockIntent({
      sku,
      units,
      totalPaise: total,
      vendorName,
    });
  }, [demo.setRestockIntent, sku, total, units, vendorName]);

  if (!selected) {
    return null;
  }

  function changeUnits(next: number) {
    if (!Number.isFinite(next)) {
      setUnits(1);
      return;
    }
    setUnits(Math.min(9999, Math.max(1, Math.round(next))));
  }

  function orderDraft(payment: "Paytm" | "Pay on delivery" | "Card") {
    return {
      sku,
      ...(categoryId ? { categoryId } : {}),
      ...(categoryName ? { categoryName } : {}),
      vendorName: selected.name,
      units,
      unitPaise: selected.unitPaise,
      totalPaise: total,
      deliveryDate: selected.deliveryDate || nextDeliveryDate(),
      paidWith: payment,
    };
  }

  async function confirmOnDelivery() {
    const draft = orderDraft("Pay on delivery");
    try {
      await demo.placeRestock(draft);
      setFunded(null);
      setPaidWith("Pay on delivery");
      setNote(null);
      setStage("done");
      onOrderPlaced?.({
        payment: "Pay on delivery",
        vendorName: draft.vendorName,
        itemLabel,
        units: draft.units,
        unitLabel,
        totalLabel: rupee(moneyFromPaise(draft.totalPaise)),
      });
    } catch {
      setNote("Pay on delivery was not saved. Try again.");
    }
  }

  async function confirmWithPaytm() {
    try {
      const covered = await demo.confirmPaytmRestock(orderDraft("Paytm"));
      setFunded(covered);
      setPaidWith("Paytm");
      setNote(null);
      setStage("done");
    } catch {
      setNote("Paytm could not fund this order. Try again.");
    }
  }

  async function confirmWithCard() {
    const draft = { ...orderDraft("Card"), vendorSettled: false as const };
    try {
      await demo.placeRestock(draft);
      setFunded(null);
      setPaidWith("Card");
      setNote(null);
      setStage("done");
      onOrderPlaced?.({
        payment: "Card payment",
        vendorName: draft.vendorName,
        itemLabel,
        units: draft.units,
        unitLabel,
        totalLabel: rupee(moneyFromPaise(draft.totalPaise)),
      });
    } catch {
      setNote("Card payment was not saved. Try again.");
    }
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>10 vendors selling {itemLabel}</Text>
      <Text style={styles.detail}>Set the quantity, pick a seller, then restock. The lowest price is marked Best.</Text>
      {stage !== "done" ? (
        <QuantityField
          units={units}
          unitLabel={unitLabel}
          unitPrice={rupee(moneyFromPaise(selected.unitPaise))}
          onChange={changeUnits}
        />
      ) : null}
      {quotes.map((quote) => {
        const on = quote.id === selected.id;
        return (
          <Pressable
            key={quote.id}
            onPress={() => {
              setVendorId(quote.id);
              setStage("choose");
              setNote(null);
            }}
            style={[styles.row, on && styles.rowOn]}
          >
            <View style={styles.copy}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{quote.name}</Text>
                {quote.best ? <Text style={styles.best}>Best</Text> : null}
              </View>
              <Text style={styles.meta}>
                {quote.area} · {arrivalLabel(quote.deliveryDate)}
              </Text>
            </View>
            <Text style={styles.price}>{rupee(moneyFromPaise(quote.unitPaise))}</Text>
          </Pressable>
        );
      })}

      {stage === "choose" ? (
        <PrimaryButton label={`Restock from ${selected.name}`} onPress={() => setStage("pay")} />
      ) : null}

      {stage === "pay" ? (
        <View style={styles.checkout}>
          <Text style={styles.kicker}>Order total</Text>
          <Text style={styles.grand}>{rupee(moneyFromPaise(total))}</Text>
          <Text style={styles.meta}>
            {units} {unitLabel} of {itemLabel} from {selected.name} · {arrivalLabel(selected.deliveryDate)}
          </Text>
          <Text style={styles.kicker}>Payment</Text>
          <SecondaryButton label="Pay on delivery" onPress={confirmOnDelivery} disabled={demo.busy} />
          <PrimaryButton label="Pay with Paytm" onPress={confirmWithPaytm} disabled={demo.busy} />
          {demo.offer && demo.offer.status !== "SETTLED" ? (
            <Text style={styles.meta}>
              Paytm loan covers {rupee(demo.offer.principal_amount)} of this order.
            </Text>
          ) : (
            <Text style={styles.meta}>Finance this restock first if you want Paytm to fund the purchase.</Text>
          )}
          <SecondaryButton label="Card payment" onPress={() => void confirmWithCard()} disabled={demo.busy} />
          {note ? <Text style={styles.note}>{note}</Text> : null}
        </View>
      ) : null}

      {stage === "done" && placed ? (
        <View style={styles.confirmed}>
          <Text style={styles.kicker}>Order confirmed</Text>
          <Text style={styles.grand}>{rupee(moneyFromPaise(placed.totalPaise))}</Text>
          <Text style={styles.meta}>
            {paidWith ?? "Paytm"} · {placed.units} {unitLabel} · {placed.vendorName}
          </Text>
          {funded ? <Text style={styles.arrival}>Paytm funded {rupee(funded)} of this restock.</Text> : null}
          <Text style={styles.arrival}>{arrivalLabel(placed.deliveryDate)}</Text>
        </View>
      ) : null}
    </View>
  );
}

function QuantityField({
  units,
  unitLabel,
  unitPrice,
  onChange,
}: {
  units: number;
  unitLabel: string;
  unitPrice: string;
  onChange: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(units));
  const [saved, setSaved] = useState(true);
  const [qtyError, setQtyError] = useState<string | null>(null);

  function commit(next: number) {
    if (!Number.isFinite(next) || next < 1) {
      setQtyError("Enter a quantity of at least 1.");
      setSaved(false);
      return;
    }
    const amount = Math.min(9999, Math.round(next));
    setDraft(String(amount));
    setQtyError(null);
    setSaved(true);
    onChange(amount);
  }

  return (
    <View style={styles.qtyBlock}>
      <Text style={styles.kicker}>Quantity</Text>
      <View style={styles.qtyRow}>
        <Pressable
          style={styles.step}
          onPress={() => commit(Number(draft || units) - 1)}
          accessibilityLabel="Decrease quantity"
        >
          <Text style={styles.stepLabel}>−</Text>
        </Pressable>
        <TextInput
          value={draft}
          onChangeText={(text) => {
            setDraft(text.replace(/\D/g, "").slice(0, 4));
            setSaved(false);
            setQtyError(null);
          }}
          keyboardType="number-pad"
          style={styles.qtyInput}
          selectTextOnFocus
          maxLength={4}
        />
        <Pressable
          style={styles.step}
          onPress={() => commit(Number(draft || units) + 1)}
          accessibilityLabel="Increase quantity"
        >
          <Text style={styles.stepLabel}>+</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={() => commit(Number(draft))} style={styles.saveQty}>
        <Text style={styles.saveQtyText}>{saved ? `Saved · ${units} ${unitLabel}` : "Save quantity"}</Text>
      </Pressable>
      {qtyError ? <Text style={styles.note}>{qtyError}</Text> : null}
      <Text style={styles.meta}>
        {unitPrice} per {unitLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  heading: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "800",
  },
  detail: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  rowOn: {
    borderColor: colors.paytm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  name: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "800",
    flexShrink: 1,
  },
  best: {
    color: colors.green,
    backgroundColor: colors.greenBg,
    overflow: "hidden",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 11,
    fontWeight: "800",
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  price: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: "800",
  },
  qtyBlock: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  step: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLabel: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 28,
  },
  qtyInput: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.bg,
    color: colors.ink,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  saveQty: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  saveQtyText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  checkout: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  kicker: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  grand: {
    color: colors.ink,
    fontSize: 32,
    fontWeight: "800",
  },
  note: {
    color: colors.yellow,
    fontSize: 14,
    fontWeight: "700",
  },
  confirmed: {
    backgroundColor: colors.greenBg,
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
  arrival: {
    color: colors.green,
    fontSize: 18,
    fontWeight: "800",
  },
});

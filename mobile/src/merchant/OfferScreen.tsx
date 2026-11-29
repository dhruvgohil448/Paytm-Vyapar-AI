import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { Contact, ContactField, ContactsSortOrder, requestPermissionsAsync } from "expo-contacts";
import { Fields, getContactsAsync } from "expo-contacts/legacy";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SHELF, shelfFor } from "../catalog";
import { useDemo } from "../DemoContext";
import { SHOP_NAME } from "../theme";
import { KeyboardForm } from "../ui";

const OFFER_QR = require("../../assets/paytm-offer-qr.jpg");

type OfferProduct = {
  id: string;
  name: string;
  parent: string;
  shortCode: string;
  emoji: string;
  mrp: number;
};

type Recipient = {
  id: string;
  name: string;
  phone: string;
  selected: boolean;
  tag: string;
};

type Campaign = {
  id: string;
  productName: string;
  discount: number;
  voucherCode: string;
  recipientCount: number;
  sentAt: string;
  redeemedCount: number;
};

const DISCOUNTS = [10, 20, 30, 40];

function shortCode(name: string): string {
  const letters = name.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return letters.slice(0, 10) || "ITEM";
}

function sellingPrice(sku: string, factor = 1): number {
  const base = Number(shelfFor(sku)?.price ?? "0");
  const price = (Number.isFinite(base) ? base : 0) * factor;
  return Math.max(1, Math.round(price));
}

function productFor(sku: string, name: string, id: string, factor = 1): OfferProduct {
  return {
    id,
    name,
    parent: sku,
    shortCode: shortCode(name),
    emoji: shelfFor(sku)?.emoji ?? "📦",
    mrp: sellingPrice(sku, factor),
  };
}

const STARTER: Recipient[] = [
  { id: "bc1", name: "Rajesh Sharma", phone: "9820471234", selected: true, tag: "Regular" },
  { id: "bc2", name: "Sneha Patel", phone: "9819244810", selected: true, tag: "Paytm VIP" },
  { id: "bc3", name: "Vikram Desai", phone: "9920188321", selected: true, tag: "Regular" },
  { id: "bc4", name: "Meena Joshi", phone: "9833519044", selected: false, tag: "Frequent" },
  { id: "bc5", name: "Amit Verma", phone: "9870155412", selected: true, tag: "Paytm VIP" },
];

function inr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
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

function phoneLabel(phone: string): string {
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) {
    return phone;
  }
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function defaultMessage(shop: string, discount: number, product: string, code: string): string {
  return [
    `🎉 Special Offer from ${shop}!`,
    `Get ${discount}% OFF on ${product}.`,
    `Voucher code: ${code}`,
    "Pay with Paytm UPI or the shop QR at the counter to redeem this discount.",
    "Hurry, valid for today.",
  ].join("\n");
}

function openWhatsApp(phone: string, text: string): boolean {
  const digits = whatsappPhone(phone);
  if (!digits) {
    return false;
  }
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
  return true;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function phoneText(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as { number?: string; digits?: string };
  return record.number || record.digits || null;
}

function contactRow(id: string, name: string, phones: unknown[] | undefined): Recipient | null {
  for (const phone of phones ?? []) {
    const raw = phoneText(phone);
    const digits = raw ? whatsappPhone(raw) : null;
    if (!raw || !digits) {
      continue;
    }
    return {
      id: `phone-${id}-${digits}`,
      name: name.trim() || "No name",
      phone: raw,
      selected: true,
      tag: "Phone Contact",
    };
  }
  return null;
}

function remember(rows: Recipient[], seen: Set<string>, row: Recipient | null) {
  if (!row) {
    return;
  }
  const digits = whatsappPhone(row.phone);
  if (!digits || seen.has(digits)) {
    return;
  }
  seen.add(digits);
  rows.push(row);
}

async function readNextPhonebook(): Promise<Recipient[]> {
  const rows: Recipient[] = [];
  const seen = new Set<string>();
  let offset = 0;
  const page = 200;
  for (let guard = 0; guard < 40; guard += 1) {
    const batch = await Contact.getAllDetails(
      [ContactField.FULL_NAME, ContactField.GIVEN_NAME, ContactField.FAMILY_NAME, ContactField.PHONES],
      {
        offset,
        limit: page,
        sortOrder: ContactsSortOrder.GivenName,
      },
    );
    for (const contact of batch) {
      const name =
        contact.fullName || [contact.givenName, contact.familyName].filter(Boolean).join(" ");
      remember(rows, seen, contactRow(contact.id, name, contact.phones));
    }
    if (batch.length < page) {
      break;
    }
    offset += batch.length;
  }
  return rows;
}

async function readLegacyPhonebook(): Promise<Recipient[]> {
  const rows: Recipient[] = [];
  const seen = new Set<string>();
  let pageOffset = 0;
  const pageSize = 200;
  for (let guard = 0; guard < 40; guard += 1) {
    const response = await getContactsAsync({
      fields: [Fields.PhoneNumbers, Fields.Name, Fields.FirstName, Fields.LastName],
      pageSize,
      pageOffset,
    });
    for (const contact of response.data) {
      const name = contact.name || [contact.firstName, contact.lastName].filter(Boolean).join(" ");
      remember(rows, seen, contactRow(contact.id, name, contact.phoneNumbers));
    }
    if (!response.hasNextPage || response.data.length === 0) {
      break;
    }
    pageOffset += response.data.length;
  }
  return rows;
}

async function readPhonebook(): Promise<Recipient[]> {
  try {
    const next = await readNextPhonebook();
    if (next.length > 0) {
      return next;
    }
  } catch {
    // Expo Go can miss the new contacts reader. The legacy reader uses the same iPhone address book.
  }
  return readLegacyPhonebook();
}

async function pickFromPhoneContacts(): Promise<Recipient[]> {
  const rows: Recipient[] = [];
  const seen = new Set<string>();
  for (let guard = 0; guard < 40; guard += 1) {
    const contact = await Contact.presentPicker();
    if (!contact) {
      break;
    }
    const details = await contact.getDetails([
      ContactField.FULL_NAME,
      ContactField.GIVEN_NAME,
      ContactField.FAMILY_NAME,
      ContactField.PHONES,
    ]);
    const name = details.fullName || [details.givenName, details.familyName].filter(Boolean).join(" ");
    remember(rows, seen, contactRow(contact.id, name, details.phones));
  }
  return rows;
}

export function OfferScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const demo = useDemo();
  const shopItems = useMemo(() => {
    const skus = demo.inventory.length > 0 ? demo.inventory.map((item) => item.sku_name) : SHELF.map((item) => item.sku);
    const rows: OfferProduct[] = [];
    for (const sku of skus) {
      rows.push(productFor(sku, sku, `sku-${sku}`));
      for (const category of demo.categoriesFor(sku)) {
        rows.push(productFor(sku, category.name, category.id, category.priceFactor ?? 1));
      }
    }
    return rows;
  }, [demo.inventory, demo.categoriesFor]);
  const [product, setProduct] = useState(() => productFor("Sugar", "Sugar", "sku-Sugar"));
  const [itemQuery, setItemQuery] = useState("");
  const [discount, setDiscount] = useState(40);
  const [voucher, setVoucher] = useState("PAYTM40SUGAR");
  const [editingVoucher, setEditingVoucher] = useState(false);
  const [messageOverride, setMessageOverride] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState(false);
  const [recipients, setRecipients] = useState<Recipient[]>(STARTER);
  const [redeemed, setRedeemed] = useState(14);
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: "camp-1",
      productName: "Tea Pack (500g)",
      discount: 25,
      voucherCode: "PAYTM25TEA",
      recipientCount: 12,
      sentAt: "Yesterday, 6:15 PM",
      redeemedCount: 5,
    },
  ]);
  const [adding, setAdding] = useState(false);
  const [payQrOpen, setPayQrOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [phonebook, setPhonebook] = useState<Recipient[]>([]);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [contactsBlocked, setContactsBlocked] = useState(false);
  const [contactsLimited, setContactsLimited] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [openedName, setOpenedName] = useState<string | null>(null);
  const [pending, setPending] = useState<Recipient[]>([]);
  const [activeMessage, setActiveMessage] = useState<string | null>(null);

  const selected = useMemo(() => recipients.filter((person) => person.selected), [recipients]);
  const allSelected = recipients.length > 0 && selected.length === recipients.length;
  const itemMatches = useMemo(() => {
    const needle = itemQuery.trim().toLowerCase();
    if (!needle) {
      return shopItems;
    }
    return shopItems.filter(
      (item) => item.name.toLowerCase().includes(needle) || item.parent.toLowerCase().includes(needle),
    );
  }, [itemQuery, shopItems]);
  const salePrice = Math.round(product.mrp * (1 - discount / 100));
  const message =
    messageOverride ??
    defaultMessage(SHOP_NAME, discount, product.name, voucher);

  function showToast(text: string) {
    setToast(text);
    setTimeout(() => setToast((current) => (current === text ? null : current)), 2800);
  }

  function chooseProduct(next: OfferProduct) {
    setProduct(next);
    setVoucher(`PAYTM${discount}${next.shortCode}`);
    setMessageOverride(null);
  }

  function chooseDiscount(next: number) {
    setDiscount(next);
    setVoucher(`PAYTM${next}${product.shortCode}`);
    setMessageOverride(null);
  }

  function toggle(id: string) {
    setRecipients((current) =>
      current.map((person) => (person.id === id ? { ...person, selected: !person.selected } : person)),
    );
  }

  function toggleAll() {
    setRecipients((current) => current.map((person) => ({ ...person, selected: !allSelected })));
  }

  function openAdd() {
    setFormError(null);
    setAdding(true);
  }

  function saveContact() {
    const name = newName.trim();
    const digits = newPhone.replace(/\D/g, "").slice(-10);
    if (!name) {
      setFormError("Enter the customer's name.");
      return;
    }
    if (digits.length < 10) {
      setFormError("Enter a 10-digit WhatsApp number.");
      return;
    }
    setRecipients((current) => [
      { id: `bc-${Date.now()}`, name, phone: digits, selected: true, tag: "Added" },
      ...current,
    ]);
    setNewName("");
    setNewPhone("");
    setFormError(null);
    setAdding(false);
    showToast(`${name} added and selected`);
  }

  function removeContact(person: Recipient) {
    setRecipients((current) => current.filter((item) => item.id !== person.id));
    setPending((current) => current.filter((item) => item.id !== person.id));
    setOpenedName((current) => (current === person.name ? null : current));
    showToast(`${person.name} removed`);
  }

  function mergePhonebook(live: Recipient[]) {
    setPhonebook(live);
    setContactsBlocked(false);
    if (live.length === 0) {
      setImportNote("No contacts with a phone number were shared. Allow contacts, then tap Import again.");
      setImporting(true);
      return 0;
    }
    const existing = new Set(recipients.map((person) => whatsappPhone(person.phone)));
    const fresh = live.filter((person) => {
      const digits = whatsappPhone(person.phone);
      return Boolean(digits) && !existing.has(digits);
    });
    if (fresh.length > 0) {
      setRecipients((current) => [...fresh.map((person) => ({ ...person, selected: true })), ...current]);
    }
    setImportNote(null);
    setImporting(true);
    showToast(
      fresh.length > 0
        ? `Imported ${fresh.length} contact${fresh.length === 1 ? "" : "s"} from your iPhone`
        : "Those contacts are already in the list",
    );
    return fresh.length;
  }

  async function openImport() {
    if (importBusy) {
      return;
    }
    setImportBusy(true);
    setImportNote(null);
    setContactsBlocked(false);
    try {
      const permission = await requestPermissionsAsync();
      if (permission.status !== "granted") {
        setPhonebook([]);
        setContactsBlocked(true);
        setContactsLimited(false);
        setImportNote(
          permission.canAskAgain === false
            ? "Contacts are turned off. Open Settings, allow Contacts for Expo Go, then come back and tap Import."
            : "Tap Allow on the iPhone prompt so these numbers can be imported.",
        );
        setImporting(true);
        return;
      }
      setContactsLimited(Platform.OS === "ios" && permission.accessPrivileges === "limited");
      let live: Recipient[] = [];
      try {
        live = await readPhonebook();
      } catch {
        live = [];
      }
      if (live.length === 0 && Platform.OS === "ios") {
        live = await pickFromPhoneContacts();
      }
      mergePhonebook(live);
    } catch (err: unknown) {
      setPhonebook([]);
      setContactsBlocked(false);
      setImportNote(err instanceof Error ? err.message : "Could not read contacts on this phone.");
      setImporting(true);
    } finally {
      setImportBusy(false);
    }
  }

  function dispatchTo(person: Recipient, rest: Recipient[], text: string) {
    const opened = openWhatsApp(person.phone, text);
    if (!opened) {
      setSendError(`${person.name} does not have a WhatsApp number.`);
      return;
    }
    setSendError(null);
    setOpenedName(person.name);
    setPending(rest);
    setActiveMessage(text);
  }

  function sendOffer() {
    const first = selected[0];
    if (!first) {
      return;
    }
    const text = message;
    setCampaigns((current) => [
      {
        id: `camp-${Date.now()}`,
        productName: product.name,
        discount,
        voucherCode: voucher,
        recipientCount: selected.length,
        sentAt: "Just now",
        redeemedCount: 0,
      },
      ...current,
    ]);
    dispatchTo(first, selected.slice(1), text);
  }

  function sendNext() {
    const first = pending[0];
    if (!first || !activeMessage) {
      return;
    }
    dispatchTo(first, pending.slice(1), activeMessage);
  }

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.header, { marginTop: -insets.top, paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <View style={styles.brand}>
            <Text style={styles.brandPay}>
              Pay<Text style={styles.brandTm}>tm</Text>
            </Text>
            <Text style={styles.brandSub}>Offers</Text>
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>Paytm Offer Broadcast</Text>
            <Text style={styles.headerHint}>Send Paytm-only vouchers on WhatsApp</Text>
          </View>
        </View>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>Selected users</Text>
            <Text style={styles.metricValue}>{selected.length}</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>Redeemed (7d)</Text>
            <Text style={[styles.metricValue, styles.metricGreen]}>{redeemed}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {openedName ? (
          <View style={styles.progress}>
            <Text style={styles.progressTitle}>WhatsApp is open for {openedName}</Text>
            <Text style={styles.progressBody}>
              {pending.length > 0
                ? "The offer is in the chat. Press Send in WhatsApp, then send the next customer."
                : "The offer is in the chat. Press Send in WhatsApp."}
            </Text>
            {pending[0] ? (
              <Pressable accessibilityRole="button" onPress={sendNext} style={styles.nextBtn}>
                <Text style={styles.nextText}>Next: {pending[0].name}</Text>
              </Pressable>
            ) : (
              <Text style={styles.progressDone}>Every selected customer has a chat open.</Text>
            )}
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.step}>1. Shop item and Paytm discount</Text>
            <Text style={styles.pricePill}>
              MRP {inr(product.mrp)} → {inr(salePrice)}
            </Text>
          </View>
          <View style={styles.selectedItem}>
            <Text style={styles.selectedEmoji}>{product.emoji}</Text>
            <View style={styles.personCopy}>
              <Text style={styles.personName} numberOfLines={1}>
                Offer for {product.name}
              </Text>
              <Text style={styles.personPhone}>
                {discount}% off · pay {inr(salePrice)} on Paytm
              </Text>
            </View>
          </View>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color="#64748B" />
            <TextInput
              value={itemQuery}
              onChangeText={setItemQuery}
              placeholder="Search items in the shop"
              placeholderTextColor="#94A3B8"
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              style={styles.searchInput}
            />
            {itemQuery.length > 0 ? (
              <Pressable onPress={() => setItemQuery("")} hitSlop={8} accessibilityLabel="Clear item search">
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </Pressable>
            ) : null}
          </View>
          <ScrollView style={styles.results} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {itemMatches.length === 0 ? (
              <Text style={styles.empty}>No shop item matches that search.</Text>
            ) : (
              itemMatches.map((item) => {
                const on = item.id === product.id;
                return (
                  <Pressable key={item.id} onPress={() => chooseProduct(item)} style={[styles.result, on && styles.resultOn]}>
                    <Text style={styles.resultEmoji}>{item.emoji}</Text>
                    <View style={styles.personCopy}>
                      <Text style={styles.personName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.personPhone} numberOfLines={1}>
                        {item.name === item.parent ? `MRP ${inr(item.mrp)}` : `${item.parent} · MRP ${inr(item.mrp)}`}
                      </Text>
                    </View>
                    {on ? <Ionicons name="checkmark-circle" size={18} color="#002E6E" /> : null}
                  </Pressable>
                );
              })
            )}
          </ScrollView>
          <Text style={styles.fieldLabel}>Discount</Text>
          <View style={styles.discountRow}>
            {DISCOUNTS.map((pct) => {
              const on = discount === pct;
              return (
                <Pressable key={pct} onPress={() => chooseDiscount(pct)} style={[styles.discount, on && styles.discountOn]}>
                  <Text style={[styles.discountText, on && styles.discountTextOn]}>{pct}% OFF</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.voucherBox}>
            <Ionicons name="pricetag" size={16} color="#00BAF2" />
            <View style={styles.voucherCopy}>
              <Text style={styles.fieldLabel}>Voucher code</Text>
              {editingVoucher ? (
                <TextInput
                  value={voucher}
                  autoCapitalize="characters"
                  onChangeText={(value) => {
                    setVoucher(value.toUpperCase());
                    setMessageOverride(null);
                  }}
                  style={styles.voucherInput}
                />
              ) : (
                <Text style={styles.voucherCode} numberOfLines={1}>
                  {voucher}
                </Text>
              )}
            </View>
            <Pressable onPress={() => setEditingVoucher((current) => !current)} style={styles.editBtn}>
              <Text style={styles.editText}>{editingVoucher ? "Done" : "Edit"}</Text>
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pay with Paytm"
            onPress={() => setPayQrOpen(true)}
            style={styles.rule}
          >
            <Ionicons name="qr-code" size={16} color="#00BAF2" />
            <View style={styles.ruleCopy}>
              <Text style={styles.ruleTitle}>Pay with Paytm UPI or QR to redeem</Text>
              <Text style={styles.ruleBody}>
                The customer shows {voucher} at the counter and pays on the shop QR for {discount}% off.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#00BAF2" />
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.step}>2. Recipients ({selected.length} selected)</Text>
            <Pressable onPress={toggleAll} hitSlop={6}>
              <Text style={styles.link}>{allSelected ? "Deselect all" : "Select all"}</Text>
            </Pressable>
          </View>
          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              disabled={importBusy}
              onPress={() => void openImport()}
              style={[styles.secondaryBtn, importBusy && styles.sendOff]}
            >
              {importBusy ? (
                <ActivityIndicator color="#002E6E" size="small" />
              ) : (
                <Ionicons name="phone-portrait-outline" size={15} color="#002E6E" />
              )}
              <Text style={styles.secondaryText}>{importBusy ? "Allow…" : "Import"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={openAdd} style={styles.addBtn}>
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add contact</Text>
            </Pressable>
          </View>
          {recipients.length === 0 ? (
            <Text style={styles.empty}>No contacts yet. Tap Add contact to type a name and number.</Text>
          ) : null}
          {recipients.map((person) => (
            <View key={person.id} style={styles.person}>
              <Pressable onPress={() => toggle(person.id)} style={styles.personMain}>
                <View style={[styles.avatar, person.selected && styles.avatarOn]}>
                  <Text style={[styles.avatarText, person.selected && styles.avatarTextOn]}>{initials(person.name)}</Text>
                </View>
                <View style={styles.personCopy}>
                  <Text style={styles.personName} numberOfLines={1}>
                    {person.name}
                  </Text>
                  <Text style={styles.personPhone}>
                    {phoneLabel(person.phone)} · {person.tag}
                  </Text>
                </View>
                <View style={[styles.box, person.selected && styles.boxOn]}>
                  {person.selected ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${person.name}`}
                hitSlop={6}
                onPress={() => removeContact(person)}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={16} color="#DC2626" />
              </Pressable>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.step}>3. WhatsApp message</Text>
            <Pressable onPress={() => setEditingMessage((current) => !current)} style={styles.editBtn}>
              <Text style={styles.editText}>{editingMessage ? "Done" : "Edit text"}</Text>
            </Pressable>
          </View>
          <View style={styles.chat}>
            {editingMessage ? (
              <TextInput
                multiline
                value={message}
                onChangeText={setMessageOverride}
                style={styles.messageInput}
              />
            ) : (
              <Text style={styles.message}>{message}</Text>
            )}
          </View>
        </View>

        {sendError ? <Text style={styles.error}>{sendError}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={selected.length === 0}
          onPress={sendOffer}
          style={[styles.send, selected.length === 0 && styles.sendOff]}
        >
          <Ionicons name="paper-plane" size={16} color="#00BAF2" />
          <Text style={styles.sendText}>
            Send WhatsApp offer to {selected.length} customer{selected.length === 1 ? "" : "s"}
          </Text>
        </Pressable>

        <Text style={styles.section}>Recent campaigns</Text>
        {campaigns.map((campaign) => (
          <View key={campaign.id} style={styles.campaign}>
            <View style={styles.personCopy}>
              <Text style={styles.voucherCode}>{campaign.voucherCode}</Text>
              <Text style={styles.personPhone}>
                {campaign.productName} · {campaign.discount}% off · {campaign.recipientCount} sent
              </Text>
              <Text style={styles.personPhone}>
                {campaign.sentAt} · {campaign.redeemedCount} redeemed
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setCampaigns((current) =>
                  current.map((item) =>
                    item.id === campaign.id ? { ...item, redeemedCount: item.redeemedCount + 1 } : item,
                  ),
                );
                setRedeemed((count) => count + 1);
                showToast(`${campaign.voucherCode} redeemed on Paytm`);
              }}
              style={styles.redeem}
            >
              <Text style={styles.redeemText}>+ Redeem</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>

      {toast ? (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={16} color="#00BAF2" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <Modal visible={payQrOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPayQrOpen(false)}>
        <View style={styles.qrBackdrop}>
          <Pressable style={styles.backdropTap} onPress={() => setPayQrOpen(false)} accessibilityLabel="Close Paytm QR" />
          <View style={styles.qrSheet}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => setPayQrOpen(false)}
              style={styles.qrClose}
            >
              <Ionicons name="close" size={18} color="#64748B" />
            </Pressable>
            <Image source={OFFER_QR} style={styles.qrImage} resizeMode="contain" accessibilityLabel="Paytm UPI QR" />
            <Text style={styles.qrMessage}>Pay with the Paytm app and redeem the offer.</Text>
          </View>
        </View>
      </Modal>

      <Modal visible={adding} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setAdding(false)}>
        <KeyboardForm onDismiss={() => setAdding(false)}>
          <View style={styles.formCard}>
            <Text style={styles.sheetTitle}>Add customer number</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="Customer name"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />
            <TextInput
              value={newPhone}
              onChangeText={setNewPhone}
              placeholder="10-digit WhatsApp number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              style={styles.input}
            />
            {formError ? <Text style={styles.error}>{formError}</Text> : null}
            <Pressable onPress={saveContact} style={styles.sheetBtn}>
              <Text style={styles.sheetBtnText}>Add and select</Text>
            </Pressable>
          </View>
        </KeyboardForm>
      </Modal>

      <Modal visible={importing} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setImporting(false)}>
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropTap} onPress={() => setImporting(false)} accessibilityLabel="Close contacts" />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Phone contacts</Text>
            {importNote ? <Text style={styles.personPhone}>{importNote}</Text> : null}
            {phonebook.length > 0 ? (
              <Text style={styles.personPhone}>From the Contacts app on this iPhone.</Text>
            ) : contactsLimited ? (
              <Text style={styles.personPhone}>
                iPhone did not share the full address book. Allow Full Access, or pick people from Contacts.
              </Text>
            ) : null}
            {importBusy ? <ActivityIndicator color="#00BAF2" /> : null}
            <ScrollView style={styles.book} contentContainerStyle={styles.bookContent} keyboardShouldPersistTaps="handled">
              {phonebook.length === 0 && !importBusy ? (
                <Text style={styles.empty}>No phone numbers were imported yet.</Text>
              ) : null}
              {phonebook.map((person) => {
                const match = recipients.find((item) => whatsappPhone(item.phone) === whatsappPhone(person.phone));
                const on = Boolean(match?.selected);
                return (
                  <Pressable
                    key={person.id}
                    onPress={() => {
                      if (match) {
                        toggle(match.id);
                      }
                    }}
                    style={styles.person}
                  >
                    <View style={styles.personCopy}>
                      <Text style={styles.personName}>{person.name}</Text>
                      <Text style={styles.personPhone}>{phoneLabel(person.phone)}</Text>
                    </View>
                    <View style={[styles.box, on && styles.boxOn]}>
                      {on ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            {contactsBlocked ? (
              <Pressable onPress={() => void Linking.openSettings()} style={styles.sheetBtn}>
                <Text style={styles.sheetBtnText}>Open Settings</Text>
              </Pressable>
            ) : phonebook.length === 0 ? (
              <Pressable
                onPress={() => {
                  setImporting(false);
                  void (async () => {
                    setImportBusy(true);
                    try {
                      mergePhonebook(await pickFromPhoneContacts());
                    } catch (err: unknown) {
                      setImportNote(err instanceof Error ? err.message : "Could not open Contacts.");
                      setImporting(true);
                    } finally {
                      setImportBusy(false);
                    }
                  })();
                }}
                style={styles.sheetBtn}
              >
                <Text style={styles.sheetBtnText}>Choose from iPhone Contacts</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => setImporting(false)} style={styles.sheetBtn}>
                <Text style={styles.sheetBtnText}>{`Done · ${phonebook.length} from iPhone`}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F7FA" },
  fill: { flex: 1 },
  header: {
    backgroundColor: "#002E6E",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 12,
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brand: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  brandPay: { color: "#002E6E", fontSize: 12, fontWeight: "900" },
  brandTm: { color: "#00BAF2" },
  brandSub: { color: "#64748B", fontSize: 8, fontWeight: "800", letterSpacing: 0.4 },
  headerCopy: { flex: 1, minWidth: 0 },
  headerTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  headerHint: { color: "#7DD3FC", fontSize: 12, fontWeight: "600", marginTop: 2 },
  metrics: { flexDirection: "row", gap: 8 },
  metric: {
    flex: 1,
    backgroundColor: "#001F4D",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricLabel: { color: "#BAE6FD", fontSize: 12, fontWeight: "600" },
  metricValue: { color: "#00BAF2", fontSize: 18, fontWeight: "800" },
  metricGreen: { color: "#34D399" },
  body: { padding: 14, paddingBottom: 28, gap: 12 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 10,
  },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  step: { color: "#64748B", fontSize: 11, fontWeight: "800", letterSpacing: 0.3, textTransform: "uppercase", flex: 1 },
  pricePill: { color: "#002E6E", backgroundColor: "#E0F7FE", fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  selectedItem: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#E0F7FE", borderRadius: 12, padding: 10 },
  selectedEmoji: { fontSize: 22 },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", paddingHorizontal: 10 },
  searchInput: { flex: 1, color: "#0F172A", fontSize: 15, fontWeight: "600", paddingVertical: 8 },
  results: { maxHeight: 240, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  result: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  resultOn: { backgroundColor: "#E0F7FE" },
  resultEmoji: { fontSize: 18, width: 24, textAlign: "center" },
  fieldLabel: { color: "#64748B", fontSize: 11, fontWeight: "700" },
  discountRow: { flexDirection: "row", gap: 6 },
  discount: { flex: 1, minHeight: 40, borderRadius: 12, borderWidth: 1.5, borderColor: "#E2E8F0", alignItems: "center", justifyContent: "center", backgroundColor: "#F8FAFC" },
  discountOn: { backgroundColor: "#002E6E", borderColor: "#00BAF2" },
  discountText: { color: "#334155", fontSize: 11, fontWeight: "800" },
  discountTextOn: { color: "#FFFFFF" },
  voucherBox: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: "#00BAF2", backgroundColor: "#F8FAFC", padding: 10 },
  voucherCopy: { flex: 1, minWidth: 0, gap: 2 },
  voucherCode: { color: "#002E6E", fontSize: 14, fontWeight: "900", letterSpacing: 0.4 },
  voucherInput: { color: "#002E6E", fontSize: 14, fontWeight: "900", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#00BAF2", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  editBtn: { backgroundColor: "#E0F7FE", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  editText: { color: "#002E6E", fontSize: 12, fontWeight: "800" },
  rule: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F0F9FF", borderRadius: 12, borderWidth: 1, borderColor: "#BAE6FD", padding: 10 },
  ruleCopy: { flex: 1, gap: 2 },
  ruleTitle: { color: "#002E6E", fontSize: 12, fontWeight: "800" },
  ruleBody: { color: "#475569", fontSize: 12, lineHeight: 17 },
  actionRow: { flexDirection: "row", gap: 8 },
  secondaryBtn: { flex: 1, minHeight: 40, borderRadius: 12, backgroundColor: "#F1F5F9", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  addBtn: { flex: 1.4, minHeight: 42, borderRadius: 12, backgroundColor: "#002E6E", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  addBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  secondaryText: { color: "#002E6E", fontSize: 12, fontWeight: "800" },
  empty: { color: "#64748B", fontSize: 13, lineHeight: 18, paddingVertical: 8 },
  link: { color: "#00BAF2", fontSize: 12, fontWeight: "800" },
  person: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  personMain: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10 },
  deleteBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center" },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#E2E8F0", alignItems: "center", justifyContent: "center" },
  avatarOn: { backgroundColor: "#002E6E" },
  avatarText: { color: "#475569", fontSize: 12, fontWeight: "800" },
  avatarTextOn: { color: "#FFFFFF" },
  personCopy: { flex: 1, minWidth: 0, gap: 2 },
  personName: { color: "#0F172A", fontSize: 14, fontWeight: "800" },
  personPhone: { color: "#64748B", fontSize: 12, fontWeight: "600" },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: "#CBD5E1", alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: "#002E6E", borderColor: "#002E6E" },
  chat: { backgroundColor: "#EFEAE2", borderRadius: 14, padding: 10 },
  message: { backgroundColor: "#DCF8C6", borderRadius: 14, borderTopLeftRadius: 4, padding: 12, color: "#0F172A", fontSize: 14, lineHeight: 20 },
  messageInput: { minHeight: 110, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 10, color: "#0F172A", fontSize: 14, lineHeight: 20, textAlignVertical: "top" },
  send: { minHeight: 52, borderRadius: 16, backgroundColor: "#002E6E", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  sendOff: { opacity: 0.45 },
  sendText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  section: { color: "#64748B", fontSize: 11, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase", marginTop: 4 },
  campaign: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0", padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  redeem: { backgroundColor: "#E0F7FE", borderWidth: 1, borderColor: "#00BAF2", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  redeemText: { color: "#002E6E", fontSize: 12, fontWeight: "800" },
  progress: { backgroundColor: "#ECFDF5", borderRadius: 16, borderWidth: 1, borderColor: "#86EFAC", padding: 12, gap: 6 },
  progressTitle: { color: "#065F46", fontSize: 14, fontWeight: "800" },
  progressBody: { color: "#047857", fontSize: 13, lineHeight: 18 },
  progressDone: { color: "#065F46", fontSize: 13, fontWeight: "700" },
  nextBtn: { alignSelf: "flex-start", backgroundColor: "#002E6E", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  nextText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  error: { color: "#DC2626", fontSize: 13, fontWeight: "700" },
  toast: { position: "absolute", left: 16, right: 16, bottom: 16, backgroundColor: "#0F172A", borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  toastText: { color: "#FFFFFF", flex: 1, fontSize: 13, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)", justifyContent: "flex-end" },
  backdropTap: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  formCard: { flexShrink: 0, backgroundColor: "#FFFFFF", borderRadius: 24, padding: 16, gap: 10 },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 10,
  },
  sheetTitle: { color: "#002E6E", fontSize: 18, fontWeight: "800" },
  input: { borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, color: "#0F172A", fontSize: 15, fontWeight: "600" },
  sheetBtn: { minHeight: 48, borderRadius: 14, backgroundColor: "#002E6E", alignItems: "center", justifyContent: "center" },
  sheetBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  book: { maxHeight: 360, flexGrow: 0 },
  bookContent: { paddingBottom: 4 },
  qrBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.45)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  qrSheet: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
    alignItems: "center",
  },
  qrClose: {
    alignSelf: "flex-end",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  qrImage: {
    width: "100%",
    height: 420,
  },
  qrMessage: {
    color: "#002E6E",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    textAlign: "center",
  },
});

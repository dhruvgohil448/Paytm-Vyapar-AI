import { Ionicons } from "@expo/vector-icons";
import {
  Contact,
  ContactField,
  ContactsSortOrder,
  addContactsChangeListener,
  getPermissionsAsync,
  requestPermissionsAsync,
  type ContactsPermissionResponse,
} from "expo-contacts";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "../theme";
import { PrimaryButton, ScreenScroll, SearchField, SecondaryButton } from "../ui";

const CONTACT_FIELDS = [ContactField.FULL_NAME, ContactField.PHONES] as const;
const PAGE_SIZE = 200;

type PhoneContact = {
  id: string;
  name: string;
  phone: string;
};

type Access = "unknown" | "granted" | "denied" | "limited";

function pickPhone(phones: { label?: string; number?: string }[]): string | null {
  const usable = phones.filter((phone) => (phone.number ?? "").replace(/\D/g, "").length >= 8);
  const mobile = usable.find((phone) => (phone.label ?? "").toLowerCase().includes("mobile"));
  return (mobile ?? usable[0])?.number ?? null;
}

function whatsappPhone(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.length === 10) {
    digits = `91${digits}`;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  }
  if (digits.length < 8 || digits.length > 15) {
    return null;
  }
  return digits;
}

function whatsappUrls(phone: string, text: string): string[] {
  const digits = whatsappPhone(phone);
  if (!digits) {
    return [];
  }
  const encoded = encodeURIComponent(text);
  return [
    `whatsapp://send?phone=${digits}&text=${encoded}`,
    `whatsapp-business://send?phone=${digits}&text=${encoded}`,
    `https://wa.me/${digits}?text=${encoded}`,
  ];
}

async function loadPhoneContacts(): Promise<PhoneContact[]> {
  const rows: PhoneContact[] = [];
  let offset = 0;
  for (;;) {
    const batch = await Contact.getAllDetails(CONTACT_FIELDS, {
      offset,
      limit: PAGE_SIZE,
      sortOrder: ContactsSortOrder.GivenName,
    });
    for (const contact of batch) {
      const phone = pickPhone(contact.phones ?? []);
      if (!phone) {
        continue;
      }
      const name = contact.fullName?.trim() || "No name";
      rows.push({ id: contact.id, name, phone });
    }
    if (batch.length < PAGE_SIZE) {
      break;
    }
    offset += batch.length;
  }
  rows.sort((left, right) => left.name.localeCompare(right.name));
  return rows;
}

function accessFrom(permission: ContactsPermissionResponse): Access {
  if (permission.status !== "granted") {
    return permission.status === "denied" ? "denied" : "unknown";
  }
  return permission.accessPrivileges === "limited" ? "limited" : "granted";
}

export function WhatsAppContacts({
  ready,
  busy,
  onSend,
  header,
  footer,
}: {
  ready: boolean;
  busy: boolean;
  onSend: () => string | null;
  header: ReactNode;
  footer: ReactNode;
}) {
  const [access, setAccess] = useState<Access>("unknown");
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<PhoneContact[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [openedName, setOpenedName] = useState<string | null>(null);
  const [pending, setPending] = useState<PhoneContact[]>([]);
  const asked = useRef(false);
  const messageRef = useRef<string | null>(null);

  const refreshContacts = useCallback(async () => {
    setLoading(true);
    try {
      const next = await loadPhoneContacts();
      setContacts(next);
      setSelected((current) => {
        const ids = new Set(next.map((contact) => contact.id));
        return new Set([...current].filter((id) => ids.has(id)));
      });
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : "Could not read contacts");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAccess = useCallback(
    async (prompt: boolean) => {
      setLocalError(null);
      let permission = await getPermissionsAsync();
      if (permission.status === "undetermined" && prompt) {
        permission = await requestPermissionsAsync();
      }
      const next = accessFrom(permission);
      setAccess(next);
      if (permission.status === "granted") {
        await refreshContacts();
      }
    },
    [refreshContacts],
  );

  useEffect(() => {
    if (!ready) {
      return;
    }
    const prompt = !asked.current;
    if (prompt) {
      asked.current = true;
    }
    void refreshAccess(prompt);
  }, [ready, refreshAccess]);

  useEffect(() => {
    if (!ready || (access !== "granted" && access !== "limited")) {
      return undefined;
    }
    const subscription = addContactsChangeListener(() => {
      void refreshContacts();
    });
    return () => subscription.remove();
  }, [access, ready, refreshContacts]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && ready && (access === "denied" || access === "unknown")) {
        void refreshAccess(false);
      }
    });
    return () => subscription.remove();
  }, [access, ready, refreshAccess]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return contacts;
    }
    return contacts.filter(
      (contact) => contact.name.toLowerCase().includes(needle) || contact.phone.replace(/\s/g, "").includes(needle),
    );
  }, [contacts, query]);

  const selectedCount = contacts.filter((contact) => selected.has(contact.id)).length;
  const allSelected = contacts.length > 0 && selectedCount === contacts.length;

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(contacts.map((contact) => contact.id)));
  }

  function openWhatsApp(contact: PhoneContact, rest: PhoneContact[]) {
    const text = messageRef.current;
    if (!text) {
      return;
    }
    const urls = whatsappUrls(contact.phone, text);
    if (urls.length === 0) {
      setLocalError(`${contact.name} does not have a phone number WhatsApp can use.`);
      return;
    }
    setOpenedName(contact.name);
    setPending(rest);
    setLocalError(null);
    const [firstUrl, ...fallbacks] = urls;
    if (!firstUrl) {
      return;
    }
    // Open during the tap. Waiting on the network first makes iOS drop the handoff.
    Linking.openURL(firstUrl).catch(() => {
      const next = fallbacks.shift();
      if (!next) {
        setLocalError("WhatsApp did not open. Install WhatsApp, then try again.");
        return;
      }
      Linking.openURL(next).catch(() => {
        const last = fallbacks[0];
        if (!last) {
          setLocalError("WhatsApp did not open. Install WhatsApp, then try again.");
          return;
        }
        Linking.openURL(last).catch(() => {
          setLocalError("WhatsApp did not open. Install WhatsApp, then try again.");
        });
      });
    });
  }

  function sendSelected() {
    const chosen = contacts.filter((contact) => selected.has(contact.id));
    const first = chosen[0];
    if (!first) {
      return;
    }
    const text = onSend();
    if (!text) {
      return;
    }
    messageRef.current = text;
    openWhatsApp(first, chosen.slice(1));
  }

  function sendNext() {
    const first = pending[0];
    if (!first) {
      return;
    }
    openWhatsApp(first, pending.slice(1));
  }

  async function addMoreContacts() {
    setLocalError(null);
    try {
      await Contact.presentAccessPicker();
      await refreshContacts();
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : "Could not open contact access");
    }
  }

  const progress =
    openedName === null ? null : (
      <View style={styles.progress}>
        <Text style={styles.progressTitle}>WhatsApp is open for {openedName}</Text>
        <Text style={styles.progressBody}>
          {pending.length > 0
            ? "The offer is in the chat. Press the green send button in WhatsApp, then come back for the next contact."
            : "The offer is in the chat. Press the green send button in WhatsApp."}
        </Text>
        {pending.length > 0 ? (
          <PrimaryButton label={`Next contact · ${pending.length} left`} tone="whatsapp" onPress={sendNext} />
        ) : null}
      </View>
    );

  const accessCard = (
    <View style={styles.card}>
      <Text style={styles.kicker}>Contacts</Text>
      <Text style={styles.title}>Choose who gets this on WhatsApp</Text>
      {access === "denied" ? (
        <Text style={styles.body}>
          Contact access is off, so the list stays hidden. Allow contacts, then pick people or select everyone.
        </Text>
      ) : (
        <Text style={styles.body}>
          Allow contact access. After that you can select particular people, or select all, and the offer opens in WhatsApp.
        </Text>
      )}
      {localError ? <Text style={styles.error}>{localError}</Text> : null}
      {loading ? <ActivityIndicator color={colors.whatsapp} /> : null}
      <PrimaryButton
        label={access === "denied" ? "Open Settings" : "Allow contacts"}
        tone="whatsapp"
        disabled={loading}
        onPress={() => {
          if (access === "denied") {
            void Linking.openSettings();
            return;
          }
          asked.current = true;
          void refreshAccess(true);
        }}
      />
    </View>
  );

  if (!ready || access === "unknown" || access === "denied") {
    return (
      <ScreenScroll>
        {header}
        {ready ? accessCard : null}
        {footer}
      </ScreenScroll>
    );
  }

  return (
    <View style={styles.fill}>
      <FlatList
        style={styles.fill}
        data={shown}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            {header}
            <View style={styles.card}>
              <Text style={styles.kicker}>Contacts</Text>
              <Text style={styles.title}>
                {selectedCount === 0 ? `${contacts.length} contacts` : `${selectedCount} selected`}
              </Text>
              <Text style={styles.body}>
                {access === "limited"
                  ? "Only the contacts you shared are listed. Select particular people, or select all of them."
                  : "Select particular people, or select all. WhatsApp opens one chat at a time with the message filled in."}
              </Text>
              {localError ? <Text style={styles.error}>{localError}</Text> : null}
              {progress}
              <SearchField value={query} onChangeText={setQuery} placeholder="Search contacts" />
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allSelected }}
                onPress={toggleAll}
                style={styles.row}
              >
                <Ionicons name={allSelected ? "checkbox" : "square-outline"} size={24} color={colors.whatsapp} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>Select all</Text>
                  <Text style={styles.phone}>{contacts.length} with a phone number</Text>
                </View>
              </Pressable>
              {Platform.OS === "ios" && (access === "limited" || contacts.length === 0) ? (
                <SecondaryButton label="Choose more contacts" onPress={() => void addMoreContacts()} />
              ) : null}
              {loading ? <ActivityIndicator color={colors.whatsapp} /> : null}
              {contacts.length === 0 && !loading ? (
                <Text style={styles.body}>No contacts with a phone number are available to this app.</Text>
              ) : null}
              {contacts.length > 0 && shown.length === 0 ? <Text style={styles.body}>No contact matches that search.</Text> : null}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const on = selected.has(item.id);
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => toggle(item.id)}
              style={styles.contact}
            >
              <Ionicons name={on ? "checkbox" : "square-outline"} size={24} color={on ? colors.whatsapp : colors.muted} />
              <View style={styles.rowText}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.phone}>{item.phone}</Text>
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={<View style={styles.footer}>{footer}</View>}
      />
      <View style={styles.bar}>
        <PrimaryButton
          label={selectedCount === 0 ? "Select contacts to send" : `Send on WhatsApp · ${selectedCount}`}
          tone="whatsapp"
          disabled={busy || selectedCount === 0}
          onPress={sendSelected}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    padding: 16,
    paddingBottom: 24,
  },
  header: {
    gap: 12,
    marginBottom: 8,
  },
  footer: {
    gap: 12,
    marginTop: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 10,
  },
  kicker: {
    color: colors.whatsapp,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  title: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "800",
  },
  body: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    color: colors.red,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
  },
  progress: {
    backgroundColor: colors.chat,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  progressTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  progressBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  contact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  phone: {
    color: colors.muted,
    fontSize: 13,
  },
  bar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});

import { Ionicons } from "@expo/vector-icons";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { useRef, useState, type ComponentRef } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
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
import { navigationRef } from "../navigation";
import { ApiError, transcribeSpeech } from "../api";
import { colors, rupee } from "../theme";
import { canRemind, remindUdhar, type ReminderLanguage, type UdharBill } from "../udhar";
import { quotesFor } from "../vendors";
import type { ForecastItem } from "../types";
import {
  cancelText,
  decide,
  helpText,
  present,
  repeatText,
  restockChoices,
  screenLabel,
  udharAddStage,
  type OpenScreen,
  type Pending,
  type Plan,
  type ShopFacts,
} from "./plan";
import { speakReply, stopSpeaking } from "./speech";

const OFFER_QR = require("../../assets/paytm-offer-qr.jpg");

const GREETING =
  "Namaste. Jo kaam karna hai boliye. Main pehle poochunga, aap haan kahenge tabhi karunga.";

const CHIPS = ["Balance batao", "Cheeni kitni hai?", "Udhar list do", "10 kg cheeni restock karo", "Paytm QR dikhao"];

const VOICE_RECORDING = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
  numberOfChannels: 1,
};

type ChatMessage = {
  id: string;
  role: "user" | "bot";
  text: string;
  showQr?: boolean;
};

function nextId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type FabPoint = { x: number; y: number };

function clampFab(
  point: FabPoint,
  bounds: { width: number; height: number; top: number; bottom: number },
  size: { width: number; height: number },
): FabPoint {
  const minX = 8;
  const maxX = Math.max(minX, bounds.width - size.width - 8);
  const minY = bounds.top + 8;
  const maxY = Math.max(minY, bounds.height - size.height - bounds.bottom - 8);
  return {
    x: Math.min(maxX, Math.max(minX, point.x)),
    y: Math.min(maxY, Math.max(minY, point.y)),
  };
}

export function AssistantDock() {
  const demo = useDemo();
  const insets = useSafeAreaInsets();
  const recorder = useAudioRecorder(VOICE_RECORDING);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [listening, setListening] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: "greet", role: "bot", text: GREETING }]);
  const [remindBill, setRemindBill] = useState<UdharBill | null>(null);
  const [remindLang, setRemindLang] = useState<ReminderLanguage>("hi");
  const [fabPos, setFabPos] = useState<FabPoint | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  const fabPosRef = useRef<FabPoint | null>(null);
  const fabSizeRef = useRef({ width: 148, height: 48 });
  const dragRef = useRef({ x: 0, y: 0, moved: false });
  const openChatRef = useRef<() => void>(() => undefined);
  const boundsRef = useRef({ width: 0, height: 0, top: insets.top, bottom: insets.bottom });
  boundsRef.current.top = insets.top;
  boundsRef.current.bottom = insets.bottom;
  const fabPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        const bounds = boundsRef.current;
        const size = fabSizeRef.current;
        const origin = fabPosRef.current ?? {
          x: bounds.width - size.width - 16,
          y: bounds.height - size.height - bounds.bottom - 92,
        };
        const parked = clampFab(origin, bounds, size);
        dragRef.current = { x: parked.x, y: parked.y, moved: false };
      },
      onPanResponderMove: (_event, gesture) => {
        if (Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6) {
          dragRef.current.moved = true;
        }
        const next = clampFab(
          { x: dragRef.current.x + gesture.dx, y: dragRef.current.y + gesture.dy },
          boundsRef.current,
          fabSizeRef.current,
        );
        fabPosRef.current = next;
        setFabPos(next);
      },
      onPanResponderRelease: () => {
        if (!dragRef.current.moved) {
          openChatRef.current();
        }
      },
    }),
  ).current;
  const busyRef = useRef(false);
  const listeningRef = useRef(false);
  const finishingRef = useRef(false);
  const heardSpeechRef = useRef(false);
  const quietTicksRef = useRef(0);
  const listenTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  function remember(next: Pending | null) {
    pendingRef.current = next;
    setPending(next);
    if (next?.plan.type !== "udhar_list") {
      setRemindBill(null);
    }
  }

  function sendReminder() {
    if (!remindBill) {
      return;
    }
    if (!canRemind(remindBill)) {
      push({ role: "bot", text: `${remindBill.name} ka number WhatsApp pe nahi khulega.` });
      setRemindBill(null);
      return;
    }
    const opened = remindUdhar(remindBill, remindLang);
    if (!opened) {
      push({ role: "bot", text: `${remindBill.name} ko reminder nahi khula.` });
      return;
    }
    push({ role: "bot", text: `${remindBill.name} ko WhatsApp reminder khol diya. Wahan Send dabayein.` });
    setRemindBill(null);
  }

  function push(message: Omit<ChatMessage, "id">) {
    setMessages((current) => [...current, { ...message, id: nextId() }]);
    if (message.role === "bot") {
      void speakReply(message.text);
    }
  }

  function openChat() {
    setOpen(true);
    setMessages((current) => {
      if (current.length === 1) {
        void speakReply(GREETING);
      }
      return current;
    });
  }
  openChatRef.current = openChat;

  function closeChat() {
    setOpen(false);
    setRemindBill(null);
    void stopSpeaking();
    if (listeningRef.current) {
      void finishListening("cancel");
    }
  }

  async function submit(raw: string) {
    const text = raw.trim();
    if (!text || busyRef.current) {
      return;
    }
    setDraft("");
    push({ role: "user", text });
    const facts = buildFacts(demo);
    const decision = decide(pendingRef.current, text);

    if (decision.type === "help") {
      push({ role: "bot", text: helpText() });
      return;
    }
    if (decision.type === "cancel") {
      remember(null);
      push({ role: "bot", text: cancelText() });
      return;
    }
    if (decision.type === "clarify") {
      const current = pendingRef.current;
      const tail = current ? ` ${present(current.plan, current.corrected, facts).text}` : "";
      push({ role: "bot", text: `${decision.text}${tail}` });
      return;
    }
    if (decision.type === "repeat" && pendingRef.current) {
      const again = repeatText(pendingRef.current, facts);
      remember({ plan: again.plan, corrected: pendingRef.current.corrected });
      push({ role: "bot", text: again.text });
      return;
    }
    if (decision.type === "ask") {
      const shown = present(decision.plan, decision.corrected, facts);
      remember({ plan: shown.plan, corrected: decision.corrected });
      push({ role: "bot", text: shown.text });
      return;
    }
    if (decision.type !== "confirm") {
      return;
    }

    const plan = decision.plan;
    remember(null);
    busyRef.current = true;
    try {
      const reply = await runPlan(plan, demo, facts);
      if (plan.type === "udhar" || plan.type === "udhar_add") {
        const fresh = buildFacts(demo);
        const listed = fresh.udhar.some(
          (bill) => bill.name.toLowerCase() === plan.name.toLowerCase() && bill.amount === plan.amount,
        );
        const udhar = listed
          ? fresh.udhar
          : [
              {
                id: `new-${plan.name}`,
                name: plan.name,
                phone: plan.phone,
                item: plan.item || "Udhar",
                amount: plan.amount,
                days: 0,
              },
              ...fresh.udhar,
            ];
        const shown = present({ type: "udhar_list" }, false, { ...fresh, udhar });
        remember({ plan: shown.plan, corrected: false });
        push({ role: "bot", text: `${reply.text}\n${shown.text}` });
      } else {
        push({ role: "bot", text: reply.text, showQr: reply.showQr });
      }
    } catch {
      push({ role: "bot", text: "Ye kaam nahi ho paya. Phir se boliye." });
    } finally {
      busyRef.current = false;
    }
  }

  function stopWatching() {
    if (listenTimer.current) {
      clearInterval(listenTimer.current);
      listenTimer.current = null;
    }
  }

  function watchVoice() {
    if (!listeningRef.current) {
      return;
    }
    const status = recorder.getStatus();
    const elapsed = status.durationMillis ?? 0;
    const level = typeof status.metering === "number" ? status.metering : null;
    if (level != null && level > -50) {
      heardSpeechRef.current = true;
      quietTicksRef.current = 0;
    } else if (heardSpeechRef.current) {
      quietTicksRef.current += 1;
    }
    if (heardSpeechRef.current && quietTicksRef.current >= 4) {
      void finishListening("send");
      return;
    }
    if (elapsed > 12000) {
      void finishListening(heardSpeechRef.current ? "send" : "silent");
      return;
    }
    if (level == null && elapsed > 4000) {
      void finishListening("send");
      return;
    }
    if (level != null && !heardSpeechRef.current && elapsed > 5000) {
      void finishListening("silent");
    }
  }

  async function startListening() {
    if (busyRef.current || hearing || listeningRef.current) {
      return;
    }
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      push({
        role: "bot",
        text: "Mic ki permission chahiye. Settings mein Expo Go ko microphone allow karein.",
      });
      return;
    }
    try {
      await stopSpeaking();
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
        interruptionMode: "doNotMix",
        shouldRouteThroughEarpiece: false,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      heardSpeechRef.current = false;
      quietTicksRef.current = 0;
      listeningRef.current = true;
      setListening(true);
      stopWatching();
      listenTimer.current = setInterval(watchVoice, 250);
    } catch {
      listeningRef.current = false;
      setListening(false);
      push({ role: "bot", text: "Mic shuru nahi hua. Likh kar bataiye." });
    }
  }

  async function finishListening(reason: "send" | "cancel" | "silent") {
    if (finishingRef.current || (!listeningRef.current && !recorder.isRecording)) {
      return;
    }
    finishingRef.current = true;
    listeningRef.current = false;
    setListening(false);
    stopWatching();
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const uri = recorder.getStatus().url || recorder.uri;
      if (reason === "cancel") {
        return;
      }
      if (reason === "silent" || !uri) {
        push({ role: "bot", text: "Awaz nahi sunai di. Mic ke paas boliye." });
        return;
      }
      setHearing(true);
      try {
        const text = await transcribeSpeech(uri);
        if (!text) {
          push({ role: "bot", text: "Awaz saaf nahi aayi. Mic ke paas boliye." });
          return;
        }
        await submit(text);
      } catch (error) {
        const offline = error instanceof ApiError && error.status === 0;
        const missed = error instanceof ApiError && error.status === 422;
        push({
          role: "bot",
          text: offline
            ? "Awaz server tak nahi pahunchi. Phir se boliye."
            : missed
              ? "Awaz saaf nahi aayi. Mic ke paas boliye."
              : "Awaz samajh nahi aayi. Phir se boliye, ya likh dijiye.",
        });
      } finally {
        setHearing(false);
      }
    } catch {
      push({ role: "bot", text: "Awaz record nahi hui. Phir se boliye." });
    } finally {
      finishingRef.current = false;
    }
  }

  function customerBill(row: { id: string; name: string; phone: string; item: string; amount: string; days: number }): UdharBill {
    return (
      demo.udharBills.find((bill) => bill.id === row.id) ??
      demo.udharBills.find((bill) => bill.name === row.name && bill.amount === row.amount) ?? {
        id: row.id,
        name: row.name,
        phone: row.phone,
        item: row.item,
        amount: row.amount,
        days: row.days,
      }
    );
  }

  function renderChoices() {
    const facts = buildFacts(demo);
    const choices = pending?.plan.type === "restock" ? restockChoices(pending.plan, facts) : [];
    if (choices.length > 0) {
      return (
        <ScrollView style={styles.vendorScroll} contentContainerStyle={styles.vendorList} keyboardShouldPersistTaps="handled">
          {choices.map((choice) => (
            <Pressable key={choice.say + choice.label} style={styles.vendorRow} onPress={() => void submit(choice.say)}>
              <Text style={styles.vendorText}>{choice.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      );
    }
    if (pending?.plan.type === "udhar_list") {
      if (remindBill) {
        return (
          <View style={styles.remindBox}>
            <Text style={styles.remindTitle}>WhatsApp reminder</Text>
            <Text style={styles.remindSub}>
              {remindBill.name} · {rupee(remindBill.amount)}
            </Text>
            <View style={styles.langRow}>
              <Pressable
                style={[styles.noButton, remindLang === "hi" && styles.langOn]}
                onPress={() => setRemindLang("hi")}
              >
                <Text style={[styles.noText, remindLang === "hi" && styles.langOnText]}>हिंदी</Text>
              </Pressable>
              <Pressable
                style={[styles.noButton, remindLang === "en" && styles.langOn]}
                onPress={() => setRemindLang("en")}
              >
                <Text style={[styles.noText, remindLang === "en" && styles.langOnText]}>English</Text>
              </Pressable>
            </View>
            <Pressable style={styles.remindSend} onPress={sendReminder}>
              <Text style={styles.yesText}>WhatsApp pe bhejo</Text>
            </Pressable>
            <Pressable style={[styles.noButton, styles.backButton]} onPress={() => setRemindBill(null)}>
              <Text style={styles.noText}>Wapas list</Text>
            </Pressable>
          </View>
        );
      }
      return (
        <ScrollView style={styles.vendorScroll} contentContainerStyle={styles.vendorList} keyboardShouldPersistTaps="handled">
          {facts.udhar.map((bill) => (
            <Pressable key={bill.id} style={styles.vendorRow} onPress={() => setRemindBill(customerBill(bill))}>
              <Text style={styles.vendorText}>
                {bill.name} · {rupee(bill.amount)}
              </Text>
              <Text style={styles.remindHint}>{bill.item || "Udhar"} · Reminder</Text>
            </Pressable>
          ))}
          <Pressable style={styles.addCustomer} onPress={() => void submit("naya customer add karo")}>
            <Text style={styles.yesText}>Naya customer</Text>
          </Pressable>
        </ScrollView>
      );
    }
    if (pending?.plan.type === "udhar_add") {
      const stage = udharAddStage(pending.plan);
      if (stage === "confirm") {
        return (
          <View style={styles.choiceRow}>
            <Pressable style={styles.noButton} onPress={() => void submit("nahi")}>
              <Text style={styles.noText}>Nahi</Text>
            </Pressable>
            <Pressable style={styles.yesButton} onPress={() => void submit("haan")}>
              <Text style={styles.yesText}>Haan, karo</Text>
            </Pressable>
          </View>
        );
      }
      return (
        <View style={styles.choiceRow}>
          {stage === "phone" || stage === "item" ? (
            <Pressable style={styles.noButton} onPress={() => void submit("nahi")}>
              <Text style={styles.noText}>Skip</Text>
            </Pressable>
          ) : null}
          <Pressable style={styles.noButton} onPress={() => void submit("mat karo")}>
            <Text style={styles.noText}>Cancel</Text>
          </Pressable>
        </View>
      );
    }
    if (pending) {
      return (
        <View style={styles.choiceRow}>
          <Pressable style={styles.noButton} onPress={() => void submit("nahi")}>
            <Text style={styles.noText}>Nahi</Text>
          </Pressable>
          <Pressable style={styles.yesButton} onPress={() => void submit("haan")}>
            <Text style={styles.yesText}>Haan, karo</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={styles.chips}>
        {CHIPS.map((chip) => (
          <Pressable key={chip} style={styles.chip} onPress={() => void submit(chip)}>
            <Text style={styles.chipText}>{chip}</Text>
          </Pressable>
        ))}
      </View>
    );
  }

  function toggleMic() {
    if (listeningRef.current) {
      void finishListening("send");
      return;
    }
    void startListening();
  }

  return (
    <>
      {open ? null : (
        <View
          pointerEvents="box-none"
          style={styles.fabLayer}
          onLayout={(event) => {
            boundsRef.current = {
              width: event.nativeEvent.layout.width,
              height: event.nativeEvent.layout.height,
              top: insets.top,
              bottom: insets.bottom,
            };
          }}
        >
          <View
            accessibilityRole="button"
            accessibilityLabel="Sahayak"
            onLayout={(event) => {
              fabSizeRef.current = {
                width: event.nativeEvent.layout.width,
                height: event.nativeEvent.layout.height,
              };
            }}
            style={[styles.fab, fabPos ? { left: fabPos.x, top: fabPos.y } : { right: 16, bottom: insets.bottom + 92 }]}
            {...fabPan.panHandlers}
          >
            <Ionicons name="chatbubble-ellipses" size={20} color="#FFFFFF" />
            <Text style={styles.fabText}>Sahayak</Text>
          </View>
        </View>
      )}
      <Modal visible={open} transparent animationType="slide" onRequestClose={closeChat}>
        <KeyboardAvoidingView style={styles.avoid} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable accessibilityLabel="Close sahayak" onPress={closeChat} style={styles.dismiss} />
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.title}>Sahayak</Text>
                <Text style={styles.subtitle}>Likho ya bolo. Haan pe hi karunga</Text>
              </View>
              <Pressable accessibilityLabel="Close" onPress={closeChat} hitSlop={10}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
            <ScrollView
              ref={scrollRef}
              style={styles.thread}
              contentContainerStyle={styles.threadContent}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.map((message) => (
                <View
                  key={message.id}
                  style={[styles.bubble, message.role === "user" ? styles.userBubble : styles.botBubble]}
                >
                  <Text style={[styles.bubbleText, message.role === "user" ? styles.userText : styles.botText]}>
                    {message.text}
                  </Text>
                  {message.showQr ? (
                    <Image source={OFFER_QR} style={styles.qr} resizeMode="contain" accessibilityLabel="Paytm QR" />
                  ) : null}
                </View>
              ))}
            </ScrollView>
            {renderChoices()}
            {listening || hearing ? (
              <Text style={styles.voiceStatus}>
                {listening ? "Boliye. Aap rukenge to main samajh lunga." : "Samajh raha hoon..."}
              </Text>
            ) : null}
            <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={listening ? "Boliye..." : "Likhiye ya boliye"}
                placeholderTextColor={colors.muted}
                style={styles.input}
                editable={!listening && !hearing}
                returnKeyType="send"
                onSubmitEditing={() => void submit(draft)}
              />
              <Pressable
                accessibilityLabel={listening ? "Stop microphone" : "Speak"}
                style={[styles.mic, listening && styles.micLive, hearing && styles.sendDisabled]}
                onPress={toggleMic}
                disabled={hearing}
              >
                <Ionicons name={listening ? "stop" : "mic"} size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable
                accessibilityLabel="Send"
                style={[styles.send, !draft.trim() && styles.sendDisabled]}
                onPress={() => void submit(draft)}
              >
                <Ionicons name="send" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function buildFacts(demo: ReturnType<typeof useDemo>): ShopFacts {
  const costs: Record<string, number> = {};
  for (const item of SHELF) {
    const price = Number(item.price);
    if (price > 0) {
      costs[item.sku] = price;
    }
  }
  for (const item of demo.inventory) {
    const cost = Number(item.restock_cost_per_unit);
    if (cost > 0) {
      costs[item.sku_name] = cost;
    }
  }
  return {
    costs,
    lowNames: demo.inventory
      .filter((item) => item.alert === "RED" || item.alert === "YELLOW")
      .map((item) => item.sku_name),
    udhar: demo.udharBills.map((bill) => ({
      id: bill.id,
      name: bill.name,
      phone: bill.phone,
      item: bill.item,
      amount: bill.amount,
      days: bill.days,
    })),
    offer: demo.offer
      ? { status: demo.offer.status, principal: demo.offer.principal_amount, sku: demo.offer.sku_name }
      : null,
  };
}

async function runPlan(
  plan: Plan,
  demo: ReturnType<typeof useDemo>,
  facts: ShopFacts,
): Promise<{ text: string; showQr?: boolean }> {
  if (plan.type === "stock") {
    return { text: describeStock(plan.sku, demo.inventory) };
  }
  if (plan.type === "balance") {
    return { text: `Bank balance ${rupee(demo.bankBalance)} hai.` };
  }
  if (plan.type === "restock") {
    const quotes = quotesFor((facts.costs[plan.name] ?? 1).toFixed(2));
    const selected = quotes.find((quote) => quote.name === plan.vendorName) ?? quotes[0];
    const totalPaise = selected ? selected.unitPaise * plan.qty : Math.round((plan.totalRupees ?? 0) * 100);
    const vendorName = selected?.name ?? plan.vendorName ?? "Dadar Super Stockist";
    if (plan.payOnDelivery === false && selected) {
      await demo.confirmPaytmRestock({
        sku: plan.name,
        vendorName,
        units: plan.qty,
        unitPaise: selected.unitPaise,
        totalPaise,
        deliveryDate: selected.deliveryDate,
        paidWith: "Paytm",
      });
    } else {
      await demo.recordManualRestock({
        name: plan.name,
        qty: plan.qty,
        totalPaise,
        vendorName,
        payOnDelivery: true,
      });
    }
    go("Stock");
    const pay = plan.payOnDelivery === false ? "Paytm se." : "Payment delivery pe.";
    return { text: `Ho gaya. ${plan.qty} ${plan.name}, ${vendorName}. Kul ${rupee((totalPaise / 100).toFixed(2))}. ${pay}` };
  }
  if (plan.type === "udhar" || plan.type === "udhar_add") {
    demo.addUdhar({ name: plan.name, phone: plan.phone, item: plan.item, amount: plan.amount });
    go("Udhar");
    const item = plan.item ? `, ${plan.item}` : "";
    return { text: `Ho gaya. ${plan.name} udhar list mein add ho gaya. ${rupee(plan.amount)} baki hai${item}.` };
  }
  if (plan.type === "test_pay") {
    const sample = demo.recordTestPaytm();
    go("PaytmToday");
    return {
      text: `Ho gaya. ${sample.payer} ka ${rupee(sample.amount.toFixed(2))} test payment bank mein add ho gaya.`,
    };
  }
  if (plan.type === "show_qr") {
    return { text: "Paytm app se pay karke offer redeem karein.", showQr: true };
  }
  if (plan.type === "open") {
    go(plan.screen);
    return { text: `${screenLabel(plan.screen)} khol diya.` };
  }
  if (!demo.offer || demo.offer.status !== "PENDING") {
    go("Credit");
    return { text: "Loan offer taiyar nahi hai. Credit screen khol di." };
  }
  const amount = rupee(demo.offer.principal_amount);
  const sku = demo.offer.sku_name;
  await demo.acceptLoan();
  go("Credit");
  return { text: `Ho gaya. ${sku} ka ${amount} loan accept kar diya.` };
}

function describeStock(sku: string | null, inventory: ForecastItem[]): string {
  if (sku) {
    const item = inventory.find((row) => row.sku_name.toLowerCase() === sku.toLowerCase());
    if (!item) {
      return `${sku} list mein nahi hai.`;
    }
    return stockLine(item);
  }
  const low = inventory.filter((row) => row.alert === "RED" || row.alert === "YELLOW").slice(0, 5);
  if (!low.length) {
    return "Sab samaan theek hai. Koi cheez kam nahi hai.";
  }
  return low.map(stockLine).join("\n");
}

function stockLine(item: ForecastItem): string {
  const unit = shelfFor(item.sku_name)?.unit ?? "unit";
  const left = Number(item.estimated_units_remaining);
  const qty = Number.isFinite(left) ? (left % 1 === 0 ? String(left) : left.toFixed(1)) : item.estimated_units_remaining;
  const warn = item.alert === "RED" ? " Bahut kam hai." : item.alert === "YELLOW" ? " Jaldi khatam hoga." : "";
  return `${item.sku_name}: ${qty} ${unit} bacha hai.${warn}`;
}

function go(screen: OpenScreen) {
  if (!navigationRef.isReady()) {
    return;
  }
  if (screen === "Home" || screen === "Stock" || screen === "Credit" || screen === "Offer" || screen === "Profile") {
    navigationRef.navigate("MerchantTabs", { screen });
    return;
  }
  navigationRef.navigate(screen);
}

const styles = StyleSheet.create({
  fabLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  fab: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.navy,
    borderRadius: 28,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  fabText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  avoid: {
    flex: 1,
    justifyContent: "flex-end",
  },
  dismiss: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  sheet: {
    maxHeight: "88%",
    height: "88%",
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.navy,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: "#BFDBFE",
    fontSize: 12,
    marginTop: 2,
  },
  thread: {
    flex: 1,
    backgroundColor: colors.chat,
  },
  threadContent: {
    padding: 14,
    gap: 8,
  },
  bubble: {
    maxWidth: "86%",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 4,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: colors.bubble,
    borderTopRightRadius: 4,
  },
  bubbleText: {
    fontSize: 16,
    lineHeight: 22,
  },
  botText: {
    color: colors.ink,
  },
  userText: {
    color: colors.ink,
  },
  qr: {
    width: 220,
    height: 280,
    marginTop: 8,
    backgroundColor: "#FFFFFF",
  },
  choiceRow: {
    flexGrow: 0,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.card,
  },
  vendorScroll: {
    flexGrow: 0,
    maxHeight: 220,
    backgroundColor: colors.card,
  },
  vendorList: {
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
  },
  vendorRow: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "#F4F7FB",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  vendorText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  remindHint: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  addCustomer: {
    borderRadius: 12,
    backgroundColor: colors.navy,
    paddingVertical: 12,
    alignItems: "center",
  },
  remindBox: {
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.card,
  },
  remindTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  remindSub: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  remindSend: {
    borderRadius: 12,
    backgroundColor: "#22C55E",
    paddingVertical: 12,
    alignItems: "center",
  },
  langRow: {
    flexDirection: "row",
    gap: 10,
  },
  backButton: {
    flexGrow: 0,
    flex: 0,
  },
  langOn: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  langOnText: {
    color: "#FFFFFF",
  },
  noButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 12,
    alignItems: "center",
  },
  yesButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: colors.navy,
    paddingVertical: 12,
    alignItems: "center",
  },
  noText: {
    color: colors.ink,
    fontWeight: "800",
    fontSize: 16,
  },
  yesText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 16,
  },
  chips: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.card,
  },
  chip: {
    borderRadius: 18,
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    color: colors.navy,
    fontWeight: "700",
    fontSize: 13,
  },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: colors.card,
  },
  input: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: "#FFFFFF",
  },
  voiceStatus: {
    flexGrow: 0,
    color: colors.red,
    fontSize: 13,
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: colors.card,
  },
  mic: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  micLive: {
    backgroundColor: colors.red,
  },
  send: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.paytm,
    alignItems: "center",
    justifyContent: "center",
  },
  sendDisabled: {
    opacity: 0.45,
  },
});

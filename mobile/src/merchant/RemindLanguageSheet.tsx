import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { colors, rupee } from "../theme";
import {
  canRemind,
  PAYTM_QR,
  phoneLabel,
  reminderText,
  remindUdhar,
  type ReminderLanguage,
  type UdharBill,
} from "../udhar";

export function RemindLanguageSheet({
  bill,
  onClose,
  onSent,
}: {
  bill: UdharBill | null;
  onClose: () => void;
  onSent: (bill: UdharBill) => void;
}) {
  const { height } = useWindowDimensions();
  const [language, setLanguage] = useState<ReminderLanguage>("en");
  const usable = bill ? canRemind(bill) : false;

  useEffect(() => {
    if (!bill) {
      return;
    }
    setLanguage("en");
  }, [bill?.id]);

  function send() {
    if (!bill || !usable) {
      return;
    }
    const opened = remindUdhar(bill, language);
    if (!opened) {
      return;
    }
    onSent(bill);
  }

  return (
    <Modal visible={bill !== null} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { maxHeight: height * 0.9 }]} onPress={() => undefined}>
          <View style={styles.head}>
            <View style={styles.headCopy}>
              <Text style={styles.title}>WhatsApp reminder</Text>
              {bill ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {bill.name} · {rupee(bill.amount)}
                </Text>
              ) : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
              <Ionicons name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <View style={styles.qrCard}>
              <Image source={PAYTM_QR} style={styles.qr} resizeMode="contain" fadeDuration={0} />
            </View>
            <Text style={styles.qrHint}>
              {bill
                ? `Opens WhatsApp on +91 ${phoneLabel(bill.phone)} with this message. Tap Send there.`
                : "Opens WhatsApp with this message."}
            </Text>

            {usable ? (
              <>
                <View style={styles.langs}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: language === "en" }}
                    onPress={() => setLanguage("en")}
                    style={[styles.lang, language === "en" && styles.langOn]}
                  >
                    <Text style={[styles.langText, language === "en" && styles.langTextOn]}>English</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: language === "hi" }}
                    onPress={() => setLanguage("hi")}
                    style={[styles.lang, language === "hi" && styles.langOn]}
                  >
                    <Text style={[styles.langText, language === "hi" && styles.langTextOn]}>हिंदी</Text>
                  </Pressable>
                </View>
                <View style={styles.preview}>
                  <Text style={styles.previewText}>{bill ? reminderText(bill, language) : ""}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    bill
                      ? language === "hi"
                        ? `${bill.name} को हिंदी में WhatsApp करें`
                        : `Send the English reminder to ${bill.name} on WhatsApp`
                      : "Send on WhatsApp"
                  }
                  onPress={send}
                  style={styles.send}
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                  <View>
                    <Text style={styles.sendText}>{bill ? `Send to ${bill.name}` : "Send on WhatsApp"}</Text>
                    {bill ? <Text style={styles.sendPhone}>+91 {phoneLabel(bill.phone)}</Text> : null}
                  </View>
                </Pressable>
              </>
            ) : (
              <Text style={styles.error}>This number cannot open WhatsApp.</Text>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  headCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    gap: 12,
    paddingBottom: 8,
  },
  qrCard: {
    alignSelf: "center",
    width: 168,
    height: 250,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
  qr: {
    width: "100%",
    height: "100%",
  },
  qrHint: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  langs: {
    flexDirection: "row",
    backgroundColor: colors.bg,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  lang: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  langOn: {
    backgroundColor: colors.navy,
  },
  langText: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: "800",
  },
  langTextOn: {
    color: "#FFFFFF",
  },
  preview: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  previewText: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  send: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#22C55E",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  sendText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  sendPhone: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  error: {
    color: colors.red,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
});

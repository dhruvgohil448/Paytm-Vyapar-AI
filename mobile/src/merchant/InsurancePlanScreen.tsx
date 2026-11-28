import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { insurancePlan } from "../insurance";
import type { MerchantStackParamList } from "../navigation";
import { cardShadow, colors } from "../theme";
import { BackButton, PageTitle, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "InsurancePlan">;

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={[styles.block, cardShadow]}>
      <Text style={styles.blockTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function InsurancePlanScreen({ navigation, route }: Props) {
  const plan = insurancePlan(route.params.planId);

  if (!plan) {
    return (
      <ScreenScroll>
        <BackButton onPress={() => navigation.goBack()} />
        <PageTitle title="Plan unavailable" detail="This Paytm plan is not on the list." />
      </ScreenScroll>
    );
  }

  const health = plan.kind === "health";

  return (
    <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <BackButton onPress={() => navigation.goBack()} onDark />
        <View style={styles.heroMark}>
          <Ionicons name={health ? "medkit" : "shield-checkmark"} size={26} color={colors.navy} />
        </View>
        <Text style={styles.heroKind}>{health ? "For you" : "For the shop"}</Text>
        <Text style={styles.heroTitle}>{plan.name}</Text>
        <Text style={styles.heroSummary}>{plan.summary}</Text>
        <View style={styles.heroSplit}>
          <View style={styles.heroCell}>
            <Text style={styles.heroLabel}>You pay</Text>
            <Text style={styles.heroValue}>{plan.priceLabel}</Text>
          </View>
          <View style={styles.heroRule} />
          <View style={styles.heroCell}>
            <Text style={styles.heroLabel}>You can get</Text>
            <Text style={styles.heroValue}>{plan.claimShort}</Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <Block title="What you pay">
          <Text style={styles.lead}>{plan.priceLabel}</Text>
          <Text style={styles.copy}>{plan.priceNote}</Text>
        </Block>

        <Block title="What you can get">
          <Text style={styles.lead}>{plan.claimLabel}</Text>
          {plan.payouts.map((payout) => (
            <View key={payout.label} style={styles.payout}>
              <Text style={styles.payoutLabel}>{payout.label}</Text>
              <Text style={styles.payoutAmount}>{payout.amount}</Text>
            </View>
          ))}
        </Block>

        <Block title="Damage it covers">
          {plan.covered.map((line) => (
            <View key={line} style={styles.row}>
              <View style={styles.yes}>
                <Ionicons name="checkmark" size={14} color={colors.green} />
              </View>
              <Text style={styles.copy}>{line}</Text>
            </View>
          ))}
        </Block>

        <Block title="What it does not pay">
          {plan.notCovered.map((line) => (
            <View key={line} style={styles.row}>
              <View style={styles.no}>
                <Ionicons name="close" size={14} color={colors.red} />
              </View>
              <Text style={styles.copy}>{line}</Text>
            </View>
          ))}
        </Block>

        <Block title="How to get it">
          {plan.steps.map((line, index) => (
            <View key={line} style={styles.row}>
              <View style={styles.step}>
                <Text style={styles.stepNo}>{index + 1}</Text>
              </View>
              <Text style={styles.copy}>{line}</Text>
            </View>
          ))}
        </Block>

        <Block title="Papers to keep ready">
          {plan.papers.map((line) => (
            <View key={line} style={styles.row}>
              <View style={styles.paper}>
                <Ionicons name="document-text" size={14} color={colors.navy} />
              </View>
              <Text style={styles.copy}>{line}</Text>
            </View>
          ))}
        </Block>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingBottom: 28,
  },
  hero: {
    backgroundColor: colors.navy,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    gap: 8,
  },
  heroMark: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.paytm,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  heroKind: {
    color: colors.paytm,
    fontSize: 13,
    fontWeight: "800",
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  heroSummary: {
    color: "#D9E2EC",
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  heroSplit: {
    flexDirection: "row",
    marginTop: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  heroCell: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 4,
  },
  heroRule: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  heroLabel: {
    color: "#9FB3C8",
    fontSize: 11,
    fontWeight: "800",
  },
  heroValue: {
    color: "#FFFFFF",
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "800",
  },
  body: {
    padding: 16,
    gap: 14,
  },
  block: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 12,
  },
  blockTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  lead: {
    color: colors.navy,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
  },
  copy: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  payout: {
    gap: 2,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  payoutLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  payoutAmount: {
    color: colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  yes: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.greenBg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  no: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.redBg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  step: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNo: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  paper: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
});

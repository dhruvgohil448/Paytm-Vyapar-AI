import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { INSURANCE_PLANS, type InsurancePlan } from "../insurance";
import type { MerchantStackParamList } from "../navigation";
import { cardShadow, colors } from "../theme";
import { BackButton, PageTitle, ScreenScroll } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "InsurancePlans">;

function PlanMark({ kind }: { kind: InsurancePlan["kind"] }) {
  const health = kind === "health";
  return (
    <View style={[styles.mark, health ? styles.markHealth : styles.markShop]}>
      <Ionicons name={health ? "medkit" : "storefront"} size={20} color={health ? colors.navy : "#FFFFFF"} />
    </View>
  );
}

export function InsurancePlansScreen({ navigation }: Props) {
  return (
    <ScreenScroll>
      <BackButton onPress={() => navigation.goBack()} />
      <PageTitle title="Paytm insurance" detail="Compare what you pay with what the shop can claim." />
      {INSURANCE_PLANS.map((plan) => (
        <Pressable
          key={plan.id}
          style={({ pressed }) => [styles.card, cardShadow, pressed && styles.cardPressed]}
          onPress={() => navigation.navigate("InsurancePlan", { planId: plan.id })}
        >
          <View style={styles.head}>
            <PlanMark kind={plan.kind} />
            <View style={styles.headCopy}>
              <Text style={styles.kind}>{plan.kind === "health" ? "For you" : "For the shop"}</Text>
              <Text style={styles.name}>{plan.name}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
          <Text style={styles.summary}>{plan.summary}</Text>
          <View style={styles.split}>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}>You pay</Text>
              <Text style={styles.cellValue}>{plan.priceLabel}</Text>
            </View>
            <View style={styles.rule} />
            <View style={styles.cell}>
              <Text style={styles.cellLabel}>You can get</Text>
              <Text style={styles.cellValue}>{plan.claimShort}</Text>
            </View>
          </View>
        </Pressable>
      ))}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 12,
  },
  cardPressed: {
    opacity: 0.92,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  markHealth: {
    backgroundColor: colors.paytm,
  },
  markShop: {
    backgroundColor: colors.navy,
  },
  headCopy: {
    flex: 1,
    gap: 1,
  },
  kind: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  name: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  summary: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  split: {
    flexDirection: "row",
    backgroundColor: colors.bg,
    borderRadius: 14,
    overflow: "hidden",
  },
  cell: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 3,
  },
  rule: {
    width: 1,
    backgroundColor: colors.line,
  },
  cellLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800",
  },
  cellValue: {
    color: colors.ink,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "800",
  },
});

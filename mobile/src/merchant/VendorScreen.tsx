import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { MerchantStackParamList } from "../navigation";
import { colors } from "../theme";
import { WHOLESALERS } from "../vendors";
import { BackButton, PageTitle, SearchField } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "Vendors">;

/** Gradient colours paired with each vendor id for the placeholder banner. */
const VENDOR_GRADIENTS: Record<string, [string, string]> = {
  dadar:        ["#F97316", "#EA580C"],
  masjid:       ["#8B5CF6", "#7C3AED"],
  crawford:     ["#10B981", "#059669"],
  lalbaug:      ["#F59E0B", "#D97706"],
  parel:        ["#3B82F6", "#2563EB"],
  grant:        ["#EC4899", "#DB2777"],
  byculla:      ["#06B6D4", "#0891B2"],
  worli:        ["#84CC16", "#65A30D"],
  elphinstone:  ["#EF4444", "#DC2626"],
  sewri:        ["#A78BFA", "#7C3AED"],
};

function VendorBanner({
  id,
  name,
  image,
}: {
  id: string;
  name: string;
  image?: ReturnType<typeof require>;
}) {
  if (image) {
    return <Image source={image} style={styles.photo} resizeMode="cover" fadeDuration={0} />;
  }
  const [bg] = VENDOR_GRADIENTS[id] ?? ["#627D98", "#486581"];
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <View style={[styles.photo, styles.photoFallback, { backgroundColor: bg }]}>
      <Text style={styles.bannerInitials}>{initials}</Text>
    </View>
  );
}

export function VendorScreen({ navigation }: Props) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const vendors = useMemo(
    () =>
      WHOLESALERS.filter(
        (vendor) => vendor.name.toLowerCase().includes(needle) || vendor.area.toLowerCase().includes(needle),
      ),
    [needle],
  );
  return (
    <View style={styles.screen}>
      <View style={styles.sticky}>
        <BackButton onPress={() => navigation.goBack()} />
        <PageTitle title="Vendors" />
        <SearchField value={query} onChangeText={setQuery} placeholder="Search vendors" />
      </View>
      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {vendors.length === 0 ? (
        <Text style={styles.empty}>{needle ? `No vendor matches ${query.trim()}.` : "No vendors yet."}</Text>
      ) : null}
      {vendors.map((vendor) => (
        <Pressable
          key={vendor.id}
          style={styles.card}
          onPress={() => navigation.navigate("VendorProfile", { vendorId: vendor.id })}
        >
          <VendorBanner id={vendor.id} name={vendor.name} image={vendor.image} />
          <View style={styles.cardCopy}>
            <Text style={styles.vendorName} numberOfLines={1}>{vendor.name}</Text>
            <Text style={styles.vendorArea} numberOfLines={1}>{vendor.area}</Text>
            <Text style={styles.priceLabel}>
              {vendor.factor < 1
                ? `${Math.round((1 - vendor.factor) * 100)}% cheaper`
                : vendor.factor === 1
                ? "Market rate"
                : `${Math.round((vendor.factor - 1) * 100)}% costlier`}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.navy} />
        </Pressable>
      ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sticky: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    backgroundColor: colors.bg,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 12,
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: "#E2E8F0",
  },
  photoFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  bannerInitials: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
  },
  cardCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  vendorName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  vendorArea: {
    color: colors.muted,
    fontSize: 13,
  },
  priceBadge: {
    backgroundColor: colors.bg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  priceLabel: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: "800",
  },
});

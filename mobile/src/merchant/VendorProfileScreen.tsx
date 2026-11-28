import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { moneyFromPaise } from "../catalog";
import type { MerchantStackParamList } from "../navigation";
import { colors, rupee } from "../theme";
import { WHOLESALERS, pricedItems } from "../vendors";
import { BackButton } from "../ui";

type Props = NativeStackScreenProps<MerchantStackParamList, "VendorProfile">;

function rateLabel(factor: number): string {
  if (factor < 1) {
    return `${Math.round((1 - factor) * 100)}% cheaper`;
  }
  if (factor === 1) {
    return "Market rate";
  }
  return `${Math.round((factor - 1) * 100)}% costlier`;
}

export function VendorProfileScreen({ navigation, route }: Props) {
  const vendor = WHOLESALERS.find((item) => item.id === route.params.vendorId);
  if (!vendor) {
    return null;
  }
  const items = pricedItems(vendor.factor);

  return (
    <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <BackButton onPress={() => navigation.goBack()} onDark />
        <View style={styles.identity}>
          <View style={styles.photo}>
            {vendor.image ? (
              <Image source={vendor.image} style={styles.photoImage} resizeMode="cover" fadeDuration={0} />
            ) : (
              <Text style={styles.initials}>
                {vendor.name
                  .split(" ")
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join("")}
              </Text>
            )}
          </View>
          <View style={styles.identityText}>
            <Text style={styles.shop}>{vendor.name}</Text>
            <Text style={styles.place}>{vendor.area}</Text>
            <Text style={styles.rate}>{rateLabel(vendor.factor)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.section}>Products</Text>
        <View style={styles.grid}>
          {items.map((item) => (
            <Pressable key={item.sku} style={styles.cell} onPress={() => navigation.navigate("Product", { sku: item.sku })}>
              <View style={styles.imageBox}>
                {item.image ? (
                  <Image source={item.image} style={styles.productImage} resizeMode="cover" />
                ) : (
                  <Text style={styles.productEmoji}>{item.emoji}</Text>
                )}
              </View>
              <View style={styles.cellBody}>
                <Text style={styles.skuName} numberOfLines={1}>
                  {item.sku}
                </Text>
                <Text style={styles.skuPrice}>{rupee(moneyFromPaise(item.unitPaise))}</Text>
                <Text style={styles.skuUnit}>per {item.unit}</Text>
              </View>
            </Pressable>
          ))}
        </View>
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
    gap: 16,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  photo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: colors.paytm,
    alignItems: "center",
    justifyContent: "center",
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  initials: {
    color: colors.navy,
    fontWeight: "800",
    fontSize: 22,
  },
  identityText: {
    flex: 1,
    gap: 3,
  },
  shop: {
    color: "#FFFFFF",
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "800",
  },
  place: {
    color: "#D9E2EC",
    fontSize: 15,
    fontWeight: "600",
  },
  rate: {
    color: colors.paytm,
    fontSize: 15,
    fontWeight: "800",
  },
  body: {
    padding: 16,
    gap: 12,
  },
  section: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  cell: {
    width: "48%",
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden",
  },
  imageBox: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "#F4F6FA",
    alignItems: "center",
    justifyContent: "center",
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  productEmoji: {
    fontSize: 52,
  },
  cellBody: {
    padding: 10,
    gap: 2,
  },
  skuName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  skuPrice: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: "900",
  },
  skuUnit: {
    color: colors.muted,
    fontSize: 11,
  },
});

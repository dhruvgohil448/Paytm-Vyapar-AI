import { Ionicons } from "@expo/vector-icons";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AssistantDock } from "./src/assistant/AssistantDock";
import { ConnectionScreen } from "./src/ConnectionScreen";
import { DemoProvider, useDemo } from "./src/DemoContext";
import { AddStockScreen } from "./src/merchant/AddStockScreen";
import { CreditScreen } from "./src/merchant/CreditScreen";
import { HomeScreen } from "./src/merchant/HomeScreen";
import { OfferScreen } from "./src/merchant/OfferScreen";
import { ProductCategoriesScreen } from "./src/merchant/ProductCategoriesScreen";
import { ProductScreen } from "./src/merchant/ProductScreen";
import { StockScreen } from "./src/merchant/StockScreen";
import { VendorScreen } from "./src/merchant/VendorScreen";
import { VendorProfileScreen } from "./src/merchant/VendorProfileScreen";
import { VendorProductsScreen } from "./src/merchant/VendorProductsScreen";
import { PaytmTodayScreen } from "./src/merchant/PaytmTodayScreen";
import { UdharScreen } from "./src/merchant/UdharScreen";
import { VendorDuesScreen } from "./src/merchant/VendorDuesScreen";
import { InsurancePlanScreen } from "./src/merchant/InsurancePlanScreen";
import { InsurancePlansScreen } from "./src/merchant/InsurancePlansScreen";
import { ProfileScreen } from "./src/merchant/ProfileScreen";
import { navigationRef, type MerchantStackParamList, type MerchantTabParamList } from "./src/navigation";
import { Shell } from "./src/Shell";

const MerchantTabs = createBottomTabNavigator<MerchantTabParamList>();
const MerchantStack = createNativeStackNavigator<MerchantStackParamList>();

const tabOptions = {
  headerShown: false,
  tabBarActiveTintColor: "#002E6E",
  tabBarInactiveTintColor: "#94A3B8",
  tabBarLabelStyle: { fontSize: 12, fontWeight: "700" as const },
  tabBarStyle: {
    backgroundColor: "#FFFFFF",
    borderTopColor: "#E2E8F0",
    borderTopWidth: 1,
  },
};

function icon(name: keyof typeof Ionicons.glyphMap) {
  return ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <View style={{ alignItems: "center" }}>
      <View
        style={{
          height: 3,
          width: 22,
          borderRadius: 2,
          marginBottom: 4,
          backgroundColor: focused ? "#00BAF2" : "transparent",
        }}
      />
      <Ionicons name={name} color={color} size={size} />
    </View>
  );
}

function MerchantNavigator() {
  return (
    <MerchantStack.Navigator screenOptions={{ headerShown: false }}>
      <MerchantStack.Screen name="MerchantTabs" component={MerchantTabScreen} />
      <MerchantStack.Screen name="AddStock" component={AddStockScreen} />
      <MerchantStack.Screen name="ProductCategories" component={ProductCategoriesScreen} />
      <MerchantStack.Screen name="Product" component={ProductScreen} />
      <MerchantStack.Screen name="Vendors" component={VendorScreen} />
      <MerchantStack.Screen name="VendorProfile" component={VendorProfileScreen} />
      <MerchantStack.Screen name="VendorProducts" component={VendorProductsScreen} />
      <MerchantStack.Screen name="PaytmToday" component={PaytmTodayScreen} />
      <MerchantStack.Screen name="VendorDues" component={VendorDuesScreen} />
      <MerchantStack.Screen name="Udhar" component={UdharScreen} />
      <MerchantStack.Screen name="InsurancePlans" component={InsurancePlansScreen} />
      <MerchantStack.Screen name="InsurancePlan" component={InsurancePlanScreen} />
    </MerchantStack.Navigator>
  );
}

function MerchantTabScreen() {
  return (
    <MerchantTabs.Navigator screenOptions={tabOptions}>
      <MerchantTabs.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: icon("home") }} />
      <MerchantTabs.Screen name="Stock" component={StockScreen} options={{ tabBarIcon: icon("cube") }} />
      <MerchantTabs.Screen name="Credit" component={CreditScreen} options={{ tabBarIcon: icon("card") }} />
      <MerchantTabs.Screen name="Offer" component={OfferScreen} options={{ tabBarIcon: icon("megaphone") }} />
      <MerchantTabs.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: icon("person") }} />
    </MerchantTabs.Navigator>
  );
}

function Shop() {
  const demo = useDemo();
  if (!demo.online) {
    return <ConnectionScreen />;
  }
  return (
    <View style={{ flex: 1 }}>
      <Shell>
        <MerchantNavigator />
      </Shell>
      <AssistantDock />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <DemoProvider>
        <NavigationContainer ref={navigationRef}>
          <StatusBar style="dark" />
          <Shop />
        </NavigationContainer>
      </DemoProvider>
    </SafeAreaProvider>
  );
}

import { createNavigationContainerRef, type NavigatorScreenParams } from "@react-navigation/native";

export type MerchantTabParamList = {
  Home: undefined;
  Stock: undefined;
  Credit: undefined;
  Offer: undefined;
  Profile: undefined;
};

export type MerchantStackParamList = {
  MerchantTabs: NavigatorScreenParams<MerchantTabParamList> | undefined;
  Product: { sku: string; correct?: boolean };
  Vendors: undefined;
  VendorProfile: { vendorId: string };
  VendorProducts: { vendorId: string };
};

export const navigationRef = createNavigationContainerRef<MerchantStackParamList>();

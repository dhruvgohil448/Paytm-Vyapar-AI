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
  ProductCategories: { sku: string; correct?: boolean };
  Product: { sku: string; categoryId?: string; categoryName?: string; correct?: boolean };
  Vendors: undefined;
  VendorProfile: { vendorId: string };
  VendorProducts: { vendorId: string };
  AddStock: undefined;
  PaytmToday: undefined;
  VendorDues: undefined;
  Udhar: undefined;
  InsurancePlans: undefined;
  InsurancePlan: { planId: string };
};

export const navigationRef = createNavigationContainerRef<MerchantStackParamList>();

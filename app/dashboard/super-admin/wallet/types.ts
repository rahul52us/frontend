export interface WalletConfigState {
  referralEnabled: boolean;
  referralRewardRupees: number;
  minOrderForReferral: number;
  cashbackEnabled: boolean;
  cashbackRatePercent: number;
  maxCashbackPerOrder: number;
  minOrderForCashback: number;
  cashbackScope: "all" | "selected";
  walletRedemptionEnabled: boolean;
}

export const DEFAULT_WALLET_CONFIG: WalletConfigState = {
  referralEnabled: true,
  referralRewardRupees: 50,
  minOrderForReferral: 300,
  cashbackEnabled: true,
  cashbackRatePercent: 2,
  maxCashbackPerOrder: 100,
  minOrderForCashback: 50,
  cashbackScope: "all",
  walletRedemptionEnabled: true,
};

export interface CashbackShopItem {
  _id: string;
  name: string;
  companyCode?: string;
  city?: string;
  enabled: boolean;
}

export interface ReferralAuditRow {
  id: string;
  friend: {
    id: string;
    name: string;
    phone: string;
    isActive: boolean;
    joinedAt?: string;
  };
  referrer: {
    id: string;
    name: string;
    phone: string;
    referralCode: string;
  } | null;
  status: "rewarded" | "pending" | "unverified";
  buyerBonus: number;
  referrerBonus: number;
  totalBonus: number;
  orderNumber: string | null;
  rewardedAt: string | null;
}

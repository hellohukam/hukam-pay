export type KYCStatus = 'unverified' | 'submitted' | 'verified' | 'rejected';
export type TransactionType = 'topup' | 'payment' | 'refund';
export type TransactionStatus = 'pending' | 'processing' | 'success' | 'failed';
export type QRNetwork = 'raast' | 'jazzcash' | 'easypaisa' | 'unknown';
export type PaymentMethod = 'apple_pay' | 'google_pay' | 'card' | 'wallet';
export type UserRole = 'user' | 'admin';
export type KYCDocType = 'passport_front' | 'passport_back' | 'selfie' | 'id_front' | 'id_back';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  passport_number: string | null;
  nationality: string | null;
  date_of_birth: string | null;
  pkr_balance: number;
  usd_equivalent: number;
  kyc_status: KYCStatus;
  kyc_submitted_at: string | null;
  kyc_reviewed_at: string | null;
  kyc_rejection_reason: string | null;
  sumsub_applicant_id: string | null;
  role: UserRole;
  total_topups_usd: number;
  total_fees_paid_usd: number;
  total_spent_pkr: number;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  status: TransactionStatus;
  intl_amount_usd: number | null;
  platform_fee_usd: number | null;
  net_amount_usd: number | null;
  exchange_rate: number | null;
  pkr_amount: number;
  payment_method: PaymentMethod | null;
  gateway_reference: string | null;
  gateway_response: Record<string, unknown> | null;
  merchant_name: string | null;
  merchant_iban: string | null;
  merchant_raast_id: string | null;
  merchant_phone: string | null;
  qr_network: QRNetwork | null;
  qr_raw_data: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface KYCDocument {
  id: string;
  user_id: string;
  doc_type: KYCDocType;
  storage_path: string;
  file_size: number | null;
  mime_type: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface ParsedQRCode {
  network: QRNetwork;
  merchantName: string;
  merchantIban: string | null;
  raastId: string | null;
  phoneNumber: string | null;
  amount: number | null;
  currency: string;
  rawData: string;
}

export interface FeeCalculation {
  amountPaid: number;
  platformFee: number;
  netAmount: number;
  exchangeRate: number;
  pkrCredited: number;
  feePercentage: number;
}

export interface ExchangeRate {
  usd_to_pkr: number;
  gbp_to_pkr: number;
  eur_to_pkr: number;
  fetched_at: string;
}

export interface PlatformLedgerEntry {
  id: string;
  transaction_id: string | null;
  user_id: string | null;
  fee_usd: number;
  intl_amount_usd: number;
  exchange_rate: number | null;
  pkr_credited: number | null;
  created_at: string;
}

export interface TopUpRequest {
  amount_usd: number;
  payment_method: PaymentMethod;
}

export interface TopUpResponse {
  success: boolean;
  pkr_credited: number;
  new_balance: number;
  transaction_id: string;
  error?: string;
}

export interface PaymentRequest {
  pkr_amount: number;
  merchant_name: string;
  merchant_iban: string | null;
  raast_id: string | null;
  merchant_phone: string | null;
  qr_network: QRNetwork;
  qr_raw_data: string;
}

export interface PaymentResponse {
  success: boolean;
  new_balance: number;
  transaction_id: string;
  gateway_ref: string;
  error?: string;
}

export interface AdminMetrics {
  totalUsers: number;
  kycPending: number;
  totalVolumeUsd: number;
  feesCollected: number;
  transactionsToday: number;
  averageTopUp: number;
  liveExchangeRate: number;
}

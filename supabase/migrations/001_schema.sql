-- ============================================================
-- HUKAM PAY — COMPLETE DATABASE SCHEMA
-- Run in Supabase SQL Editor in order.
-- ============================================================

-- 3.1 — Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
  id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name           TEXT,
  email               TEXT UNIQUE NOT NULL,
  avatar_url          TEXT,
  passport_number     TEXT,
  nationality         TEXT,
  date_of_birth       DATE,
  pkr_balance         NUMERIC(14,2) DEFAULT 0.00,
  usd_equivalent      NUMERIC(10,2) DEFAULT 0.00,
  kyc_status          TEXT DEFAULT 'unverified'
                        CHECK (kyc_status IN ('unverified','submitted','verified','rejected')),
  kyc_submitted_at    TIMESTAMPTZ,
  kyc_reviewed_at     TIMESTAMPTZ,
  kyc_rejection_reason TEXT,
  sumsub_applicant_id TEXT,
  role                TEXT DEFAULT 'user' CHECK (role IN ('user','admin')),
  total_topups_usd    NUMERIC(10,2) DEFAULT 0.00,
  total_fees_paid_usd NUMERIC(10,2) DEFAULT 0.00,
  total_spent_pkr     NUMERIC(14,2) DEFAULT 0.00,
  is_suspended        BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 3.2 — Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type                TEXT NOT NULL CHECK (type IN ('topup','payment','refund')),
  status              TEXT DEFAULT 'pending'
                        CHECK (status IN ('pending','processing','success','failed')),
  intl_amount_usd     NUMERIC(10,2),
  platform_fee_usd    NUMERIC(10,2),
  net_amount_usd      NUMERIC(10,2),
  exchange_rate       NUMERIC(10,4),
  pkr_amount          NUMERIC(14,2) NOT NULL,
  payment_method      TEXT CHECK (payment_method IN ('apple_pay','google_pay','card','wallet')),
  gateway_reference   TEXT,
  gateway_response    JSONB,
  merchant_name       TEXT,
  merchant_iban       TEXT,
  merchant_raast_id   TEXT,
  merchant_phone      TEXT,
  qr_network          TEXT CHECK (qr_network IN ('raast','jazzcash','easypaisa','unknown')),
  qr_raw_data         TEXT,
  failure_reason      TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions"
  ON transactions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all transactions"
  ON transactions FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 3.3 — KYC Documents Table
CREATE TABLE IF NOT EXISTS kyc_documents (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  doc_type            TEXT NOT NULL
                        CHECK (doc_type IN ('passport_front','passport_back','selfie','id_front','id_back')),
  storage_path        TEXT NOT NULL,
  file_size           INTEGER,
  mime_type           TEXT,
  is_verified         BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own KYC docs"
  ON kyc_documents FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own KYC docs"
  ON kyc_documents FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all KYC docs"
  ON kyc_documents FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 3.4 — Platform Ledger Table
CREATE TABLE IF NOT EXISTS platform_ledger (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id      UUID REFERENCES transactions(id),
  user_id             UUID REFERENCES profiles(id),
  fee_usd             NUMERIC(10,2) NOT NULL,
  intl_amount_usd     NUMERIC(10,2) NOT NULL,
  exchange_rate       NUMERIC(10,4),
  pkr_credited        NUMERIC(14,2),
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE platform_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can read ledger"
  ON platform_ledger FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 3.5 — Exchange Rate Cache Table
CREATE TABLE IF NOT EXISTS exchange_rates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usd_to_pkr  NUMERIC(10,4) NOT NULL,
  gbp_to_pkr  NUMERIC(10,4),
  eur_to_pkr  NUMERIC(10,4),
  source      TEXT DEFAULT 'openexchangerates',
  fetched_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 3.6 — Auto Profile Creation Trigger
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 3.7 — Admin RPC Functions
CREATE OR REPLACE FUNCTION approve_kyc(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET kyc_status = 'verified',
      kyc_reviewed_at = NOW(),
      updated_at = NOW()
  WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION reject_kyc(target_user_id UUID, reason TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET kyc_status = 'rejected',
      kyc_reviewed_at = NOW(),
      kyc_rejection_reason = reason,
      updated_at = NOW()
  WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION suspend_user(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET is_suspended = TRUE,
      updated_at = NOW()
  WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION unsuspend_user(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET is_suspended = FALSE,
      updated_at = NOW()
  WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_user_id ON kyc_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_kyc_status ON profiles(kyc_status);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_fetched_at ON exchange_rates(fetched_at DESC);
CREATE INDEX IF NOT EXISTS idx_platform_ledger_created_at ON platform_ledger(created_at DESC);

-- Storage bucket for KYC documents
-- Run this in Supabase Dashboard > Storage or via API:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('kyc-documents', 'kyc-documents', false);

-- Storage RLS policies (run after creating bucket):
-- CREATE POLICY "Users can upload own KYC docs"
--   ON storage.objects FOR INSERT WITH CHECK (
--     bucket_id = 'kyc-documents' AND
--     auth.uid()::text = (string_to_array(name, '/'))[1]
--   );
-- CREATE POLICY "Users can view own KYC docs"
--   ON storage.objects FOR SELECT USING (
--     bucket_id = 'kyc-documents' AND
--     auth.uid()::text = (string_to_array(name, '/'))[1]
--   );
-- CREATE POLICY "Admins can view all KYC docs"
--   ON storage.objects FOR SELECT USING (
--     bucket_id = 'kyc-documents' AND
--     EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
--   );

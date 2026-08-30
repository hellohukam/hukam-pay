import { createClient } from 'supabase';
import { serve } from 'http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authHeader = req.headers.get('Authorization');

  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Missing authorization' }), { status: 401, headers: corsHeaders });
  }

  const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let transactionId: string | null = null;

  try {
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return new Response(JSON.stringify({ error: 'Profile not found' }), { status: 404, headers: corsHeaders });
    }
    if (profile.is_suspended) {
      return new Response(JSON.stringify({ error: 'Account suspended' }), { status: 403, headers: corsHeaders });
    }
    if (profile.kyc_status !== 'verified') {
      return new Response(JSON.stringify({ error: 'KYC verification required' }), { status: 403, headers: corsHeaders });
    }

    const body = await req.json();
    const { amount_usd, payment_method } = body;

    if (!amount_usd || typeof amount_usd !== 'number' || amount_usd < 5) {
      return new Response(JSON.stringify({ error: 'Minimum top-up is $5.00' }), { status: 400, headers: corsHeaders });
    }

    // Fetch current exchange rate
    const { data: rateData, error: rateError } = await supabaseAdmin
      .from('exchange_rates')
      .select('*')
      .order('fetched_at', { ascending: false })
      .limit(1)
      .single();

    const exchangeRate = rateData?.usd_to_pkr || 278.50;

    // Calculate PKR to credit (10% fee)
    const platformFeeUsd = parseFloat((amount_usd * 0.10).toFixed(2));
    const netAmountUsd = parseFloat((amount_usd - platformFeeUsd).toFixed(2));
    const pkrCredited = parseFloat((netAmountUsd * exchangeRate).toFixed(2));

    const { data: txn, error: txnError } = await supabaseAdmin
      .from('transactions')
      .insert({
        user_id: user.id,
        type: 'topup',
        status: 'processing',
        intl_amount_usd: amount_usd,
        platform_fee_usd: platformFeeUsd,
        net_amount_usd: netAmountUsd,
        exchange_rate: exchangeRate,
        pkr_amount: pkrCredited,
        payment_method: payment_method || 'card',
      })
      .select('id')
      .single();

    if (txnError || !txn) {
      return new Response(JSON.stringify({ error: 'Failed to create transaction' }), { status: 500, headers: corsHeaders });
    }
    transactionId = txn.id;

    // MOCK the card charge delay
    await new Promise(r => setTimeout(r, 2000));
    const gatewayRef = `MOCK-TOPUP-${Date.now()}`;

    // Update profile
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({
        pkr_balance: parseFloat(String(profile.pkr_balance)) + pkrCredited,
        usd_equivalent: parseFloat(((parseFloat(String(profile.pkr_balance)) + pkrCredited) / exchangeRate).toFixed(2)),
        total_topups_usd: parseFloat(String(profile.total_topups_usd)) + amount_usd,
        total_fees_paid_usd: parseFloat(String(profile.total_fees_paid_usd)) + platformFeeUsd,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('pkr_balance')
      .single();

    if (updateError || !updatedProfile) {
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'failed', failure_reason: 'Balance update failed', updated_at: new Date().toISOString() })
        .eq('id', transactionId);
      return new Response(JSON.stringify({ error: 'Top-up failed during balance update' }), { status: 500, headers: corsHeaders });
    }

    // Update transaction to success
    await supabaseAdmin
      .from('transactions')
      .update({
        status: 'success',
        gateway_reference: gatewayRef,
        gateway_response: { mock: true, gateway: payment_method || 'card', ref: gatewayRef },
        updated_at: new Date().toISOString(),
      })
      .eq('id', transactionId);

    // Create ledger entry
    await supabaseAdmin
      .from('platform_ledger')
      .insert({
        transaction_id: transactionId,
        user_id: user.id,
        fee_usd: platformFeeUsd,
        intl_amount_usd: amount_usd,
        exchange_rate: exchangeRate,
        pkr_credited: pkrCredited,
      });

    return new Response(
      JSON.stringify({
        success: true,
        pkr_credited: pkrCredited,
        new_balance: parseFloat(String(updatedProfile.pkr_balance)),
        transaction_id: transactionId,
      }),
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    if (transactionId) {
      const supabaseAdmin2 = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      await supabaseAdmin2
        .from('transactions')
        .update({ status: 'failed', failure_reason: err instanceof Error ? err.message : 'Unknown error', updated_at: new Date().toISOString() })
        .eq('id', transactionId);
    }
    return new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500, headers: corsHeaders });
  }
});

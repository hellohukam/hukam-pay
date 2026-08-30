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
      .select('kyc_status, is_suspended, pkr_balance, total_spent_pkr')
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
    const { pkr_amount, merchant_name, merchant_iban, raast_id, merchant_phone, qr_network, qr_raw_data } = body;

    if (!pkr_amount || typeof pkr_amount !== 'number' || pkr_amount <= 0) {
      return new Response(JSON.stringify({ error: 'Invalid amount' }), { status: 400, headers: corsHeaders });
    }

    const currentBalance = parseFloat(String(profile.pkr_balance));
    if (currentBalance < pkr_amount) {
      const shortfall = Math.ceil(pkr_amount - currentBalance);
      return new Response(
        JSON.stringify({ error: `Insufficient balance. You need ₨${shortfall.toLocaleString()} more.` }),
        { status: 402, headers: corsHeaders }
      );
    }

    const { data: txn, error: txnError } = await supabaseAdmin
      .from('transactions')
      .insert({
        user_id: user.id,
        type: 'payment',
        status: 'processing',
        pkr_amount,
        payment_method: 'wallet',
        merchant_name: merchant_name || 'Unknown Merchant',
        merchant_iban: merchant_iban || null,
        merchant_raast_id: raast_id || null,
        merchant_phone: merchant_phone || null,
        qr_network: qr_network || 'unknown',
        qr_raw_data: qr_raw_data || null,
      })
      .select('id')
      .single();

    if (txnError || !txn) {
      return new Response(JSON.stringify({ error: 'Failed to create transaction' }), { status: 500, headers: corsHeaders });
    }
    transactionId = txn.id;

    // MOCK the Raast/JazzCash/EasyPaisa payout
    await new Promise(r => setTimeout(r, 1500));
    const gatewayRef = `MOCK-${(qr_network || 'RAAST').toUpperCase()}-${Date.now()}`;

    // Deduct balance with re-check
    const { data: updatedProfile, error: deductError } = await supabaseAdmin
      .from('profiles')
      .update({
        pkr_balance: currentBalance - pkr_amount,
        total_spent_pkr: parseFloat(String(profile.total_spent_pkr)) + pkr_amount,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .gte('pkr_balance', pkr_amount)
      .select('pkr_balance')
      .single();

    if (deductError || !updatedProfile) {
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'failed', failure_reason: 'Balance deduction failed - possible race condition', updated_at: new Date().toISOString() })
        .eq('id', transactionId);
      return new Response(JSON.stringify({ error: 'Payment failed. Balance may have changed.' }), { status: 409, headers: corsHeaders });
    }

    await supabaseAdmin
      .from('transactions')
      .update({
        status: 'success',
        gateway_reference: gatewayRef,
        gateway_response: { mock: true, provider: qr_network || 'raast', ref: gatewayRef },
        updated_at: new Date().toISOString(),
      })
      .eq('id', transactionId);

    return new Response(
      JSON.stringify({
        success: true,
        new_balance: parseFloat(String(updatedProfile.pkr_balance)),
        transaction_id: transactionId,
        gateway_ref: gatewayRef,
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

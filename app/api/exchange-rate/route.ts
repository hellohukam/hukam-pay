import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();

    // Check for cached rate less than 10 minutes old
    const { data: cached } = await supabase
      .from('exchange_rates')
      .select('*')
      .order('fetched_at', { ascending: false })
      .limit(1)
      .single();

    const TEN_MINUTES = 10 * 60 * 1000;
    const isFresh = cached && (Date.now() - new Date(cached.fetched_at).getTime()) < TEN_MINUTES;

    if (isFresh && cached) {
      return NextResponse.json({
        usd_to_pkr: parseFloat(String(cached.usd_to_pkr)),
        gbp_to_pkr: cached.gbp_to_pkr ? parseFloat(String(cached.gbp_to_pkr)) : null,
        eur_to_pkr: cached.eur_to_pkr ? parseFloat(String(cached.eur_to_pkr)) : null,
        fetched_at: cached.fetched_at,
        source: 'cache',
      });
    }

    // Fetch fresh rate
    const appId = process.env.OPEN_EXCHANGE_RATES_APP_ID;
    if (!appId) {
      // Return cached if available, even if stale
      if (cached) {
        return NextResponse.json({
          usd_to_pkr: parseFloat(String(cached.usd_to_pkr)),
          gbp_to_pkr: cached.gbp_to_pkr ? parseFloat(String(cached.gbp_to_pkr)) : null,
          eur_to_pkr: cached.eur_to_pkr ? parseFloat(String(cached.eur_to_pkr)) : null,
          fetched_at: cached.fetched_at,
          source: 'stale_cache',
          warning: 'Using cached rate. API key not configured.',
        });
      }
      // Fallback hardcoded rate for development
      return NextResponse.json({
        usd_to_pkr: 278.50,
        gbp_to_pkr: 352.10,
        eur_to_pkr: 305.20,
        fetched_at: new Date().toISOString(),
        source: 'fallback',
        warning: 'Using fallback rate. Configure OPEN_EXCHANGE_RATES_APP_ID.',
      });
    }

    const response = await fetch(
      `https://openexchangerates.org/api/latest.json?app_id=${appId}&base=USD`,
      { next: { revalidate: 600 } }
    );

    if (!response.ok) {
      if (cached) {
        return NextResponse.json({
          usd_to_pkr: parseFloat(String(cached.usd_to_pkr)),
          gbp_to_pkr: cached.gbp_to_pkr ? parseFloat(String(cached.gbp_to_pkr)) : null,
          eur_to_pkr: cached.eur_to_pkr ? parseFloat(String(cached.eur_to_pkr)) : null,
          fetched_at: cached.fetched_at,
          source: 'stale_cache',
          warning: 'API request failed. Using cached rate.',
        });
      }
      return NextResponse.json({ error: 'Failed to fetch exchange rate' }, { status: 503 });
    }

    const data = await response.json();
    const rates = data.rates;

    const usdToPkr = rates.PKR;
    const gbpToPkr = rates.PKR / rates.GBP;
    const eurToPkr = rates.PKR / rates.EUR;

    // Cache in database
    await supabase.from('exchange_rates').insert({
      usd_to_pkr: usdToPkr,
      gbp_to_pkr: gbpToPkr,
      eur_to_pkr: eurToPkr,
      source: 'openexchangerates',
    });

    return NextResponse.json({
      usd_to_pkr: usdToPkr,
      gbp_to_pkr: gbpToPkr,
      eur_to_pkr: eurToPkr,
      fetched_at: new Date().toISOString(),
      source: 'live',
    });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { createHmac } from 'crypto';

export async function POST(request: Request) {
  try {
    const body = await request.text();
    const digest = request.headers.get('x-payload-digest') || '';
    const secretKey = process.env.SUMSUB_SECRET_KEY;

    // Validate HMAC signature
    if (secretKey) {
      const expectedDigest = createHmac('sha256', secretKey)
        .update(body)
        .digest('hex');

      if (digest !== expectedDigest) {
        console.error('Sumsub webhook: Invalid signature');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }

    const payload = JSON.parse(body);
    const { applicantId, reviewResult, type } = payload;

    // Only process review completed events
    if (type !== 'applicantReviewed' || !reviewResult) {
      return NextResponse.json({ ok: true });
    }

    const supabase = await createServiceClient();

    // Find user by sumsub_applicant_id
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('sumsub_applicant_id', applicantId)
      .single();

    if (profileError || !profile) {
      console.error('Sumsub webhook: User not found for applicant', applicantId);
      return NextResponse.json({ ok: true });
    }

    const reviewAnswer = reviewResult.reviewAnswer;

    if (reviewAnswer === 'GREEN') {
      await supabase.rpc('approve_kyc', { target_user_id: profile.id });
    } else if (reviewAnswer === 'RED') {
      const rejectLabels = reviewResult.rejectLabels || [];
      const reason = rejectLabels.length > 0
        ? rejectLabels.join(', ')
        : reviewResult.clientComment || 'Document verification failed';
      await supabase.rpc('reject_kyc', {
        target_user_id: profile.id,
        reason,
      });
    }

    // Always return 200 (Sumsub retries on non-200)
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Sumsub webhook error:', err);
    return NextResponse.json({ ok: true });
  }
}

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Signed Stripe Webhook Handler
 * Verifies `stripe-signature` HMAC-SHA256 before updating subscription entitlements.
 */
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 503 });
  }

  const sigHeader = req.headers.get('stripe-signature');
  if (!sigHeader) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  const rawBody = await req.text();
  const parts = Object.fromEntries(
    sigHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );

  const timestamp = parts['t'];
  const v1Sig = parts['v1'];
  if (!timestamp || !v1Sig) {
    return NextResponse.json({ error: 'Invalid stripe-signature format' }, { status: 400 });
  }

  const expectedSig = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const sigBuf = Buffer.from(v1Sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  const event = JSON.parse(rawBody);
  if (event.type === 'checkout.session.completed' || event.type === 'invoice.paid') {
    console.info(
      JSON.stringify({
        ts: new Date().toISOString(),
        service: 'nimora-billing',
        event: 'billing.webhook.verified',
        stripeEventType: event.type,
      })
    );
  }

  return NextResponse.json({ received: true });
}

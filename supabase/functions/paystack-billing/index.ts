// Supabase Edge Function scaffold for Paystack subscription checkout & verification.
// Required server-side secrets (configured in Supabase Edge Function Secrets, NEVER in frontend):
// - PAYSTACK_SECRET_KEY
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BillingRequestBody {
  action: 'initialize_checkout' | 'verify_transaction' | 'cancel_subscription' | 'downgrade_to_free';
  planSlug?: 'free' | 'starter' | 'pro' | 'business';
  billingCycle?: 'monthly' | 'annual';
  reference?: string;
  callbackUrl?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ error: 'Supabase service credentials are not configured on the Edge Function.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Verify Paystack webhook signature when called by Paystack directly
  const paystackSignature = req.headers.get('x-paystack-signature');
  if (paystackSignature) {
    if (!paystackSecretKey) {
      return new Response('Paystack secret missing', { status: 500 });
    }
    const rawBody = await req.text();
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(paystackSecretKey),
      { name: 'HMAC', hash: 'SHA-512' },
      false,
      ['sign']
    );
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
    const expectedSignature = Array.from(new Uint8Array(mac))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    if (expectedSignature !== paystackSignature) {
      return new Response('Invalid signature', { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      event: string;
      data?: { reference?: string; status?: string };
    };

    if (event.event === 'charge.success' && event.data?.reference) {
      // Verified webhook events can finalize pending subscription_transactions server-side here.
      const adminClient = createClient(supabaseUrl, serviceRoleKey);
      await adminClient
        .from('subscription_transactions')
        .update({ status: 'verified', paid_at: new Date().toISOString() })
        .eq('provider_reference', event.data.reference);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Authenticate caller JWT for user-initiated billing actions
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Authentication required.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const jwt = authHeader.replace(/^Bearer\s+/i, '');
  const {
    data: { user },
    error: userError,
  } = await adminClient.auth.getUser(jwt);

  if (userError || !user || !user.email) {
    return new Response(JSON.stringify({ error: 'Invalid or expired user session.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (!paystackSecretKey) {
    return new Response(
      JSON.stringify({
        error: 'PAYSTACK_SECRET_KEY is not configured in Supabase Edge Function secrets.',
      }),
      { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const body = (await req.json()) as BillingRequestBody;

  if (body.action === 'initialize_checkout' && body.planSlug && body.planSlug !== 'free') {
    const cycle = body.billingCycle === 'annual' ? 'annual' : 'monthly';
    const { data: plan, error: planError } = await adminClient
      .from('subscription_plans')
      .select('*')
      .eq('slug', body.planSlug)
      .single();

    if (planError || !plan) {
      return new Response(JSON.stringify({ error: 'Requested subscription plan not found.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const amountCents = cycle === 'annual' ? plan.annual_price_cents : plan.monthly_price_cents;
    const reference = `apx_${user.id.slice(0, 8)}_${Date.now()}`;

    const initResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: amountCents,
        reference,
        callback_url: body.callbackUrl,
        metadata: {
          user_id: user.id,
          plan_id: plan.id,
          plan_slug: plan.slug,
          billing_cycle: cycle,
        },
      }),
    });

    const initJson = (await initResponse.json()) as {
      status: boolean;
      message?: string;
      data?: { authorization_url: string; reference: string };
    };

    if (!initResponse.ok || !initJson.status || !initJson.data?.authorization_url) {
      return new Response(
        JSON.stringify({ error: initJson.message ?? 'Paystack initialization failed.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    await adminClient.from('subscription_transactions').insert({
      user_id: user.id,
      plan_id: plan.id,
      plan_slug: plan.slug,
      provider: 'paystack',
      provider_reference: initJson.data.reference,
      amount_cents: amountCents,
      currency: plan.currency,
      status: 'pending',
    });

    return new Response(
      JSON.stringify({
        authorizationUrl: initJson.data.authorization_url,
        reference: initJson.data.reference,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (body.action === 'verify_transaction' && body.reference) {
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(body.reference)}`,
      {
        headers: { Authorization: `Bearer ${paystackSecretKey}` },
      }
    );

    const verifyJson = (await verifyRes.json()) as {
      status: boolean;
      data?: { status?: string; amount?: number; paid_at?: string };
    };

    if (!verifyRes.ok || !verifyJson.status || verifyJson.data?.status !== 'success') {
      return new Response(
        JSON.stringify({ error: 'Payment has not been confirmed by Paystack.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: tx } = await adminClient
      .from('subscription_transactions')
      .select('*')
      .eq('provider_reference', body.reference)
      .eq('user_id', user.id)
      .single();

    if (!tx || verifyJson.data.amount !== tx.amount_cents) {
      return new Response(
        JSON.stringify({ error: 'Transaction record mismatch during verification.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    await adminClient
      .from('subscription_transactions')
      .update({
        status: 'verified',
        paid_at: verifyJson.data.paid_at ?? now.toISOString(),
        invoice_number: `INV-${body.reference.slice(-8).toUpperCase()}`,
      })
      .eq('id', tx.id);

    await adminClient.from('user_subscriptions').upsert(
      {
        user_id: user.id,
        plan_id: tx.plan_id,
        plan_slug: tx.plan_slug,
        status: 'active',
        provider: 'paystack',
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: false,
        updated_at: now.toISOString(),
      },
      { onConflict: 'user_id' }
    );

    const { data: plan } = await adminClient
      .from('subscription_plans')
      .select('monthly_ai_credits')
      .eq('id', tx.plan_id)
      .single();

    if (plan) {
      await adminClient.from('ai_credit_balances').upsert(
        {
          user_id: user.id,
          plan_id: tx.plan_id,
          total_credits: plan.monthly_ai_credits,
          used_credits: 0,
          reserved_credits: 0,
          period_start: now.toISOString(),
          period_end: periodEnd.toISOString(),
          updated_at: now.toISOString(),
        },
        { onConflict: 'user_id' }
      );
    }

    return new Response(JSON.stringify({ verified: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (body.action === 'cancel_subscription') {
    await adminClient
      .from('user_subscriptions')
      .update({
        cancel_at_period_end: true,
        cancelled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id);

    return new Response(JSON.stringify({ cancelled: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ error: 'Unsupported billing action.' }), {
    status: 400,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});

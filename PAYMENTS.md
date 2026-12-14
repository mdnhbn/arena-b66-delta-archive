# CyberNest payments

International checkout architecture: **Stripe (cards) · PayPal · bKash · Manual**.
Nothing charges money until the owner finishes merchant setup below. There is
no fake/demo charge: with no credentials, checkout answers `setup_required`.

## How it works

1. Student signs in, opens checkout from the enrollment dialog, picks currency
   + provider. Amount comes from active `learning.course_prices` rows only —
   set/activate prices in Studio → Payments first.
2. Server creates `learning.payment_orders` (pending) and redirects to the
   provider's hosted page. Card details never touch CyberNest.
3. Provider webhook (`POST /api/payments/webhook?provider=stripe|paypal|bkash`)
   is signature-verified and idempotent; only it can mark an order `paid`.
   A browser redirect alone grants nothing.
4. Owner then approves course access in Studio (paid order = proof). Manual
   payments: student sees instructions, pays, submits TrxID → `manual_review`
   → owner verifies in their bKash/bank app → approves access.

## Owner setup (Md must do these himself — identity/bank/tax)

The free UPI gateway from the video only works for Indian UPI; it cannot
receive money from Bangladesh/Saudi/international students, and SMS/email
confirmation is not safe proof of payment. Use real merchant accounts:

| Provider | Who can open it | Env vars (Vercel, server-only) |
|---|---|---|
| Stripe | Business/individual in a Stripe-supported country (e.g. Saudi Arabia with Saudi bank + ID; **not Bangladesh**) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| PayPal | PayPal business account where receiving is allowed (limited in Bangladesh) | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MODE=sandbox\|live` |
| bKash | Bangladesh bKash merchant account | `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`, `BKASH_MODE=sandbox\|live` |
| Manual | Anyone: bKash/Nagad personal or merchant number, bank transfer | `MANUAL_PAYMENT_INSTRUCTIONS` (shown to students; never put passwords/PINs) |

If Stripe/PayPal receiving is not available to you, a merchant-of-record
(Paddle / Lemon Squeezy) is the usual route for selling courses from
Bangladesh — it can be added as another provider behind the same order table.

## Switch-on checklist

1. Run `migrations/20261214-payments.sql` in the Neon learning database.
2. Set active course prices (Studio → Payments; prices start as drafts).
3. Add provider env vars in Vercel (Production), register webhook URLs:
   `https://cybernest-learn.vercel.app/api/payments/webhook?provider=stripe`
   (event `checkout.session.completed`), same pattern for PayPal.
4. Test in sandbox/test mode end-to-end (pay → webhook → order `paid`).
5. Only then set `PAYMENTS_ENABLED=1` and redeploy. Until that flag is `1`,
   Stripe/PayPal/bKash checkout stays off even if keys exist.
6. Publish refund/terms text before taking real money.

bKash note: the callback is not auto-trusted; orders stay pending until the
server-side execute/query confirmation is added with real merchant credentials,
or the owner verifies manually.

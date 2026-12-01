# AJAK·VOTE

Paid voting for ajakmain.inlifesurabaya.com. People get votes by buying a ballot package or a product with bonus votes. They pay by QRIS, an admin checks the payment proof, and the votes land in their wallet. Then they spend those votes on candidates in a live voting arena.

## How to use it

### As a voter

1. Open **Voting** and pick an event, such as *Duta Kampus Surabaya 2026*.
2. Sign up or sign in at **Masuk**. A new account starts with 10 free votes.
3. Need more votes? Go to **Paket** and choose a ballot package or a product with bonus votes.
4. On the checkout page, pay the **exact** amount shown with QRIS. The last digits are a unique code that matches the payment to your order. Then upload the payment proof (JPG, PNG, WEBP or PDF, max 5 MB).
5. Wait for an admin to approve the order. The votes then show up in **Dompet** (your wallet), together with your full history.
6. Back in the event, pick a candidate, choose how many votes to give, and add a short message if you want (up to 140 characters). The podium, the supporter feed and the top supporters list update live for everyone watching.

### As an admin

Admins see an **Admin** link in the navigation. Everyone else gets a 404 on `/admin`.

- **Pesanan**: open each payment proof, then **Setujui** (approve) to credit the votes or **Tolak** (reject) to deny them. Votes are credited only once per order.
- **Event**: create and edit events (title, slug, schedule, cover image, organizer, location).
- **Kandidat**: add, edit or remove candidates. A candidate who already has votes can't be deleted.
- **Produk**: manage ballot packages and bonus-vote products. Turn a product off to hide it from `/paket`; products are switched off rather than deleted, so past orders stay intact.

To make someone an admin, run this in the Supabase SQL Editor:

```sql
update public.profiles set is_admin = true where id = '<user uuid>';
```

### Run it locally

Requirements: Node.js 20 or newer, and a free Supabase project.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` with the values from Supabase → Project Settings → API:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
   ```
3. In the Supabase SQL Editor, run the files in `supabase/` in this order:
   1. `schema.sql`: tables, voting and order functions, row-level security, the private `proofs` bucket
   2. `grants.sql`: table access for the API roles
   3. `seed.sql`: demo events, candidates and products (optional)
   4. `migration-02.sql`: admin panel, event covers, the `covers` bucket
   5. `migration-03.sql`: database checks that match the form validation, plus upload limits
   6. `seed-more-events.sql`: more demo events for the homepage (optional)
4. Start the app:
   ```bash
   npm run dev
   ```
   Then open http://localhost:3000.
5. In Supabase → Authentication → URL Configuration, add `http://localhost:3000/**` to the redirect URLs so password reset links work.

To deploy, import the repo on Vercel, add the same two environment variables, and add the Vercel URL as the Site URL and as a redirect URL in Supabase.

## What I made it for

ajakmain already had voting, but votes could only be earned: by signing up, by referrals, or as a side effect of shop orders. Its voting page even says votes can't be bought. The challenge brief was to add voting where votes come from **buying products or buying ballots**, hosted for free.

So AJAK·VOTE fills that gap:

- **Buy ballots directly** with vote packages.
- **Products that grant bonus votes**, so a purchase also counts as support.
- A **live voting arena**, inspired by e-voting sites like simpaskor: a podium for the top three, a feed of who supported whom with their messages, top supporters, and a countdown.

It keeps ajakmain's own habits so it feels familiar: a vote wallet with a full history, QRIS payment with a unique code, and an admin who checks every payment by hand.

## How I made it

**Research first.** I studied how ajakmain works today (its wallet, its vote sources, its QRIS checkout with admin verification) and how simpaskor runs paid voting. The plan was to reuse ajakmain's payment flow and add the two missing vote sources.

**Stack.**

- **Next.js 15** (App Router, React 19) with **Tailwind CSS 4**, shadcn/Radix components and a few 21st.dev components.
- **Supabase** for Postgres, email auth, file storage (payment proofs and event covers) and realtime updates in the arena.
- **Vercel** for free hosting with no sleep time. ajakmain itself runs on Laravel, but Vercel can't run PHP, so this is a standalone app.
- Motion from framer-motion and GSAP, a WebGL background with ogl, and confetti when a vote lands.

**The money and vote rules live in the database, not the browser.**

- Every vote change is a row in a ledger, so the balance always matches the history.
- Voting goes through one database function (`cast_vote`). It checks the event is open and the balance is enough, all in one transaction, so a vote can't be double-spent.
- Admin approval (`verify_order`) credits votes only when the order is still pending, so approving twice never pays twice.
- Row-level security means users only see their own orders, wallet and payment proofs. Only admins can read every proof.

**Validation at both ends.** Forms check input with zod and give clear messages in Indonesian. The database repeats the same limits with check constraints and storage upload rules, so bad data is blocked even if someone skips the form.

**Design.** A bold "zine" look: thick outlines, solid shadows, a purple accent close to ajakmain's brand. Accessibility was checked along the way: color contrast, keyboard focus, and screen reader labels.

**Testing.** I ran end-to-end checks as a guest, a voter and an admin: browsing, voting, buying a package, uploading a proof, approving and rejecting orders, and managing events, candidates and products.

### Project layout

```
src/app/            pages: home, voting, paket, checkout, wallet, login, reset, admin
src/components/     arena (podium, feed, vote dialog), navigation, UI pieces
src/lib/            Supabase clients and shared zod schemas
supabase/           SQL to set up the database, run in order
```

### Known limits

- The QRIS image on the checkout page is a demo placeholder. Swap in the merchant's real QRIS before taking real money.
- Payments are checked by hand. A payment gateway (for example Midtrans) could verify them automatically later.

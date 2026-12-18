# What is archived, and how to get it back

PokeCap's website is an information site. Selling cards through the site was built once and then put away on purpose. Nothing described on this page is reachable on the live site, and nothing should be added back until you ask for it.

## The online shop

An earlier version of the site was a full online shop:

- card listings with product pages (singles, sealed product, graded slabs, supplies) and prices,
- a cart and Stripe checkout (with stock held while someone paid),
- orders (a customer could see theirs on their account page),
- customer accounts (sign-up, an account page, order history),
- a wishlist,
- a newsletter sign-up.

All of that code is kept in the project's git history, in commit **`039fe26`** ("Add shop, product pages, customer accounts and finished cart, checkout and forms"). It is the last commit before the site was reshaped into an information site.

The shop's database tables (`products`, `orders`, `order_items`, `stripe_events`, `profiles`, `wishlist_items`, `newsletter_subscribers`) and its database functions were removed by the migration `supabase/migrations/20261215000200_forms_only.sql`. Any rows in them at the time were deleted with them; the code in `039fe26` can recreate the empty tables, but not their contents. The product photo storage bucket (`product-images`) was made private by the same migration and can be deleted in the Supabase dashboard.

## The "ask to buy" form

A form for visitors to ask PokeCap for a particular card was started and not finished. It left one empty table behind, `buy_requests`. The table is locked like every other table (only the server could reach it), nothing on the site reads or writes it, and it is checked by the database lock-down test in `supabase/tests/rls_test.sql`. It can be dropped in a later migration, or reused if the form is ever wanted.

PokeCap does sell cards in person, at its show table and at arranged meetups. The `/buy` page explains that, and points to the schedule and the contact form. It is not a shop and has no listings or prices.

## Nothing archived is reachable

- None of the shop's pages, routes or webhooks exist in the current code.
- Its tables are gone from the database, and `buy_requests` cannot be reached from a browser.
- No Stripe keys are used, and none should be added to Vercel.

## Getting it back

Ask for it in plain words, for example: "Bring back the online shop from the archive" or "Finish the ask-to-buy form". Bringing the shop back is a real project, not a switch:

1. The code in `039fe26` is copied forward into a new branch and brought up to date with the current site (the design, the admin area and the security rules have all changed since).
2. New database migrations recreate the tables, locked down the same way as today's.
3. You set up a Stripe account and add its keys in Vercel.
4. Clerk sign-ups are opened to customers (today only you can sign in), and the privacy page, terms and a shipping and returns page are rewritten and checked.
5. Everything is tested with Stripe in test mode before going live.
6. `CLAUDE.md` and this page are updated to say the shop is back.

To look at the archived code without changing anything, a developer can run `git show 039fe26 --stat` or browse that commit on GitHub.

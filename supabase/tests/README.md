# Database security tests

Two SQL scripts that prove the security rules of the database still hold. Each creates a few throwaway rows, runs its
checks, deletes the rows again and prints one line per check with a `pass` column. Every line should say `true`.

| Script | What it proves |
|---|---|
| `rls_test.sql` | An anonymous visitor sees active products only and nothing private. A signed-in customer sees only their own orders, wishlist and profile, and cannot write anything they should not. |
| `checkout_functions_test.sql` | Stock is held during checkout, a second buyer cannot take held stock, prices come from the database, payment is idempotent, and late payments are flagged for review. |

Run them in the Supabase dashboard SQL editor (paste and run), or ask Claude to run them through the Supabase connector.
Run them again after every change to tables, policies or functions.

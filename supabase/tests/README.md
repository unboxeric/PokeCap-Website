# Database security test

`rls_test.sql` proves the database is locked down. Every table (contact messages, sell requests, the vending schedule and the
archived buy requests) is for the website's server only, so the script checks that a visitor's key can read, change, delete and insert **nothing**,
that every table has row level security switched on, and that the database refuses over-long or nonsensical values by
itself.

It creates a few throwaway rows, runs its checks, deletes the rows again and prints one line per check with a `pass`
column. Every line should say `true`.

Run it in the Supabase dashboard SQL editor (paste and run), or ask Claude to run it through the Supabase connector.
Run it again after every change to tables or policies.

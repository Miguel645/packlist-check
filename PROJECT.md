Project: packing list reconciliation tool (v1)
Repo: packlist-check

A simple web app for a small women's clothing/accessories store (PT-PT) to reconcile supplier orders against what actually arrives, generate return lists, and maintain a lookup between the shop's internal product references and each supplier's own reference codes.

Core flow:

Import — user uploads a supplier packing list (CSV to start; reusable/extensible parsing logic for other formats later). Parse: reference, description, quantity, price.
Reference matching — for each imported item, check against the reference-mapping table (Supabase):
Known provider reference → auto-attach the internal reference
Unknown → flag inline, let her type the internal reference once, save it to the mapping table permanently
Arrivals log — fast repeatable entry form for what actually arrived (reference, quantity, price)
Comparison dashboard — ordered vs arrived, visually flagged (matched / quantity-mismatch / missing), no raw tables
Return export — checkbox selected items → generate return CSV (reference, name, price, quantity)
Reference lookup screen — standalone search, either direction (internal ↔ supplier code), for quick lookup outside the import flow (e.g. while on the phone with a supplier)

Tech stack:

Next.js + Tailwind
Supabase (free tier) — stores the reference-mapping table (internal ref, supplier ref, supplier name, product name) and, longer-term, order/return history
CSV parsing: PapaParse, kept in an isolated/reusable module so it's easy to extend to other file formats later
Hosting: Vercel

Localization:

All UI text in PT-PT
Numbers/currency formatted per pt-PT locale (comma decimal, period thousands)
CSV export as UTF-8 with BOM (accented characters must survive opening in Excel)
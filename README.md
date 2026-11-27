# Jewellery Billing & Costing

A billing and costing app for a jewellery counter. It runs in the browser, installs to the home screen, and works offline.

**Open the app:** https://srraju08.github.io/jewellery-billing/

## What it does
- One item per invoice, with wastage in grams or %, making charge (fixed, per gram or %), stone charges, optional GST, PAN and HUID.
- Costing per job order: purity, supplier charge (% or grams), gold purchases by type with fine-gram conversion, gold balance to buy, and margin. "Hide costing" keeps it off the customer's view; costing never prints.
- Consolidated statement for a customer with several items, printed together with each item invoice.
- Gold purchases register with average rate per fine gram, and a purity master you edit.
- Edit history on every saved bill.

## Where your data lives
Bills are stored **only in the browser on the device you use** (localStorage). Nothing is sent to GitHub or any server. Use **Shop profile → Export backup** regularly and keep the file safe; **Restore from file** moves data to another device. Clearing browser data deletes the bills.

## Install on a phone
- Android (Chrome): open the link → menu ⋮ → **Install app** / **Add to Home screen**.
- iPhone (Safari): open the link → Share → **Add to Home Screen**.

## Updating
Edit `index.html`, then change `VERSION` in `sw.js` (e.g. `jb-v2`) so installed copies refresh.

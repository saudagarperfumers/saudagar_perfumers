# Moving customers and orders from the old website

The old shop is WooCommerce on saudagarperfumers.in. Its customers and paid orders are copied into this store by two
scripts. Copy them once more right before the domain moves, so the newest orders come along.

## What moves, and how

| Old shop | New store |
|---|---|
| Customer account (1,895 on 2026-12-09) | Account with the same email and **no password**. The customer sets one with "Forgot password". The sign-in and create-account pages say so. No welcome code. |
| Customer's address | Saved address, when it is complete (name, valid phone, 6-digit pincode) |
| Paid order: completed | Delivered (Returned if Delhivery's note says returned) |
| Paid order: processing, last 30 days | Waiting to pack, so it can still be shipped |
| Paid order: processing, older | Delivered, with a note saying it was still "Processing" there |
| Paid, then cancelled | Cancelled. Refund as recorded there; if none was recorded, the note says to check Razorpay |
| Never paid (cancelled/failed checkouts) | Not moved |
| Units sold | Added to each product and size, so **Best selling** reflects real sales |

Every moved order keeps its old number (e.g. `2140`) and carries an admin note starting "Moved from the old website".
Old order numbers work in Track order. New orders are numbered `SAU-100001` onwards, so they never clash.

## Steps

The read-only WooCommerce key is in `.env.local` (`WOO_CONSUMER_KEY`, `WOO_CONSUMER_SECRET`).

1. **Copy the old shop.** `node --env-file=.env.local scripts/old-site/woo-pull.mjs`
   Saves everything to `scripts/old-site/out/woo/` (gitignored: it holds customer details).
2. **Dry run.** `node --env-file=.env.local scripts/old-site/woo-import.mjs --dry`
   Shows how many orders and accounts would move and which order lines don't match a product today. Writes nothing.
3. **Move.** `node --env-file=.env.local scripts/old-site/woo-import.mjs`
   Prints its batch name (e.g. `move-2026-12-09T12:09:15`). Keep it.
4. **Check.** The move ends with a reconciliation. It must print `ok: true` on every line:
   paid orders, order lines, rupees, accounts, no welcome codes, no admin alerts. It exits with an error otherwise.
   Run the same check any time with `--check`.
5. **After the domain switch,** delete the WooCommerce key (WooCommerce → Settings → Advanced → REST API).

## Why it is safe to run again, or to undo

- **Id map.** Every moved account and order is recorded in `app_private.old_site_ids` (old id → new id, batch, time).
  A re-run skips what is already there, so it only adds what is new. If a run stops halfway, run it again: it continues.
- **Orders that moved on.** A re-run also updates orders that were moved while open and have since been completed or
  cancelled on the old shop, if they are still Waiting to pack here. It never sends a refund: cancelled ones say to check
  Razorpay. The rows are saved first in `out/backups/<batch>-orders-before-update.json`; `--rollback` does not undo this part.
- **All-or-nothing batches.** Orders go in 200 at a time; each batch is one transaction with its lines, its id-map rows
  and its sales counts. A failure leaves no half-written order.
- **No switched-off triggers.** The move marks its own transaction (`set local app.importing = 'on'`); the new-order
  alert and the pincode check skip only those rows. Moved accounts are marked in `app_metadata` (only the server can
  write it) and get no welcome code. Nothing is switched off for real customers, and nothing can stay switched off.
- **Backup.** Before writing, the sales counts are saved to `scripts/old-site/out/backups/<batch>-units_sold.json`.
  Everything else a move does is an insert.
- **Undo.** `node --env-file=.env.local scripts/old-site/woo-import.mjs --rollback <batch>` removes that batch's orders
  (and the sales they added) and its accounts, in one transaction. Accounts already used on the new site (signed in, or
  with a new order) are kept. Add `--dry` to see the counts first. The undo was tested on 2026-12-09: undoing the
  first move restored the store exactly (sales counts identical to the pre-move backup), and the move was re-run.

## Things to know

- Customers who never registered on the old shop (guest checkouts) have no account. Their orders are kept with their
  email; if they later create an account with that email, those orders are not linked automatically.
- An old order line whose product no longer exists keeps its old name and price, without a link (10 lines on 2026-12-09).
- On 2026-12-09 the old shop's payment method was online only (Razorpay); its delivery was free; its last order was 2140.

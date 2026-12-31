# Emails

Admin → Emails. Sent from the shop's Gmail (`SMTP_*`); replies go to the support email in Brand & contact.

## Switching on
1. Put the 16-letter Google app password in `.env.local` as `SMTP_PASS`, then `npm run connect -- email`. It signs in, saves the login on the server and sends nothing.
2. Admin → Emails → **Send me a test** (goes to the shop's own mailbox only).
3. Switch emails on. Password reset, order and welcome emails start; nothing older is sent.
4. After saudagarperfumers.in shows the new site: open the campaign *New website launch* → **Start campaign**. It refuses to start while the domain still shows the old site.

## Free sample offer
The box shows in every email with "Show the free sample offer and signature fragrances" on. Its numbers come from Settings → Free samples; it disappears when samples are switched off.

## Limits (enforced in the database, `email_claim` in `0052_emails.sql`)
- Campaigns: the day's step of the plan, 10 am to 8 pm, and never while 400 emails went out in the last 24 hours.
- Everything together: 480 in 24 hours. Gmail's own limit is 500.
- Five failures in a row pause a campaign. A refused login or a Gmail limit makes everything wait; the admin bell says so.
- Emails that bounce later land in the mailbox; Gmail doesn't tell us, so check it daily during a campaign.

## Password reset
Supabase Auth hands the email to the `email` function (signed "send email" hook). The link opens `/reset-password/#reset=…`; the code is used only when the new password is saved, works once, and expires in an hour.

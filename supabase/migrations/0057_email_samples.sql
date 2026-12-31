-- 0057_email_samples: the launch email mentions the free sample offer in the inbox line, unless someone already reworded it.
update public.email_campaigns
set preheader = 'Choose your own free samples with your perfume. Your account has moved with us too.', updated_at = now()
where status = 'draft' and preheader = 'Your account and past orders have moved with us.';

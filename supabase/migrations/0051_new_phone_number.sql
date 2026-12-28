-- 0051 The shop's phone and WhatsApp number is +91 81216 03164 (owner, 2026-12-28); the old one reached the wrong account.
update public.site_blocks
  set value = replace(replace(value::text, '8448441388', '8121603164'), '84484 41388', '81216 03164')::jsonb
  where value::text ~ '84484 ?41388';
update public.pages
  set body = replace(replace(body, '8448441388', '8121603164'), '84484 41388', '81216 03164')
  where body ~ '84484 ?41388';
update public.faqs
  set answer = replace(replace(answer, '8448441388', '8121603164'), '84484 41388', '81216 03164')
  where answer ~ '84484 ?41388';

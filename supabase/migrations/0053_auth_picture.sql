-- 0053 The picture beside sign in, create account and password reset (Admin → Site settings → Brand & contact).
update public.site_blocks
set value = value || jsonb_build_object('auth_image', 'https://ijwbzjwpqscekkqgiuzq.supabase.co/storage/v1/object/public/media/images/2026/11/drive-saudagar-perfumes-2.webp')
where key = 'brand' and coalesce(value ->> 'auth_image', '') = '';

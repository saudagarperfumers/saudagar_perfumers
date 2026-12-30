-- 0055 The sign-in pages show the brand panel (logo, headline, signature fragrances) instead of a picture.
update public.site_blocks set value = value - 'auth_image' where key = 'brand';

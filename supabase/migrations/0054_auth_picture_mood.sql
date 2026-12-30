-- 0054 A mood picture beside the sign-in form instead of a product photo (only if nobody chose another one).
update public.site_blocks set value = jsonb_set(value, '{auth_image}', '"/images/brand_story.jpg"')
where key = 'brand' and value ->> 'auth_image' like '%/drive-saudagar-perfumes-2.webp';

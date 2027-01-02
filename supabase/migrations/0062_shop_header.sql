-- 0062_shop_header: the shop page's top gets a picture (Admin → Pages → Category & collection pages → Top picture and
-- title). Starts with the home page's own gift-set photo; does nothing where one is already set.
update public.website_sections s
set config = coalesce(s.config, '{}'::jsonb) || jsonb_build_object('image', h.config ->> 'fallback_image')
from public.pages p, public.website_sections h join public.pages hp on hp.id = h.page_id
where s.page_id = p.id and p.slug = 'listing-page' and s.section_type = 'listing_header'
  and hp.slug = 'home' and h.section_type = 'hero_video_carousel' and coalesce(h.config ->> 'fallback_image', '') <> ''
  and coalesce(s.config ->> 'image', '') = '';

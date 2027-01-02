-- 0061_gift_sets: gift sets show what is really inside (as printed on the boxes), earn no free samples, and New
-- Collections leads the home page, followed by Best Sellers. Nothing here matches on a fresh database without them.

-- The build-your-own gift pack no longer comes with a free sample, and ready-made sets don't earn any.
update public.settings set value = '0' where key = 'giftpack.sample_ml';
update public.products set counts_toward_samples = false
where slug in ('saudagar-20ml-x-4-piece-perfume-collection', '3-piece-perfume-combo', 'raksha-bandhan-special-fragrance-combo',
               'saudagar-premium-perfume-gift-set-5-x-20-ml-100-ml');

-- Sizes as printed on the bottles.
update public.product_variants v set label = x.label
from public.products p, (values
  ('saudagar-20ml-x-4-piece-perfume-collection', '4 × 20 ml'),
  ('3-piece-perfume-combo', '3 × 30 ml'),
  ('raksha-bandhan-special-fragrance-combo', '3 × 30 ml')) as x(slug, label)
where v.product_id = p.id and p.slug = x.slug and v.kind = 'retail';

-- One Top/Heart/Base list can't describe a box of different perfumes; each perfume's own notes are in the text instead.
delete from public.product_notes n using public.products p
where n.product_id = p.id
  and p.slug in ('saudagar-20ml-x-4-piece-perfume-collection', '3-piece-perfume-combo', 'raksha-bandhan-special-fragrance-combo',
                 'saudagar-premium-perfume-gift-set-5-x-20-ml-100-ml');

update public.products set
  description = replace(replace(description,
    'With three unisex fragrances and two specially selected women’s fragrances, this collection',
    'With three unisex fragrances, one for men and one for women, this collection'),
    '<ul><li>Green Musk: unisex</li><li>Oud: unisex</li><li>White Code: unisex</li><li>Black Code: men’s fragrance</li><li>Pink Bomb: women’s fragrance</li></ul>',
    '<ul><li><strong>Green Musk</strong> (unisex): citrus zest, green leaves, mint</li><li><strong>Oud</strong> (unisex): woody notes, agarwood (oud), amber</li><li><strong>White Code</strong> (unisex): vanilla, jasmine, musk</li><li><strong>Black Code</strong> (men): aged wood, amber, musk</li><li><strong>Pink Bomb</strong> (women): fruity notes, floral accords, vanilla</li></ul>')
where slug = 'saudagar-premium-perfume-gift-set-5-x-20-ml-100-ml';

update public.products set
  short_description = 'Three 30 ml Saudagar Extrait de Parfum fragrances (Oud & Lavender, Blue 7 and Magic) with 50% perfume oil.',
  description = replace(description, '<h3>Why you’ll love it</h3><ul><li>3 premium signature fragrances</li>',
    '<h3>What’s inside</h3><ul><li><strong>Oud &amp; Lavender</strong>, 30 ml: woody, floral, calm</li><li><strong>Blue 7</strong>, 30 ml: fresh, aquatic, energetic</li><li><strong>Magic</strong>, 30 ml: citrus, spicy, invigorating</li></ul><h3>Why you’ll love it</h3><ul><li>3 premium signature fragrances, 90 ml in all</li>')
where slug = '3-piece-perfume-combo' and description not like '%What’s inside%';

-- White Code is unisex, as the gift box says (Black Code is already for men).
delete from public.product_attributes a using public.products p, public.attribute_options o
where a.product_id = p.id and a.option_id = o.id and p.slug = 'white-code-perfume' and o.kind = 'gender';
insert into public.product_attributes (product_id, option_id)
select p.id, o.id from public.products p, public.attribute_options o
where p.slug = 'white-code-perfume' and o.kind = 'gender' and o.slug = 'unisex';
update public.products set description = replace(description, 'Irresistibly feminine.', 'Quietly irresistible.')
where slug = 'white-code-perfume';

-- Home page: New Collections, then Best Sellers, then everything else in the order it had.
with home as (
  select s.id, row_number() over (order by
    case when s.section_type in ('hero_video_carousel') then 0
         when s.position = 1 and s.section_type = 'kinetic_marquee' then 1
         when s.label = 'New Collections' then 2
         when s.label = 'Best sellers' then 3
         else 4 end, s.position) - 1 as pos
  from public.website_sections s join public.pages p on p.id = s.page_id
  where p.slug = 'home'
)
update public.website_sections s set position = home.pos from home
where s.id = home.id and s.position <> home.pos
  and exists (select 1 from public.website_sections n join public.pages p on p.id = n.page_id where p.slug = 'home' and n.label = 'New Collections');

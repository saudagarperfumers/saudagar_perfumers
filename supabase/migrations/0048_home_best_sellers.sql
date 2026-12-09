-- Best sellers row on the home page, right after the signature row. It sorts by units sold, which now includes the
-- old website's orders (moved 2026-12-09), so it shows what customers really buy. Editable in Admin → Site content.
do $$
declare home uuid := (select id from public.pages where slug = 'home');
begin
  if home is null or exists (select 1 from public.website_sections where page_id = home and label = 'Best sellers') then
    return;
  end if;
  update public.website_sections set position = position + 1 where page_id = home and position >= 3;
  insert into public.website_sections (page_id, section_type, label, position, is_visible, config)
  values (home, 'product_carousel', 'Best sellers', 3, true, jsonb_build_object(
    'heading', 'Best Sellers',
    'text', 'The perfumes our customers order most.',
    'source', jsonb_build_object('mode', 'best_selling', 'limit', 12),
    'cta_link', jsonb_build_object('type', 'path', 'value', '/shop/?sort=best_selling'),
    'cta_label', 'View all'));
end $$;

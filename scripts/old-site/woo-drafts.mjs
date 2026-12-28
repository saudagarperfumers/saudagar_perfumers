// Adds the old shop's 54 hidden October drafts to our store, switched OFF, so the owner can check each and turn it on
// (owner, 2026-12-28). Prices, words and notes are theirs (woo-pull.mjs copy); the scent profile below is our guess and
// every product's admin note says so. Products already here (same web address) are left alone, so a re-run is safe.
//   node --env-file=.env.local scripts/old-site/woo-drafts.mjs --dry
//   node --env-file=.env.local scripts/old-site/woo-drafts.mjs
import { readFileSync } from 'node:fs';
import { runSql } from '../lib/mgmt.mjs';
import { emptyProductForm, emptyVariant, toSavePayload, slugify } from '../../src/admin/catalog/productForm.ts';

const DRY = process.argv.includes('--dry');
const load = (name) => JSON.parse(readFileSync(new URL(`./out/woo/${name}.json`, import.meta.url), 'utf8'));
const SKIP = ['ice-land-perfume']; // an older draft of Ice Land, which we already sell
const LOOKALIKE = { 'latifa-khamra-dhukan': 'Khamrah Dukhan', 'imagination-2': 'Imagination Wow', 'amouage-outlands': 'Out Lander' };

// slug | name | family | accords | intensity/longevity/sillage | seasons | time of day | occasions
const PROFILE = `
chanel-no-5|Chanel No. 5|floral|floral 90,woody 50,amber 40|moderate/long/moderate|spring,autumn|day,night|evening,date-night
dolce-gabbana-light-blue-intense|Dolce & Gabbana Light Blue Intense|citrus|citrus 90,floral 50,woody 40|moderate/moderate/moderate|spring,summer|day|daily,summer
prada-paradoxe|Prada Paradoxe|floral|floral 80,amber 70,citrus 40|moderate/long/moderate|all|day,night|daily,date-night
diptyque-tamdao|Diptyque Tam Dao|woody|woody 90,spicy 40,amber 30|soft/moderate/intimate|all|day|daily,meditative
rabanne-1-million-elixir|Rabanne 1 Million Elixir|amber|amber 80,woody 50,floral 50|intense/long/strong|autumn,winter|night|evening,date-night
chanel-coco-mademoiselle|Chanel Coco Mademoiselle|floral|floral 80,citrus 60,woody 50|moderate/long/moderate|all|day,night|daily,date-night
valentino-donna-born-in-roma|Valentino Donna Born In Roma|floral|floral 80,amber 60,woody 50|moderate/long/moderate|autumn,winter|day,night|evening,date-night
afnan-9pm|Afnan 9PM|amber|amber 90,spicy 60,floral 40|intense/long/strong|autumn,winter|night|evening,date-night
club-de-nuit-intense-man|Club de Nuit Intense Man|woody|woody 80,citrus 70,amber 40|intense/long/strong|all|day,night|daily,evening
amythest|Amethyst|floral|floral 70,leather 60,woody 50|moderate/long/moderate|autumn,winter|night|evening
latifa-khamra-dhukan|Lattafa Khamrah Dukhan|amber|amber 90,spicy 70,woody 40|intense/very-long/strong|autumn,winter|night|evening,festival
dior-homme|Dior Homme|woody|woody 80,leather 60,floral 50|moderate/long/moderate|autumn,winter|day,night|daily,evening
hugo-boss|Hugo Boss|woody|woody 80,spicy 60,citrus 50|moderate/long/moderate|all|day|daily
musk-safi|Musk Safi|floral|floral 70,amber 50,woody 40|soft/moderate/intimate|all|day|daily,meditative
imagination-2|Imagination|citrus|citrus 90,woody 50,spicy 40|moderate/long/moderate|spring,summer|day|daily,summer
carolina-herrera-good-girl-blush|Carolina Herrera Good Girl Blush|floral|floral 80,amber 60,citrus 30|moderate/long/moderate|spring,autumn|day,night|daily,date-night
bad-boy|Bad Boy|spicy|spicy 80,amber 60,woody 50|intense/long/strong|autumn,winter|night|evening,date-night
allure-14|Allure 14|floral|floral 80,amber 60,citrus 50|moderate/moderate/moderate|spring,summer|day|daily,date-night
allure-sports|Allure Sport|citrus|citrus 80,aquatic 60,woody 50,amber 40|moderate/moderate/moderate|spring,summer|day|daily,summer
more-than-words|More Than Words|oud|oud 90,amber 80,spicy 40|intense/very-long/strong|autumn,winter|night|evening,festival
aasel|Aasel|citrus|citrus 70,woody 60,amber 50,spicy 40|moderate/long/moderate|all|day|daily
amber-oud|Amber Oud|amber|amber 90,woody 70,spicy 40|intense/long/strong|autumn,winter|night|evening,festival
oud-qasif|Oud Qasif|oud|oud 90,woody 60,spicy 40|intense/very-long/strong|autumn,winter|night|evening,festival
arabian-oud|Arabian Oud|amber|amber 80,woody 60,floral 40|intense/long/strong|autumn,winter|night|evening,festival
dunhill-desire-red|Dunhill Desire Red|woody|woody 70,citrus 60,amber 60|moderate/moderate/moderate|autumn,winter|day,night|daily,date-night
rasasi-romance|Rasasi Romance|floral|floral 90,woody 40,amber 40|moderate/moderate/moderate|spring,summer|day|daily,date-night
9pm-night-out|9PM Night Out|amber|amber 80,woody 60,leather 40|intense/long/strong|autumn,winter|night|evening,date-night
green-ajmeri|Green Ajmeri|citrus|citrus 80,floral 60,woody 50|moderate/moderate/moderate|spring,summer|day|daily,summer
eclair|Eclair|amber|amber 100|moderate/long/moderate|autumn,winter|day,night|daily,date-night
hawas-fire|Hawas Fire|aquatic|aquatic 70,amber 70,floral 40|intense/long/strong|all|day,night|daily,evening
omber-leather|Ombre Leather|leather|leather 90,amber 50,spicy 40|intense/long/strong|autumn,winter|night|evening,date-night
al-majed-nior-oud|Al Majed Nior Oud|oud|oud 90,leather 60,amber 50,floral 40|intense/very-long/strong|autumn,winter|night|evening,festival
armani-my-way|Armani My Way|floral|floral 90,amber 50,citrus 40|moderate/long/moderate|spring,summer|day|daily,date-night
spanish-tabacco|Spanish Tobacco|amber|amber 80,woody 60,spicy 50|intense/long/strong|autumn,winter|night|evening
blue-talisman|Blue Talisman|citrus|citrus 80,woody 60,amber 40|moderate/long/moderate|spring,summer|day|daily,summer
mont-blanc-explorer|Montblanc Explorer|woody|woody 90,leather 50,citrus 40|moderate/long/moderate|all|day|daily
spice-bomb|Spice Bomb|spicy|spicy 90,leather 60,woody 40|intense/long/strong|autumn,winter|night|evening,date-night
gucci-bloom|Gucci Bloom|floral|floral 100|moderate/long/moderate|spring,summer|day|daily,date-night
versace-pour-homme|Versace Pour Homme|fougere|citrus 80,woody 50,floral 40|moderate/moderate/moderate|spring,summer|day|daily,summer
ck-eternity-for-men|CK Eternity for Men|fougere|woody 60,citrus 40,spicy 40|moderate/moderate/moderate|spring,summer|day|daily
ck-one|CK One|citrus|citrus 90,floral 50,woody 40|soft/moderate/moderate|spring,summer|day|daily,summer
skinn-by-titan-raw|Skinn by Titan Raw|citrus|citrus 70,woody 60,floral 40|moderate/moderate/moderate|spring,summer|day|daily
amouage-outlands|Amouage Outlands|amber|amber 90,spicy 70,oud 50|intense/very-long/strong|autumn,winter|night|evening,festival
lost-cherry-tom-ford|Lost Cherry Tom Ford|amber|amber 80,floral 50,spicy 40|intense/long/strong|autumn,winter|night|evening,date-night
ward-istanbul|Ward Istanbul|floral|floral 90,amber 60,oud 50|moderate/long/moderate|all|day,night|evening,festival
vip-212-rose-by-carolina-herrera|212 VIP Rosé by Carolina Herrera|floral|floral 80,woody 40,spicy 30|moderate/moderate/moderate|spring,summer|day,night|date-night,evening
le-male-elixir-by-jean-paul-gaultier|Le Male Elixir by Jean Paul Gaultier|fougere|amber 90,woody 40|intense/very-long/strong|autumn,winter|night|evening,date-night
vip-212-women-by-carolina-herrera|212 VIP Women by Carolina Herrera|amber|amber 80,floral 50|moderate/long/moderate|autumn,winter|night|evening,date-night
vip-212-men-by-carolina-herrera|212 VIP Men by Carolina Herrera|spicy|spicy 80,citrus 60,amber 50|moderate/long/moderate|autumn,winter|night|evening,date-night
giorgio-armani-acqua-di-gio|Giorgio Armani Acqua di Gio|aquatic|aquatic 90,citrus 80,woody 40|moderate/moderate/moderate|spring,summer|day|daily,summer
ck|CK|fougere|citrus 70,woody 60,floral 40|moderate/moderate/moderate|all|day|daily
burberry-goddess|Burberry Goddess|amber|amber 100|moderate/long/moderate|autumn,winter|day,night|daily,date-night
burberry-weekend-for-women|Burberry Weekend for Women|floral|floral 90,woody 40,citrus 40|soft/moderate/moderate|spring,summer|day|daily
david-off-cool-water|Davidoff Cool Water|aquatic|aquatic 90,woody 50,floral 30|moderate/moderate/moderate|spring,summer|day|daily,summer`
  .trim().split('\n').map((l) => l.split('|'));

// Their note wording → the name our notes library uses (new notes are added as written).
const NOTE = {
  'lily-of-the-valley': 'Lily of the Valley', 'ylang-ylang': 'Ylang Ylang', cedar: 'Cedarwood', 'virginia cedar': 'Virginia Cedar',
  'vanilla absolute': 'Vanilla', 'vanilla caviar': 'Black Vanilla', 'elemi resin': 'Elemi', 'labdanum amber': 'Labdanum', 'cistus (labdanum)': 'Cistus Labdanum',
  'smoked spices': 'Spices', 'orange flower': 'Orange Blossom', 'pure white musk': 'White Musk', 'a touch of vanilla': 'Vanilla',
  'tunisian neroli': 'Neroli', 'ceylon black tea': 'Black Tea', olibanum: 'Frankincense', 'olibanum (frankincense)': 'Frankincense', ambrox: 'Ambroxan',
  ambrofix: 'Ambroxan', amberwood: 'Amber Wood', 'blood mandarin': 'Red Mandarin', agarwood: 'Oud', 'agarwood (oud)': 'Oud', 'oud (agarwood)': 'Oud',
  'refreshing citrus': 'Citrus', 'crisp green apple': 'Green Apple', 'granny smith apple': 'Green Apple', 'elegant jasmine': 'Jasmine',
  'invigorating lavender': 'Lavender', 'wild lavender': 'Lavender', 'warm cinnamon': 'Cinnamon', 'rich sandalwood': 'Sandalwood', 'creamy sandalwood': 'Sandalwood',
  'earthy patchouli': 'Patchouli', 'soft vanilla': 'Vanilla', 'cedarwood leaves': 'Cedarwood', balsam: 'Balsamic Notes', 'precious oud': 'Oud',
  'woody accords': 'Woody Notes', 'floral and spicy notes': 'Floral Notes, Spices', 'crushed green leaves': 'Green Leaves',
  mandarin: 'Mandarin Orange', ambrette: 'Ambrette Seed', 'warm amber': 'Amber', 'french clary sage': 'Clary Sage', 'iris (orris)': 'Iris',
  'indian jasmine': 'Jasmine', 'spanish tobacco': 'Tobacco', 'woody notes earthy warm notes': 'Woody Notes', musks: 'Musk',
  'indonesian patchouli leaf': 'Patchouli Leaf', 'indonesian patchouli': 'Patchouli', 'cacao pod': 'Cacao', 'cypriol oil': 'Cypriol', 'green accord': 'Green Notes',
  'violet accord': 'Violet', 'fresh rose petals': 'Rose Petals', 'classic rose': 'Rose', 'deep floral bouquet': 'Floral Notes', 'soft musky undertones': 'Musk',
  'rose de mai': 'May Rose', 'sea water': 'Sea Notes', 'brazilian rosewood': 'Rosewood', 'blue hyacinth': 'Hyacinth', 'red cyclamen': 'Cyclamen',
  'watery fruits': 'Watery Fruits', 'bitter almond': 'Bitter Almond', cashmeran: 'Cashmeran',
};
const FAMILY = [ // same idea as import.mjs: which note family a new note belongs to
  ['leather', /leather|suede|musk|ash/i], ['amber', /amber|vanilla|toffee|coumarin|cognac|vodka|gin|maltol|cashmeran/i], ['spices', /pepper|paprika|spice|wormwood|davana/i],
  ['citrus', /lime|citrus|orange|lemon/i], ['aquatic', /sea|marine|water|ozonic|mineral/i],
  ['rose', /rose|marigold|chrysanthemum|carnation|cyclamen|mignonette|creeper|blossom|lily|violet|cherry|floral/i], ['woody', /wood|myrtle|olive|teak|georgywood/i],
];

const decode = (s) => String(s ?? '').replace(/&amp;|&#038;/g, '&').replace(/&#8217;/g, '’').replace(/&#8211;/g, '–').replace(/&nbsp;/g, ' ');
const plain = (h) => decode(String(h).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const title = (s) => s.replace(/(^|[ -])([a-z])/g, (_m, a, b) => a + b.toUpperCase()).replace(/\b(De|And|Of|The)\b(?!$)/g, (w, _x, i) => (i ? w.toLowerCase() : w));
export function splitNotes(text) {
  const parts = text.replace(/[™.]/g, '').replace(/\s*\(like [^)]*\)/i, '').split(/,\s*(?:and\s+)?|\s+and\s+(?!Spicy)/i).map((x) => x.trim()).filter(Boolean);
  return [...new Set(parts.flatMap((x) => (NOTE[x.toLowerCase()] ?? title(x)).split(', ')))];
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!same(splitNotes('Violet leaves, pomarose, carnation, and geranium'), ['Violet Leaves', 'Pomarose', 'Carnation', 'Geranium'])
  || !same(splitNotes('Floral and Spicy notes'), ['Floral Notes', 'Spices'])) throw new Error('splitNotes self-check failed');

const drafts = load('products').filter((p) => p.status === 'draft' && !SKIP.includes(p.slug));
const variations = load('variations');
const profile = new Map(PROFILE.map((r) => [r[0], r]));
const GENDER = { Men: 'masculine', Women: 'feminine', Unisex: 'unisex' };
const CATEGORY = { masculine: 'mens', feminine: 'womens', unisex: 'unisex' };
const WEIGHT_G = { 30: 300, 50: 450, 100: 650 };

const plans = drafts.map((p) => {
  const row = profile.get(p.slug);
  if (!row) throw new Error(`No scent profile for ${p.slug}`);
  const [slug, name, fam, acc, strength, sea, tod, occ] = row;
  const t = plain(p.description);
  const m = t.match(/^(.*?)\s*Fragrance Profile • Top Notes — (.*?) • Middle Notes — (.*?) • Base Notes — (.*?) Character & Key Details • Audience — (\w+) • Inspired By — (.*?)\s*(?:Pricing Options|$)/);
  if (!m || !GENDER[m[5]]) throw new Error(`${slug}: description not understood`);
  const prose = m[1].replace(", as described in the source's focus on unusual complexity", '').replace(", recalling the source description's fresh 'soap and water' character", ", with a fresh 'soap and water' character");
  if (/\bsource\b/i.test(prose)) throw new Error(`${slug}: leftover wording: ${prose}`);
  const sizes = variations[p.id].map((v) => ({ ml: Number(v.attributes.map((a) => a.option).join(' ').match(/\d+/)[0]), price: Number(v.regular_price), sale: Number(v.sale_price) || null })).sort((a, b) => a.ml - b.ml);
  if (sizes.length !== 3 || sizes.some((s) => !(s.price > 0))) throw new Error(`${slug}: sizes or prices missing`);
  const seen = new Set();
  const notes = [m[2], m[3], m[4]].flatMap((x, ti) => splitNotes(x).filter((n) => { const k = `${ti}${n}`; return !seen.has(k) && seen.add(k); }).map((n, i) => ({ name: n, tier: ['top', 'heart', 'base'][ti], position: ti * 100 + i })));
  const [brandLast, ...rest] = m[6].split(';')[0].split(' — ').reverse();
  const inspired = rest.length && !/^(arabic|by )/i.test(brandLast) ? `Inspired by ${rest.reverse().join(' ')} by ${brandLast}.` : `Inspired by ${rest[0] ?? brandLast}.`;
  return { slug, name, fam, acc, strength, sea, tod, occ, prose, sizes, notes, gender: GENDER[m[5]], inspired };
});
if (plans.length !== PROFILE.length) throw new Error(`${plans.length} drafts, ${PROFILE.length} profiles`);

const sql = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const json = (v) => { const s = JSON.stringify(v); if (s.includes('$j$')) throw new Error('payload contains $j$'); return `$j$${s}$j$::jsonb`; };
async function run(q) {
  for (let i = 0; ; i++) {
    try { return await runSql(q); } catch (err) {
      if (i === 4 || !/fetch failed|ECONNRESET|\(5\d\d\)/i.test(`${err.message} ${err.cause?.code ?? ''}`)) throw err;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}
const [here, options, library, cats, settings, admins, photos] = await Promise.all([
  run('select slug from public.products'), run('select id, kind, slug from public.attribute_options'), run('select id, name, slug from public.notes'),
  run('select id, slug from public.categories'), run(`select key, value from public.settings where key like 'product_defaults.%' or key = 'samples.sample_size_ml'`),
  run(`select user_id from public.user_roles where role = 'admin' order by created_at limit 1`),
  run(`select v.size_ml, m.url from public.product_media m join public.product_variants v on v.id = m.variant_id join public.products p on p.id = m.product_id where p.slug = 'sauvage'`),
]);
const opt = (kind, slug) => options.find((o) => o.kind === kind && o.slug === slug)?.id ?? (() => { throw new Error(`Scent choice ${kind}/${slug} does not exist`); })();
const cat = (slug) => cats.find((c) => c.slug === slug)?.id ?? (() => { throw new Error(`Category ${slug} does not exist`); })();
const photo = (ml) => photos.find((x) => Number(x.size_ml) === ml)?.url ?? (() => { throw new Error(`No standard ${ml} ml photo`); })();
const findNote = (n) => library.find((x) => x.name.toLowerCase() === n.toLowerCase() || x.slug === slugify(n));
const attrs = (x) => {
  const [intensity, longevity, sillage] = x.strength.split('/');
  const one = (kind, slug, extra = {}) => ({ option_id: opt(kind, slug), kind, strength: null, is_primary: false, ...extra });
  return [
    one('family', x.fam, { is_primary: true }), ...x.acc.split(',').map((a) => { const [s, n] = a.split(' '); return one('accord', s, { strength: Number(n) }); }),
    one('gender', x.gender), one('concentration', 'extrait'), one('intensity', intensity), one('longevity', longevity), one('sillage', sillage),
    ...(x.sea === 'all' ? ['spring', 'summer', 'autumn', 'winter'] : x.sea.split(',')).map((s) => one('season', s)),
    ...x.tod.split(',').map((s) => one('time_of_day', s)), ...x.occ.split(',').map((s) => one('occasion', s)),
  ];
};
const todo = plans.filter((x) => !here.some((p) => p.slug === x.slug));
todo.forEach(attrs); // every scent choice must exist before anything is written
const newNotes = [...new Set(todo.flatMap((x) => x.notes.map((n) => n.name)))].filter((n) => !findNote(n));
console.log(`${plans.length} drafts, ${todo.length} to add. New notes (${newNotes.length}): ${newNotes.join(', ')}`);
if (DRY) { for (const x of plans) console.log(`${x.name} | ${x.sizes.map((s) => `${s.ml}=${s.price}${s.sale ? ` sale ${s.sale}` : ''}`).join(' ')} | ${x.gender} | ${x.inspired}`); process.exit(0); }

for (const name of newNotes) {
  const fam = FAMILY.find(([, re]) => re.test(name))?.[0];
  library.push((await run(`insert into public.notes (name, slug, family_option_id, position) values (${sql(name)}, ${sql(slugify(name))}, ${sql(fam ? opt('note_family', fam) : null)},
    (select coalesce(max(position), 0) + 1 from public.notes)) on conflict (slug) do update set name = excluded.name returning id, name, slug`))[0]);
}
const byKey = Object.fromEntries(settings.map((r) => [r.key, r.value]));
const defaults = Object.fromEntries(Object.entries(byKey).filter(([k, v]) => k.startsWith('product_defaults.') && v !== null && v !== '').map(([k, v]) => [k.replace('product_defaults.', ''), String(v)]));
const sampleMl = Number(byKey['samples.sample_size_ml'] ?? 5);
const claims = `select set_config('request.jwt.claims', ${sql(JSON.stringify({ sub: admins[0].user_id, role: 'authenticated' }))}, false);`;

async function add(x) {
  if ((await run(`select 1 from public.products where slug = ${sql(x.slug)}`)).length) return; // a save whose answer was lost
  const price = (s) => s.sale ?? s.price;
  const f = emptyProductForm(defaults);
  Object.assign(f, {
    slug: x.slug, name: x.name, short_description: x.prose.match(/^.*?[.](?= |$)/)[0], description: `<p>${esc(x.prose)}</p>`,
    primary_category_id: cat('inspired-perfumes'), category_ids: [cat(CATEGORY[x.gender])], concentration_note: 'Extrait de Parfum',
    perfumer: 'Saudagar Perfumers', launch_year: '2026', inspiration: `<p>${esc(x.inspired)}</p>`,
    how_to_wear: `<p>Spray on the neck and wrists. Best ${x.tod === 'day' ? 'during the day' : x.tod === 'night' ? 'in the evening' : 'day or evening'}.</p>`,
    seo_title: `${x.name} | Saudagar Perfumers`, seo_description: x.prose.match(/^.*?[.](?= |$)/)[0].slice(0, 160),
    admin_note: `Added on 28 Dec 2026 from a hidden draft on saudagarperfumers.in. Switched off: check it, then make it visible. Stock: 1 L to start; enter the real amount. ${LOOKALIKE[x.slug] ? `May be the same perfume as ${LOOKALIKE[x.slug]}, already in the shop. ` : ''}Filled in by the import, please check: accords, scent family, concentration, intensity, longevity, sillage, season, time of day, occasion, how to wear, perfumer, launch year, parcel weights.`,
    is_active: false, stock_unit: 'ml', liquid_amount: '1000', liquid_unit: 'ml', base_price: String(price(x.sizes[0])),
    compare_at_price: x.sizes[0].sale ? String(x.sizes[0].price) : '',
    notes: x.notes.map((n) => ({ note_id: findNote(n.name).id, tier: n.tier, position: n.position })), attributes: attrs(x),
  });
  f.variants = [
    ...x.sizes.map((s) => ({ ...emptyVariant(), size_ml: String(s.ml), label: `${s.ml} ml`, price: String(price(s)), compare_at_price: s.sale ? String(s.price) : '', weight_g: String(WEIGHT_G[s.ml]) })),
    { ...emptyVariant(), kind: 'sample', label: `${sampleMl} ml sample`, size_ml: String(sampleMl), in_sample_pool: true, weight_g: '15' },
  ];
  const payload = toSavePayload(f);
  payload.media = x.sizes.map((s) => ({ kind: 'image', url: photo(s.ml), alt: `${x.name} ${s.ml} ml`, variant_sku: payload.variants.find((v) => Number(v.size_ml) === s.ml && v.kind === 'retail').sku }));
  await runSql(`${claims} select public.save_product(${json(payload)}) as id;`);
}
const failed = [];
for (let i = 0; i < todo.length; i += 4) {
  await Promise.all(todo.slice(i, i + 4).map(async (x) => {
    try { await add(x); } catch (err) { failed.push(`${x.slug}: ${err.message.slice(0, 200)}`); }
  }));
}
const [done] = await run(`select count(*)::int as n, count(*) filter (where is_active)::int as visible from public.products where slug in (${plans.map((x) => sql(x.slug)).join(',')})`);
console.log(`In the store: ${done.n} of ${plans.length}, visible: ${done.visible}.`);
if (failed.length) { console.error(`Not added (${failed.length}), re-run to retry:\n${failed.join('\n')}`); process.exit(1); }

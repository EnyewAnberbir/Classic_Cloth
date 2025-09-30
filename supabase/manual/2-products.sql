-- Every piece of the showroom looks, with its colourways and sizes.
insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'atelier-cable-half-zip', 'Cable Half-Zip Sweater', c.id, 'A dense cable knit with a ribbed stand collar and a polished metal zip, cut to sit cleanly over a shirt and tie.', 28500, null, 'knit', null, '[{"name":"Taupe","hex":"#8f877d","image":"/showroom/taupe/sweater.png"},{"name":"Navy","hex":"#1b2238","image":"/showroom/navy/sweater.png"},{"name":"Burgundy","hex":"#4a1822","image":"/showroom/burgundy/sweater.png"},{"name":"Forest","hex":"#1f3d2c","image":"/showroom/navy/colors/sweater-forest.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['knitwear', 'atelier', 'cashmere blend']::text[], '70% merino wool, 30% cashmere, 7-gauge cable', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'atelier-poplin-shirt', 'Spread Collar Poplin Shirt', c.id, 'A crisp two-ply poplin with a softly structured spread collar and single-button barrel cuffs.', 16500, null, 'shirt', null, '[{"name":"White","hex":"#f7f7f5","image":"/showroom/navy/shirt.png"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/navy/colors/shirt-sky.webp"},{"name":"Ecru","hex":"#ece5d6","image":"/showroom/navy/colors/shirt-ecru.webp"},{"name":"Black","hex":"#151515","image":"/showroom/navy/colors/shirt-black.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['shirting', 'atelier']::text[], '100% two-ply cotton poplin, mother-of-pearl buttons', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'atelier-pleated-trouser', 'Pleated Wool Trouser', c.id, 'A single-pleat trouser in fine worsted wool, with a pressed crease and a gentle taper to the hem.', 24500, null, 'pants', null, '[{"name":"Black","hex":"#141414","image":"/showroom/taupe/trousers.png"},{"name":"Ivory","hex":"#ece8dc","image":"/showroom/navy/trousers.png"},{"name":"Charcoal","hex":"#2e2e30","image":"/showroom/burgundy/trousers.png"},{"name":"Navy","hex":"#1b2238","image":"/showroom/burgundy/colors/trousers-navy.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['tailoring', 'atelier', 'wool']::text[], '100% worsted wool, half-lined', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'atelier-silk-tie', 'Dotted Silk Tie', c.id, 'A seven-fold silk tie woven with a quiet dot, finished with hand-rolled edges.', 9500, null, 'tie', null, '[{"name":"Onyx Dot","hex":"#151515","image":"/showroom/taupe/tie.png"},{"name":"Midnight Micro-Dot","hex":"#1d2440","image":"/showroom/navy/tie.png"},{"name":"Black Pin-Dot","hex":"#0f0f0f","image":"/showroom/burgundy/tie.png"},{"name":"Burgundy Dot","hex":"#5a1a26","image":"/showroom/taupe/colors/tie-burgundy-dot.webp"}]'::jsonb, array['One size']::text[], array['accessories', 'atelier', 'silk']::text[], '100% woven mulberry silk, 7.5 cm blade', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'atelier-meridian-watch', 'Meridian 38 Watch', c.id, 'A slim 38 mm dress watch in gold-tone steel with a sunray dial and a sapphire crystal.', 89000, null, 'watch', null, '[{"name":"Onyx Dial","hex":"#1a1a1a","image":"/showroom/taupe/watch.png"},{"name":"Ivory Dial","hex":"#efe6cf","image":"/showroom/navy/watch.png"},{"name":"Silver Mesh","hex":"#c9c9c6","image":"/showroom/burgundy/watch.png"},{"name":"Rose Gold","hex":"#c98f78","image":"/showroom/navy/colors/watch-rose-gold.webp"}]'::jsonb, array['One size']::text[], array['accessories', 'atelier', 'watches']::text[], 'Gold-tone stainless steel, sapphire crystal, Swiss quartz movement', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'olive-nylon-bomber', 'Olive Nylon Bomber', c.id, 'A clean flight bomber with a two-way zip, ribbed collar and a utility pocket on the sleeve.', 49500, null, 'jacket', null, '[{"name":"Olive","hex":"#4f5a37","image":"/showroom/olive-bomber/bomber-jacket.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-bomber/colors/bomber-jacket-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/olive-bomber/colors/bomber-jacket-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/olive-bomber/colors/bomber-jacket-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'outerwear', 'showroom']::text[], 'Matte technical nylon, quilted lining, ribbed trims', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'stone-cotton-chino', 'Stone Cotton Chino', c.id, 'A slim, flat-front chino in brushed twill with a slight taper and a clean hem.', 19500, null, 'pants', null, '[{"name":"Stone","hex":"#ddd6c4","image":"/showroom/olive-bomber/trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-bomber/colors/trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/olive-bomber/colors/trousers-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/olive-bomber/colors/trousers-camel.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['men', 'tailoring', 'showroom']::text[], '100% garment-dyed cotton twill', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'court-leather-sneaker', 'Court Leather Sneaker', c.id, 'A minimal low-top in smooth white calf, stitched onto a quiet rubber sole.', 29500, null, 'shoes', null, '[{"name":"White","hex":"#f2f2ef","image":"/showroom/olive-bomber/sneakers.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-bomber/colors/sneakers-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/olive-bomber/colors/sneakers-tan.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/olive-bomber/colors/sneakers-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['men', 'footwear', 'showroom']::text[], 'Full-grain calf leather, rubber cupsole', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'meridian-40-steel-watch', 'Meridian 40 Steel Watch', c.id, 'A 40 mm steel watch with a sunray silver dial and a solid three-link bracelet.', 79000, null, 'watch', null, '[{"name":"Silver Dial","hex":"#c8c9c7","image":"/showroom/olive-bomber/watch.png"},{"name":"Gold","hex":"#c9a25a","image":"/showroom/olive-bomber/colors/watch-gold.webp"},{"name":"Gunmetal","hex":"#4a4b4e","image":"/showroom/olive-bomber/colors/watch-gunmetal.webp"},{"name":"Rose Gold","hex":"#c98f78","image":"/showroom/olive-bomber/colors/watch-rose-gold.webp"}]'::jsonb, array['One size']::text[], array['men', 'timepiece', 'showroom']::text[], 'Brushed stainless steel, sapphire crystal, Swiss quartz', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'charcoal-wool-overcoat', 'Charcoal Wool Overcoat', c.id, 'A single-breasted overcoat that falls below the knee, with notch lapels and a clean back vent.', 112000, null, 'coat', null, '[{"name":"Charcoal","hex":"#3a3a3b","image":"/showroom/charcoal-overcoat/overcoat.png"},{"name":"Black","hex":"#151515","image":"/showroom/charcoal-overcoat/colors/overcoat-black.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/charcoal-overcoat/colors/overcoat-camel.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/charcoal-overcoat/colors/overcoat-ivory.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'outerwear', 'showroom']::text[], '90% virgin wool, 10% cashmere, fully lined', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'merino-roll-neck', 'Merino Roll Neck', c.id, 'A fine-gauge roll neck that sits close to the body and layers cleanly under tailoring.', 22500, null, 'knit', null, '[{"name":"Black","hex":"#141414","image":"/showroom/charcoal-overcoat/turtleneck.png"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/charcoal-overcoat/colors/turtleneck-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/charcoal-overcoat/colors/turtleneck-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/charcoal-overcoat/colors/turtleneck-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'knitwear', 'showroom']::text[], '100% extra-fine merino, 14-gauge', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'slim-black-wool-trouser', 'Slim Black Wool Trouser', c.id, 'A flat-front trouser in fine worsted wool with a pressed crease and a narrow leg.', 23500, null, 'pants', null, '[{"name":"Black","hex":"#151515","image":"/showroom/charcoal-overcoat/trousers.png"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/charcoal-overcoat/colors/trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/charcoal-overcoat/colors/trousers-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/charcoal-overcoat/colors/trousers-charcoal.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['men', 'tailoring', 'showroom']::text[], '100% worsted wool, half-lined', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-leather-chelsea-boot', 'Black Leather Chelsea Boot', c.id, 'A sleek Chelsea boot in polished calf on a Goodyear-welted leather sole.', 49500, null, 'shoes', null, '[{"name":"Black","hex":"#111111","image":"/showroom/charcoal-overcoat/boots.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/charcoal-overcoat/colors/boots-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/charcoal-overcoat/colors/boots-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/charcoal-overcoat/colors/boots-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['men', 'footwear', 'showroom']::text[], 'Polished calf leather, elastic gussets, leather sole', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'washed-linen-shirt', 'Washed Linen Shirt', c.id, 'A relaxed linen shirt with a soft camp-leaning collar, washed for a lived-in hand.', 17500, null, 'shirt', null, '[{"name":"Ecru","hex":"#ece5d6","image":"/showroom/linen-sand/shirt.png"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/linen-sand/colors/shirt-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/linen-sand/colors/shirt-black.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/linen-sand/colors/shirt-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'shirting', 'showroom']::text[], '100% European linen, garment washed', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'pleated-sand-trouser', 'Pleated Sand Trouser', c.id, 'A double-pleated trouser with a high rise and turn-ups, cut generously through the thigh.', 24500, null, 'pants', null, '[{"name":"Sand","hex":"#d3c3a4","image":"/showroom/linen-sand/trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/linen-sand/colors/trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/linen-sand/colors/trousers-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/linen-sand/colors/trousers-camel.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['men', 'tailoring', 'showroom']::text[], 'Linen and cotton blend, double pleat', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'tan-penny-loafer', 'Tan Penny Loafer', c.id, 'A classic penny loafer in burnished tan calf with a hand-sewn apron toe.', 42500, null, 'shoes', null, '[{"name":"Tan","hex":"#9a5a2e","image":"/showroom/linen-sand/loafers.png"},{"name":"Black","hex":"#151515","image":"/showroom/linen-sand/colors/loafers-black.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/linen-sand/colors/loafers-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/linen-sand/colors/loafers-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['men', 'footwear', 'showroom']::text[], 'Hand-burnished calf leather, leather sole', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'riviera-leather-watch', 'Riviera Leather Watch', c.id, 'A 38 mm dress watch with an ivory dial and a cognac leather strap.', 64500, null, 'watch', null, '[{"name":"Ivory Dial","hex":"#efe8da","image":"/showroom/linen-sand/watch.png"},{"name":"Gold","hex":"#c9a25a","image":"/showroom/linen-sand/colors/watch-gold.webp"},{"name":"Gunmetal","hex":"#4a4b4e","image":"/showroom/linen-sand/colors/watch-gunmetal.webp"},{"name":"Rose Gold","hex":"#c98f78","image":"/showroom/linen-sand/colors/watch-rose-gold.webp"}]'::jsonb, array['One size']::text[], array['men', 'timepiece', 'showroom']::text[], 'Rose-gold-tone steel, Italian leather strap', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'forest-merino-quarter-zip', 'Forest Merino Quarter-Zip', c.id, 'A fine merino quarter zip with a stand collar and a slim, tailored body.', 26500, null, 'knit', null, '[{"name":"Forest","hex":"#1f3d2c","image":"/showroom/forest-green/sweater.png"},{"name":"Black","hex":"#151515","image":"/showroom/forest-green/colors/sweater-black.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/forest-green/colors/sweater-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/forest-green/colors/sweater-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'knitwear', 'showroom']::text[], '100% extra-fine merino, 12-gauge', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'oxford-button-down-shirt', 'Oxford Button-Down Shirt', c.id, 'A soft Oxford shirt with a rolled button-down collar and a curved hem.', 15500, null, 'shirt', null, '[{"name":"White","hex":"#f6f6f3","image":"/showroom/forest-green/shirt.png"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/forest-green/colors/shirt-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/forest-green/colors/shirt-black.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/forest-green/colors/shirt-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'shirting', 'showroom']::text[], '100% cotton Oxford cloth', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'navy-flannel-trouser', 'Navy Flannel Trouser', c.id, 'A straight trouser in brushed flannel with a pressed crease and side adjusters.', 24500, null, 'pants', null, '[{"name":"Navy","hex":"#1c2236","image":"/showroom/forest-green/trousers.png"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/forest-green/colors/trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/forest-green/colors/trousers-camel.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/forest-green/colors/trousers-ivory.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['men', 'tailoring', 'showroom']::text[], '100% wool flannel, half-lined', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'espresso-penny-loafer', 'Espresso Penny Loafer', c.id, 'A penny loafer in deep espresso calf, polished to a soft shine.', 42500, null, 'shoes', null, '[{"name":"Espresso","hex":"#3a2219","image":"/showroom/forest-green/loafers.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/forest-green/colors/loafers-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/forest-green/colors/loafers-white.webp"},{"name":"Grey","hex":"#8a8b8e","image":"/showroom/forest-green/colors/loafers-grey.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['men', 'footwear', 'showroom']::text[], 'Polished calf leather, leather sole', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'navy-wool-suit-jacket', 'Navy Wool Suit Jacket', c.id, 'A two-button jacket with natural shoulders, notch lapels and a half-canvas front.', 79500, null, 'jacket', null, '[{"name":"Navy","hex":"#1b2034","image":"/showroom/navy-suit/suit-jacket.png"},{"name":"Camel","hex":"#b4844f","image":"/showroom/navy-suit/colors/suit-jacket-camel.webp"},{"name":"Olive","hex":"#4f5332","image":"/showroom/navy-suit/colors/suit-jacket-olive.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/navy-suit/colors/suit-jacket-ivory.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'outerwear', 'showroom']::text[], 'Super 120s wool, half-canvassed', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'navy-wool-suit-trouser', 'Navy Wool Suit Trouser', c.id, 'The matching flat-front trouser, slim through the leg with a clean break.', 32500, null, 'pants', null, '[{"name":"Navy","hex":"#1b2034","image":"/showroom/navy-suit/suit-trousers.png"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/navy-suit/colors/suit-trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/navy-suit/colors/suit-trousers-camel.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/navy-suit/colors/suit-trousers-ivory.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['men', 'tailoring', 'showroom']::text[], 'Super 120s wool, half-lined', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'fine-twill-dress-shirt', 'Fine Twill Dress Shirt', c.id, 'A crisp twill shirt with a semi-spread collar, worn open or with a tie.', 16500, null, 'shirt', null, '[{"name":"White","hex":"#f8f8f6","image":"/showroom/navy-suit/shirt.png"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/navy-suit/colors/shirt-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/navy-suit/colors/shirt-black.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/navy-suit/colors/shirt-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'shirting', 'showroom']::text[], '100% two-ply cotton twill', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-oxford-shoe', 'Black Oxford Shoe', c.id, 'A cap-toe Oxford in black box calf, closed-laced and Goodyear welted.', 52500, null, 'shoes', null, '[{"name":"Black","hex":"#101010","image":"/showroom/navy-suit/shoes.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/navy-suit/colors/shoes-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/navy-suit/colors/shoes-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/navy-suit/colors/shoes-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['men', 'footwear', 'showroom']::text[], 'Box calf leather, Goodyear welted', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'tan-suede-zip-jacket', 'Tan Suede Zip Jacket', c.id, 'A soft suede jacket with a point collar, a full zip and an easy, cropped length.', 89500, null, 'jacket', null, '[{"name":"Tan","hex":"#a8835b","image":"/showroom/suede-black/jacket.png"},{"name":"Black","hex":"#151515","image":"/showroom/suede-black/colors/jacket-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/suede-black/colors/jacket-navy.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/suede-black/colors/jacket-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'outerwear', 'showroom']::text[], 'Goat suede, cupro lining', true, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-merino-crewneck', 'Black Merino Crewneck', c.id, 'A fine crewneck with ribbed trims, cut close for layering.', 19500, null, 'knit', null, '[{"name":"Black","hex":"#151515","image":"/showroom/suede-black/sweater.png"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/suede-black/colors/sweater-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/suede-black/colors/sweater-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/suede-black/colors/sweater-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['men', 'knitwear', 'showroom']::text[], '100% extra-fine merino, 12-gauge', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-slim-jean', 'Black Slim Jean', c.id, 'A slim, straight jean in deep black denim that keeps its colour.', 19500, null, 'pants', null, '[{"name":"Black","hex":"#161616","image":"/showroom/suede-black/jeans.png"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/suede-black/colors/jeans-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/suede-black/colors/jeans-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/suede-black/colors/jeans-charcoal.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['men', 'tailoring', 'showroom']::text[], 'Japanese stretch selvedge denim', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'polished-chelsea-boot', 'Polished Chelsea Boot', c.id, 'A Chelsea boot in polished calf on a lightweight, grippy sole.', 49500, null, 'shoes', null, '[{"name":"Black","hex":"#111111","image":"/showroom/suede-black/boots.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/suede-black/colors/boots-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/suede-black/colors/boots-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/suede-black/colors/boots-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['men', 'footwear', 'showroom']::text[], 'Polished calf leather, rubber-studded sole', false, true, true
from public.categories c where c.slug = 'men'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-cable-crewneck', 'Ivory Cable Crewneck', c.id, 'A relaxed cable crewneck in a soft wool and cashmere blend, made to be tucked or worn loose.', 29500, null, 'knit', null, '[{"name":"Ivory","hex":"#efe9dc","image":"/showroom/ivory-women/sweater.png"},{"name":"Black","hex":"#151515","image":"/showroom/ivory-women/colors/sweater-black.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/ivory-women/colors/sweater-camel.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/ivory-women/colors/sweater-navy.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'knitwear', 'showroom']::text[], 'Wool and cashmere blend, hand-linked', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-straight-trouser', 'Black Straight Trouser', c.id, 'A high-rise straight trouser with a sharp pressed crease that falls to the ankle.', 22500, null, 'pants', null, '[{"name":"Black","hex":"#151515","image":"/showroom/ivory-women/trousers.png"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/ivory-women/colors/trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/ivory-women/colors/trousers-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/ivory-women/colors/trousers-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'tailoring', 'showroom']::text[], 'Wool-blend crepe, pressed crease', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'horsebit-leather-loafer', 'Horsebit Leather Loafer', c.id, 'A slim black loafer with a polished horsebit and a leather sole.', 49500, null, 'shoes', null, '[{"name":"Black","hex":"#121212","image":"/showroom/ivory-women/loafers.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/ivory-women/colors/loafers-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/ivory-women/colors/loafers-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/ivory-women/colors/loafers-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Calf leather, gold-tone hardware', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'tan-top-handle-bag', 'Tan Top-Handle Bag', c.id, 'A structured top-handle bag with a detachable strap and a leather tag.', 89500, null, 'bag', null, '[{"name":"Tan","hex":"#b07a4a","image":"/showroom/ivory-women/handbag.png"},{"name":"Black","hex":"#151515","image":"/showroom/ivory-women/colors/handbag-black.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/ivory-women/colors/handbag-cream.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/ivory-women/colors/handbag-burgundy.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Pebbled calf leather, suede-lined', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-silk-satin-blouse', 'Black Silk Satin Blouse', c.id, 'A fluid silk blouse with a soft collar and full sleeves gathered into a deep cuff.', 29500, null, 'shirt', null, '[{"name":"Black","hex":"#121212","image":"/showroom/black-satin-women/blouse.png"},{"name":"White","hex":"#f6f6f3","image":"/showroom/black-satin-women/colors/blouse-white.webp"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/black-satin-women/colors/blouse-sky.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/black-satin-women/colors/blouse-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'shirting', 'showroom']::text[], '100% silk charmeuse', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-wide-leg-trouser', 'Ivory Wide-Leg Trouser', c.id, 'A high-rise trouser that falls wide to the floor from a clean, flat front.', 26500, null, 'pants', null, '[{"name":"Ivory","hex":"#ece6d8","image":"/showroom/black-satin-women/trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/black-satin-women/colors/trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/black-satin-women/colors/trousers-navy.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/black-satin-women/colors/trousers-stone.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'tailoring', 'showroom']::text[], 'Wool twill, high rise', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-pointed-pump', 'Black Pointed Pump', c.id, 'A pointed pump in smooth black calf on a slim 90 mm heel.', 45500, null, 'shoes', null, '[{"name":"Black","hex":"#101010","image":"/showroom/black-satin-women/heels.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/black-satin-women/colors/heels-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/black-satin-women/colors/heels-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/black-satin-women/colors/heels-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Calf leather, 90 mm heel', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-structured-top-handle-bag', 'Black Structured Top-Handle Bag', c.id, 'A compact structured bag with a turn-lock closure and a detachable shoulder strap.', 112000, null, 'bag', null, '[{"name":"Black","hex":"#121212","image":"/showroom/black-satin-women/handbag.png"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/black-satin-women/colors/handbag-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/black-satin-women/colors/handbag-cream.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/black-satin-women/colors/handbag-burgundy.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Box calf leather, gold-tone turn-lock', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'oversized-charcoal-blazer', 'Oversized Charcoal Blazer', c.id, 'A relaxed single-breasted blazer with dropped shoulders and a long line.', 59500, null, 'jacket', null, '[{"name":"Charcoal","hex":"#36363a","image":"/showroom/charcoal-women/blazer.png"},{"name":"Black","hex":"#151515","image":"/showroom/charcoal-women/colors/blazer-black.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/charcoal-women/colors/blazer-camel.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/charcoal-women/colors/blazer-ivory.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'outerwear', 'showroom']::text[], 'Wool flannel, half-lined', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'grey-pleated-wide-trouser', 'Grey Pleated Wide Trouser', c.id, 'A double-pleated wide trouser in soft grey flannel with a fluid fall.', 25500, null, 'pants', null, '[{"name":"Grey","hex":"#6d6e72","image":"/showroom/charcoal-women/trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/charcoal-women/colors/trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/charcoal-women/colors/trousers-navy.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/charcoal-women/colors/trousers-stone.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'tailoring', 'showroom']::text[], 'Wool flannel, double pleat', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'white-leather-sneaker', 'White Leather Sneaker', c.id, 'A pared-back sneaker in soft white nappa on a slim cupsole.', 27500, null, 'shoes', null, '[{"name":"White","hex":"#f2f2ef","image":"/showroom/charcoal-women/sneakers.png"},{"name":"Black","hex":"#151515","image":"/showroom/charcoal-women/colors/sneakers-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/charcoal-women/colors/sneakers-tan.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/charcoal-women/colors/sneakers-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Nappa leather, rubber cupsole', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'grey-leather-hobo-bag', 'Grey Leather Hobo Bag', c.id, 'A slouchy crescent hobo in grained grey leather, worn on the shoulder.', 79500, null, 'bag', null, '[{"name":"Grey","hex":"#8c8c8a","image":"/showroom/charcoal-women/handbag.png"},{"name":"Black","hex":"#151515","image":"/showroom/charcoal-women/colors/handbag-black.webp"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/charcoal-women/colors/handbag-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/charcoal-women/colors/handbag-cream.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Soft grained leather, magnetic closure', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'camel-belted-trench', 'Camel Belted Trench', c.id, 'A double-breasted trench with storm flaps, a belted waist and a full length.', 98500, null, 'coat', null, '[{"name":"Camel","hex":"#b88a57","image":"/showroom/camel-trench-women/trench-coat.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-trench-women/colors/trench-coat-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/camel-trench-women/colors/trench-coat-navy.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/camel-trench-women/colors/trench-coat-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'outerwear', 'showroom']::text[], 'Water-repellent cotton gabardine', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'indigo-straight-jean', 'Indigo Straight Jean', c.id, 'A high-rise straight jean in a deep rinse, cut to sit just above the ankle.', 19500, null, 'pants', null, '[{"name":"Indigo","hex":"#1f2a44","image":"/showroom/camel-trench-women/jeans.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-trench-women/colors/jeans-black.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/camel-trench-women/colors/jeans-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/camel-trench-women/colors/jeans-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'tailoring', 'showroom']::text[], 'Rigid cotton denim', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'brown-leather-ankle-boot', 'Brown Leather Ankle Boot', c.id, 'An ankle boot in rich brown calf with a side zip and a steady block heel.', 52500, null, 'shoes', null, '[{"name":"Brown","hex":"#5a3420","image":"/showroom/camel-trench-women/boots.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-trench-women/colors/boots-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/camel-trench-women/colors/boots-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/camel-trench-women/colors/boots-white.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Calf leather, 60 mm block heel', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'brown-domed-bag', 'Brown Domed Bag', c.id, 'A domed top-handle bag with a zip closure and an adjustable strap.', 89500, null, 'bag', null, '[{"name":"Brown","hex":"#5c3522","image":"/showroom/camel-trench-women/handbag.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-trench-women/colors/handbag-black.webp"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/camel-trench-women/colors/handbag-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/camel-trench-women/colors/handbag-cream.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Saffiano leather, gold-tone hardware', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'burgundy-rib-roll-neck', 'Burgundy Rib Roll Neck', c.id, 'A fitted roll neck in a fine rib that holds its shape through the day.', 24500, null, 'knit', null, '[{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/burgundy-women/turtleneck.png"},{"name":"Black","hex":"#151515","image":"/showroom/burgundy-women/colors/turtleneck-black.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/burgundy-women/colors/turtleneck-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/burgundy-women/colors/turtleneck-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'knitwear', 'showroom']::text[], 'Merino and cashmere blend, fine rib', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-wool-midi-skirt', 'Black Wool Midi Skirt', c.id, 'A full, circle-cut midi skirt with a high waist and a soft, swinging hem.', 29500, null, 'skirt', null, '[{"name":"Black","hex":"#131313","image":"/showroom/burgundy-women/skirt.png"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/burgundy-women/colors/skirt-ivory.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/burgundy-women/colors/skirt-navy.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/burgundy-women/colors/skirt-burgundy.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'skirts', 'showroom']::text[], 'Wool crepe, fully lined', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-knee-high-boot', 'Black Knee-High Boot', c.id, 'A sleek knee-high boot in soft nappa on a slender heel.', 69500, null, 'shoes', null, '[{"name":"Black","hex":"#101010","image":"/showroom/burgundy-women/boots.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/burgundy-women/colors/boots-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/burgundy-women/colors/boots-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/burgundy-women/colors/boots-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Nappa leather, 85 mm heel', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-envelope-clutch', 'Black Envelope Clutch', c.id, 'A slim envelope clutch with a magnetic flap, sized for the essentials.', 49500, null, 'bag', null, '[{"name":"Black","hex":"#111111","image":"/showroom/burgundy-women/clutch.png"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/burgundy-women/colors/clutch-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/burgundy-women/colors/clutch-cream.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/burgundy-women/colors/clutch-burgundy.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Smooth calf leather', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'sage-silk-blouse', 'Sage Silk Blouse', c.id, 'A soft silk blouse with a point collar, covered buttons and a fluid drape.', 29500, null, 'shirt', null, '[{"name":"Sage","hex":"#a9b596","image":"/showroom/sage-women/blouse.png"},{"name":"White","hex":"#f6f6f3","image":"/showroom/sage-women/colors/blouse-white.webp"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/sage-women/colors/blouse-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/sage-women/colors/blouse-black.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'shirting', 'showroom']::text[], '100% silk satin', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-pleated-midi-skirt', 'Ivory Pleated Midi Skirt', c.id, 'A sunray-pleated midi skirt that moves with every step.', 27500, null, 'skirt', null, '[{"name":"Ivory","hex":"#eee8da","image":"/showroom/sage-women/skirt.png"},{"name":"Black","hex":"#151515","image":"/showroom/sage-women/colors/skirt-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/sage-women/colors/skirt-navy.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/sage-women/colors/skirt-burgundy.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'skirts', 'showroom']::text[], 'Sunray-pleated crepe', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'nude-pointed-pump', 'Nude Pointed Pump', c.id, 'A pointed pump in a soft nude calf on a slim heel.', 45500, null, 'shoes', null, '[{"name":"Nude","hex":"#e0c8a8","image":"/showroom/sage-women/heels.png"},{"name":"Black","hex":"#151515","image":"/showroom/sage-women/colors/heels-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/sage-women/colors/heels-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/sage-women/colors/heels-white.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/sage-women/colors/heels-burgundy.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Calf leather, 90 mm heel', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'cream-top-handle-bag', 'Cream Top-Handle Bag', c.id, 'A small top-handle bag with a polished clasp and a removable strap.', 92500, null, 'bag', null, '[{"name":"Cream","hex":"#efe7d6","image":"/showroom/sage-women/handbag.png"},{"name":"Black","hex":"#151515","image":"/showroom/sage-women/colors/handbag-black.webp"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/sage-women/colors/handbag-tan.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/sage-women/colors/handbag-burgundy.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Smooth calf leather, gold-tone clasp', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'navy-double-breasted-blazer', 'Navy Double-Breasted Blazer', c.id, 'A sharp double-breasted blazer with peak lapels and engraved brass buttons.', 64500, null, 'jacket', null, '[{"name":"Navy","hex":"#1a2036","image":"/showroom/navy-blazer-women/blazer.png"},{"name":"Camel","hex":"#b4844f","image":"/showroom/navy-blazer-women/colors/blazer-camel.webp"},{"name":"Olive","hex":"#4f5332","image":"/showroom/navy-blazer-women/colors/blazer-olive.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/navy-blazer-women/colors/blazer-ivory.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'outerwear', 'showroom']::text[], 'Wool barathea, brass buttons', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-tailored-trouser', 'Ivory Tailored Trouser', c.id, 'A straight, high-rise trouser in ivory gabardine with a pressed crease.', 24500, null, 'pants', null, '[{"name":"Ivory","hex":"#ede7d9","image":"/showroom/navy-blazer-women/trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/navy-blazer-women/colors/trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/navy-blazer-women/colors/trousers-navy.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/navy-blazer-women/colors/trousers-stone.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'tailoring', 'showroom']::text[], 'Wool gabardine, pressed crease', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'brown-leather-ballet-flat', 'Brown Leather Ballet Flat', c.id, 'A classic ballet flat in brown calf, finished with a slim bow.', 34500, null, 'shoes', null, '[{"name":"Brown","hex":"#6a3d24","image":"/showroom/navy-blazer-women/flats.png"},{"name":"Black","hex":"#151515","image":"/showroom/navy-blazer-women/colors/flats-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/navy-blazer-women/colors/flats-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/navy-blazer-women/colors/flats-white.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Soft calf leather, bow detail', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'cognac-leather-tote', 'Cognac Leather Tote', c.id, 'A roomy tote in cognac leather with rolled handles and side gussets.', 84500, null, 'bag', null, '[{"name":"Cognac","hex":"#9c5a2c","image":"/showroom/navy-blazer-women/handbag.png"},{"name":"Black","hex":"#151515","image":"/showroom/navy-blazer-women/colors/handbag-black.webp"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/navy-blazer-women/colors/handbag-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/navy-blazer-women/colors/handbag-cream.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Grained calf leather', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-draped-midi-dress', 'Black Draped Midi Dress', c.id, 'A sleeveless midi dress with a draped bodice and a column skirt.', 69500, null, 'dress', null, '[{"name":"Black","hex":"#111111","image":"/showroom/black-evening-women/dress.png"},{"name":"Navy","hex":"#1b2238","image":"/showroom/black-evening-women/colors/dress-navy.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/black-evening-women/colors/dress-burgundy.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/black-evening-women/colors/dress-ivory.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['women', 'dresses', 'showroom']::text[], 'Matte jersey crepe, fully lined', true, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-leather-clutch', 'Black Leather Clutch', c.id, 'A slim envelope clutch in polished black calf.', 45500, null, 'bag', null, '[{"name":"Black","hex":"#111111","image":"/showroom/black-evening-women/clutch.png"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/black-evening-women/colors/clutch-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/black-evening-women/colors/clutch-cream.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/black-evening-women/colors/clutch-burgundy.webp"}]'::jsonb, array['One size']::text[], array['women', 'leather goods', 'showroom']::text[], 'Smooth calf leather', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'gold-dome-hoop-earrings', 'Gold Dome Hoop Earrings', c.id, 'Sculptural dome hoops with a high polish and a hinged closure.', 24500, null, 'jewellery', null, '[{"name":"Gold","hex":"#c9a25a","image":"/showroom/black-evening-women/earrings.png"},{"name":"Silver","hex":"#c8c9c7","image":"/showroom/black-evening-women/colors/earrings-silver.webp"},{"name":"Black","hex":"#1a1a1a","image":"/showroom/black-evening-women/colors/earrings-black.webp"},{"name":"Pearl","hex":"#efece4","image":"/showroom/black-evening-women/colors/earrings-pearl.webp"}]'::jsonb, array['One size']::text[], array['women', 'jewellery', 'showroom']::text[], '18k gold-plated sterling silver', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-strappy-sandal', 'Black Strappy Sandal', c.id, 'A barely-there sandal with an ankle strap on a fine 100 mm heel.', 42500, null, 'shoes', null, '[{"name":"Black","hex":"#101010","image":"/showroom/black-evening-women/sandals.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/black-evening-women/colors/sandals-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/black-evening-women/colors/sandals-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/black-evening-women/colors/sandals-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['women', 'footwear', 'showroom']::text[], 'Calf leather, 100 mm heel', false, true, true
from public.categories c where c.slug = 'women'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-tailored-blazer', 'Ivory Tailored Blazer', c.id, 'A single-button blazer with a nipped waist and soft shoulders.', 59500, null, 'jacket', null, '[{"name":"Ivory","hex":"#ece6d8","image":"/showroom/monochrome-couple/her-blazer.png"},{"name":"Black","hex":"#151515","image":"/showroom/monochrome-couple/colors/her-blazer-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/monochrome-couple/colors/her-blazer-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/monochrome-couple/colors/her-blazer-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'outerwear', 'showroom']::text[], 'Wool crepe, half-lined', true, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-wide-trouser', 'Black Wide Trouser', c.id, 'A high-rise trouser that falls wide from the hip.', 24500, null, 'pants', null, '[{"name":"Black","hex":"#131313","image":"/showroom/monochrome-couple/her-trousers.png"},{"name":"Navy","hex":"#1b2238","image":"/showroom/monochrome-couple/colors/her-trousers-navy.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/monochrome-couple/colors/her-trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/monochrome-couple/colors/her-trousers-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'tailoring', 'showroom']::text[], 'Wool crepe, high rise', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-cashmere-roll-neck', 'Black Cashmere Roll Neck', c.id, 'A cashmere roll neck with a relaxed collar and ribbed trims.', 34500, null, 'knit', null, '[{"name":"Black","hex":"#141414","image":"/showroom/monochrome-couple/his-turtleneck.png"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/monochrome-couple/colors/his-turtleneck-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/monochrome-couple/colors/his-turtleneck-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/monochrome-couple/colors/his-turtleneck-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'knitwear', 'showroom']::text[], '100% cashmere, 12-gauge', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-wool-trouser', 'Ivory Wool Trouser', c.id, 'A straight ivory trouser with a pressed crease and a clean hem.', 24500, null, 'pants', null, '[{"name":"Ivory","hex":"#ece6d8","image":"/showroom/monochrome-couple/his-trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/monochrome-couple/colors/his-trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/monochrome-couple/colors/his-trousers-navy.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/monochrome-couple/colors/his-trousers-stone.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['couple', 'tailoring', 'showroom']::text[], 'Wool gabardine, half-lined', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-penny-loafer', 'Black Penny Loafer', c.id, 'A classic penny loafer in polished black calf with a moccasin toe.', 42500, null, 'shoes', null, '[{"name":"Black","hex":"#121212","image":"/showroom/monochrome-couple/his-loafers.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/monochrome-couple/colors/his-loafers-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/monochrome-couple/colors/his-loafers-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/monochrome-couple/colors/his-loafers-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['couple', 'footwear', 'showroom']::text[], 'Polished calf leather, leather sole', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'camel-belted-wrap-coat', 'Camel Belted Wrap Coat', c.id, 'A wrap coat with a shawl collar and a tie belt, finished by hand.', 109500, null, 'coat', null, '[{"name":"Camel","hex":"#b4844f","image":"/showroom/camel-couple/her-coat.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-couple/colors/her-coat-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/camel-couple/colors/her-coat-navy.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/camel-couple/colors/her-coat-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'outerwear', 'showroom']::text[], 'Double-faced wool and cashmere', true, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'cream-a-line-midi-skirt', 'Cream A-Line Midi Skirt', c.id, 'A soft A-line midi skirt with a high waist and an easy movement.', 26500, null, 'skirt', null, '[{"name":"Cream","hex":"#ede4d0","image":"/showroom/camel-couple/her-skirt.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-couple/colors/her-skirt-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/camel-couple/colors/her-skirt-navy.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/camel-couple/colors/her-skirt-burgundy.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'skirts', 'showroom']::text[], 'Wool blend, fully lined', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'ivory-heeled-boot', 'Ivory Heeled Boot', c.id, 'A mid-calf boot in ivory calf with a pointed toe and a sculpted block heel.', 59500, null, 'shoes', null, '[{"name":"Ivory","hex":"#ece6d8","image":"/showroom/camel-couple/her-boots.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-couple/colors/her-boots-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/camel-couple/colors/her-boots-tan.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/camel-couple/colors/her-boots-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['couple', 'footwear', 'showroom']::text[], 'Smooth calf leather, block heel', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'camel-wool-overcoat', 'Camel Wool Overcoat', c.id, 'A single-breasted overcoat with notch lapels and a knee length.', 115000, null, 'coat', null, '[{"name":"Camel","hex":"#b4844f","image":"/showroom/camel-couple/his-coat.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-couple/colors/his-coat-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/camel-couple/colors/his-coat-navy.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/camel-couple/colors/his-coat-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'outerwear', 'showroom']::text[], '90% wool, 10% cashmere, fully lined', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'cream-crewneck-sweater', 'Cream Crewneck Sweater', c.id, 'A soft crewneck with a brushed finish and a relaxed fit.', 24500, null, 'knit', null, '[{"name":"Cream","hex":"#ece4d2","image":"/showroom/camel-couple/his-sweater.png"},{"name":"Black","hex":"#151515","image":"/showroom/camel-couple/colors/his-sweater-black.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/camel-couple/colors/his-sweater-camel.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/camel-couple/colors/his-sweater-navy.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'knitwear', 'showroom']::text[], 'Merino and alpaca blend', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'espresso-leather-derby', 'Espresso Leather Derby', c.id, 'A plain-toe derby in deep espresso calf with open lacing.', 44500, null, 'shoes', null, '[{"name":"Espresso","hex":"#2e1d16","image":"/showroom/camel-couple/his-shoes.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/camel-couple/colors/his-shoes-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/camel-couple/colors/his-shoes-white.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/camel-couple/colors/his-shoes-burgundy.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['couple', 'footwear', 'showroom']::text[], 'Polished calf leather, Goodyear-welted sole', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'navy-sleeveless-midi-dress', 'Navy Sleeveless Midi Dress', c.id, 'A sleeveless midi dress with a fitted bodice and a full, pleated skirt.', 49500, null, 'dress', null, '[{"name":"Navy","hex":"#1b2238","image":"/showroom/navy-summer-couple/her-dress.png"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/navy-summer-couple/colors/her-dress-burgundy.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/navy-summer-couple/colors/her-dress-ivory.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/navy-summer-couple/colors/her-dress-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'dresses', 'showroom']::text[], 'Cotton poplin, fully lined', true, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'white-leather-ballet-flat', 'White Leather Ballet Flat', c.id, 'A soft ballet flat in white calf with a gentle almond toe.', 32500, null, 'shoes', null, '[{"name":"White","hex":"#f1efe9","image":"/showroom/navy-summer-couple/her-flats.png"},{"name":"Black","hex":"#151515","image":"/showroom/navy-summer-couple/colors/her-flats-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/navy-summer-couple/colors/her-flats-tan.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/navy-summer-couple/colors/her-flats-espresso.webp"}]'::jsonb, array['36', '37', '38', '39', '40', '41']::text[], array['couple', 'footwear', 'showroom']::text[], 'Soft calf leather', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'white-linen-shirt', 'White Linen Shirt', c.id, 'A crisp linen shirt with a spread collar, worn open at the neck.', 16500, null, 'shirt', null, '[{"name":"White","hex":"#f5f4ef","image":"/showroom/navy-summer-couple/his-shirt.png"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/navy-summer-couple/colors/his-shirt-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/navy-summer-couple/colors/his-shirt-black.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/navy-summer-couple/colors/his-shirt-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'shirting', 'showroom']::text[], '100% European linen', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'navy-cotton-trouser', 'Navy Cotton Trouser', c.id, 'A slim navy trouser in a light cotton twill for warm days.', 19500, null, 'pants', null, '[{"name":"Navy","hex":"#1b2238","image":"/showroom/navy-summer-couple/his-trousers.png"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/navy-summer-couple/colors/his-trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/navy-summer-couple/colors/his-trousers-camel.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/navy-summer-couple/colors/his-trousers-ivory.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['couple', 'tailoring', 'showroom']::text[], 'Cotton twill, flat front', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'white-leather-slip-on', 'White Leather Slip-On', c.id, 'A clean slip-on in white calf with an apron toe and a light sole.', 29500, null, 'shoes', null, '[{"name":"White","hex":"#f2f1ec","image":"/showroom/navy-summer-couple/his-loafers.png"},{"name":"Black","hex":"#151515","image":"/showroom/navy-summer-couple/colors/his-loafers-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/navy-summer-couple/colors/his-loafers-tan.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/navy-summer-couple/colors/his-loafers-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['couple', 'footwear', 'showroom']::text[], 'Soft calf leather, rubber sole', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'olive-v-neck-cardigan', 'Olive V-Neck Cardigan', c.id, 'A fine V-neck cardigan with horn buttons and ribbed trims.', 24500, null, 'knit', null, '[{"name":"Olive","hex":"#4f5332","image":"/showroom/olive-sand-couple/her-cardigan.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-sand-couple/colors/her-cardigan-black.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/olive-sand-couple/colors/her-cardigan-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/olive-sand-couple/colors/her-cardigan-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'knitwear', 'showroom']::text[], 'Merino wool, 12-gauge', true, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'sand-pleated-trouser', 'Sand Pleated Trouser', c.id, 'A double-pleated trouser that falls straight and wide.', 23500, null, 'pants', null, '[{"name":"Sand","hex":"#d6c6a5","image":"/showroom/olive-sand-couple/her-trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-sand-couple/colors/her-trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/olive-sand-couple/colors/her-trousers-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/olive-sand-couple/colors/her-trousers-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'tailoring', 'showroom']::text[], 'Cotton and linen blend, double pleat', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'olive-wool-overshirt', 'Olive Wool Overshirt', c.id, 'A shirt-jacket in brushed twill with two chest pockets and a boxy cut.', 29500, null, 'shirt', null, '[{"name":"Olive","hex":"#4f5332","image":"/showroom/olive-sand-couple/his-overshirt.png"},{"name":"White","hex":"#f6f6f3","image":"/showroom/olive-sand-couple/colors/his-overshirt-white.webp"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/olive-sand-couple/colors/his-overshirt-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/olive-sand-couple/colors/his-overshirt-black.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'shirting', 'showroom']::text[], 'Brushed wool twill', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'sand-cotton-chino', 'Sand Cotton Chino', c.id, 'A tapered chino in soft sand twill.', 19500, null, 'pants', null, '[{"name":"Sand","hex":"#d6c6a5","image":"/showroom/olive-sand-couple/his-trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-sand-couple/colors/his-trousers-black.webp"},{"name":"Navy","hex":"#1b2238","image":"/showroom/olive-sand-couple/colors/his-trousers-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/olive-sand-couple/colors/his-trousers-camel.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['couple', 'tailoring', 'showroom']::text[], 'Garment-dyed cotton twill', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'cream-leather-sneaker', 'Cream Leather Sneaker', c.id, 'A low lace-up sneaker in cream calf on a quiet rubber sole.', 27500, null, 'shoes', null, '[{"name":"Cream","hex":"#ebe5d8","image":"/showroom/olive-sand-couple/his-sneakers.png"},{"name":"Black","hex":"#151515","image":"/showroom/olive-sand-couple/colors/his-sneakers-black.webp"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/olive-sand-couple/colors/his-sneakers-tan.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/olive-sand-couple/colors/his-sneakers-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['couple', 'footwear', 'showroom']::text[], 'Full-grain calf leather, rubber cupsole', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'burgundy-satin-blouse', 'Burgundy Satin Blouse', c.id, 'A fluid satin blouse with a soft collar and long cuffed sleeves.', 27500, null, 'shirt', null, '[{"name":"Burgundy","hex":"#5b1a27","image":"/showroom/burgundy-charcoal-couple/her-blouse.png"},{"name":"White","hex":"#f6f6f3","image":"/showroom/burgundy-charcoal-couple/colors/her-blouse-white.webp"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/burgundy-charcoal-couple/colors/her-blouse-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/burgundy-charcoal-couple/colors/her-blouse-black.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'shirting', 'showroom']::text[], 'Silk-blend satin', true, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'charcoal-flared-midi-skirt', 'Charcoal Flared Midi Skirt', c.id, 'A flared midi skirt in charcoal flannel with a fitted waist.', 26500, null, 'skirt', null, '[{"name":"Charcoal","hex":"#38383b","image":"/showroom/burgundy-charcoal-couple/her-skirt.png"},{"name":"Black","hex":"#151515","image":"/showroom/burgundy-charcoal-couple/colors/her-skirt-black.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/burgundy-charcoal-couple/colors/her-skirt-ivory.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/burgundy-charcoal-couple/colors/her-skirt-burgundy.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'skirts', 'showroom']::text[], 'Wool flannel, fully lined', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'burgundy-merino-half-zip', 'Burgundy Merino Half-Zip', c.id, 'A fine half-zip with a ribbed stand collar and a slim body.', 24500, null, 'knit', null, '[{"name":"Burgundy","hex":"#5b1a27","image":"/showroom/burgundy-charcoal-couple/his-sweater.png"},{"name":"Black","hex":"#151515","image":"/showroom/burgundy-charcoal-couple/colors/his-sweater-black.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/burgundy-charcoal-couple/colors/his-sweater-ivory.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/burgundy-charcoal-couple/colors/his-sweater-camel.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'knitwear', 'showroom']::text[], '100% extra-fine merino', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'charcoal-wool-trouser', 'Charcoal Wool Trouser', c.id, 'A straight trouser in charcoal wool with a pressed crease.', 24500, null, 'pants', null, '[{"name":"Charcoal","hex":"#38383b","image":"/showroom/burgundy-charcoal-couple/his-trousers.png"},{"name":"Black","hex":"#151515","image":"/showroom/burgundy-charcoal-couple/colors/his-trousers-black.webp"},{"name":"Stone","hex":"#d6cdb8","image":"/showroom/burgundy-charcoal-couple/colors/his-trousers-stone.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/burgundy-charcoal-couple/colors/his-trousers-camel.webp"}]'::jsonb, array['28', '30', '32', '34', '36', '38']::text[], array['couple', 'tailoring', 'showroom']::text[], 'Worsted wool, half-lined', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-satin-slip-gown', 'Black Satin Slip Gown', c.id, 'A floor-length slip gown cut on the bias, with fine straps and a soft cowl.', 129500, null, 'dress', null, '[{"name":"Black","hex":"#101010","image":"/showroom/black-tie-couple/her-gown.png"},{"name":"Navy","hex":"#1b2238","image":"/showroom/black-tie-couple/colors/her-gown-navy.webp"},{"name":"Burgundy","hex":"#5a1a26","image":"/showroom/black-tie-couple/colors/her-gown-burgundy.webp"},{"name":"Ivory","hex":"#ece6d8","image":"/showroom/black-tie-couple/colors/her-gown-ivory.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL']::text[], array['couple', 'dresses', 'showroom']::text[], 'Silk satin, bias cut', true, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'gold-metallic-clutch', 'Gold Metallic Clutch', c.id, 'A rigid frame clutch in hammered gold leather with a clasp closure.', 59500, null, 'bag', null, '[{"name":"Gold","hex":"#c8a45e","image":"/showroom/black-tie-couple/her-clutch.png"},{"name":"Black","hex":"#151515","image":"/showroom/black-tie-couple/colors/her-clutch-black.webp"},{"name":"Tan","hex":"#b07a4a","image":"/showroom/black-tie-couple/colors/her-clutch-tan.webp"},{"name":"Cream","hex":"#efe7d6","image":"/showroom/black-tie-couple/colors/her-clutch-cream.webp"}]'::jsonb, array['One size']::text[], array['couple', 'leather goods', 'showroom']::text[], 'Metallic leather, frame closure', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'satin-lapel-dinner-jacket', 'Satin Lapel Dinner Jacket', c.id, 'A single-button dinner jacket with peak satin lapels and jetted pockets.', 99500, null, 'jacket', null, '[{"name":"Black","hex":"#101010","image":"/showroom/black-tie-couple/his-jacket.png"},{"name":"Navy","hex":"#1b2238","image":"/showroom/black-tie-couple/colors/his-jacket-navy.webp"},{"name":"Camel","hex":"#b4844f","image":"/showroom/black-tie-couple/colors/his-jacket-camel.webp"},{"name":"Charcoal","hex":"#38383b","image":"/showroom/black-tie-couple/colors/his-jacket-charcoal.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'outerwear', 'showroom']::text[], 'Wool barathea, silk satin lapels', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'white-dress-shirt', 'White Dress Shirt', c.id, 'A crisp dress shirt with a spread collar and French cuffs.', 18500, null, 'shirt', null, '[{"name":"White","hex":"#f8f8f6","image":"/showroom/black-tie-couple/his-shirt.png"},{"name":"Sky","hex":"#c9d8ea","image":"/showroom/black-tie-couple/colors/his-shirt-sky.webp"},{"name":"Black","hex":"#151515","image":"/showroom/black-tie-couple/colors/his-shirt-black.webp"},{"name":"Sage","hex":"#a9b596","image":"/showroom/black-tie-couple/colors/his-shirt-sage.webp"}]'::jsonb, array['XS', 'S', 'M', 'L', 'XL', 'XXL']::text[], array['couple', 'shirting', 'showroom']::text[], 'Two-ply cotton poplin', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();

insert into public.products (slug, name, category_id, description, price_cents, compare_at_cents, silhouette, pair_silhouette, colors, sizes, tags, materials, is_featured, is_new, is_active)
select 'black-patent-derby', 'Black Patent Derby', c.id, 'A sleek evening derby in black patent calf with a plain toe.', 49500, null, 'shoes', null, '[{"name":"Black","hex":"#0e0e0e","image":"/showroom/black-tie-couple/his-shoes.png"},{"name":"Tan","hex":"#9a5a2e","image":"/showroom/black-tie-couple/colors/his-shoes-tan.webp"},{"name":"White","hex":"#f2f2ef","image":"/showroom/black-tie-couple/colors/his-shoes-white.webp"},{"name":"Espresso","hex":"#3a2219","image":"/showroom/black-tie-couple/colors/his-shoes-espresso.webp"}]'::jsonb, array['40', '41', '42', '43', '44', '45', '46']::text[], array['couple', 'footwear', 'showroom']::text[], 'Patent calf leather, leather sole', false, true, true
from public.categories c where c.slug = 'couple'
on conflict (slug) do update set
  name = excluded.name, category_id = excluded.category_id, description = excluded.description,
  price_cents = excluded.price_cents, compare_at_cents = excluded.compare_at_cents,
  silhouette = excluded.silhouette, pair_silhouette = excluded.pair_silhouette,
  colors = excluded.colors, sizes = excluded.sizes, tags = excluded.tags, materials = excluded.materials,
  is_featured = excluded.is_featured, is_new = excluded.is_new, is_active = true, updated_at = now();


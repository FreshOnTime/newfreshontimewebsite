-- Add editable recipe guides without overwriting existing content.
INSERT INTO "discovery_content" ("id","kind","slug","title","category","summary","body","aliases","variations","searchTerm","sourceUrl","sourceName","published","publishedAt","updatedAt") VALUES
('fp-guide-parippu-coconut-dhal','guide','parippu-coconut-dhal','Coconut dhal curry (parippu)','Recipe','A comforting red lentil curry with coconut milk and aromatic spices.','Rinse the lentils until the water runs mostly clear. Place in a saucepan with water, onion, turmeric, cumin and curry leaves.

Bring to a gentle boil, then reduce heat and simmer until the lentils are soft, adding water as needed.

Stir in coconut milk and simmer gently until creamy. Season to taste and serve hot with rice.',ARRAY['dhal','Coconut dhal curry (parippu)']::TEXT[],ARRAY['Prep: 10','Cook: 25','Serves: 4','Ingredient: 200 g red lentils','Ingredient: 350 ml water, plus extra if needed','Ingredient: 150 ml coconut milk','Ingredient: 1 small onion, sliced','Ingredient: 1/2 tsp turmeric','Ingredient: 1/2 tsp cumin','Ingredient: 6 curry leaves','Ingredient: Salt to taste']::TEXT[],'dhal','https://www.lakpura.com/pages/dhal-curry','Lakpura — dhal curry',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('fp-guide-fresh-pol-sambol','guide','fresh-pol-sambol','Fresh coconut sambol (pol sambol)','Recipe','A bright coconut relish with onion, chilli and lime.','Wash hands and prepare clean utensils. Crush the onion, chilli and salt in a mortar.

Mix in the coconut, then squeeze in lime to taste. No cooking is needed; the listed minute is a preparation allowance.

Serve immediately with rice or roti; refrigerate leftovers promptly.',ARRAY['coconut','Fresh coconut sambol (pol sambol)']::TEXT[],ARRAY['Prep: 10','Cook: 1','Serves: 4','Ingredient: 150 g freshly grated coconut','Ingredient: 1 small red onion, finely chopped','Ingredient: 1/2 tsp chilli flakes, or to taste','Ingredient: 1 lime','Ingredient: Salt to taste']::TEXT[],'coconut','https://rasapadhama.lk/sri-lankan-pol-sambol/','Rasa Padhama — pol sambol',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('fp-guide-simple-kiribath','guide','simple-kiribath','Simple kiribath (milk rice)','Recipe','Coconut milk rice for a shared breakfast or festive meal.','Rinse rice and simmer with water until tender; add a little water if necessary.

Add coconut milk and salt, stirring gently over low heat until absorbed and the rice is cohesive.

Spread onto a clean plate, allow briefly to set and cut into portions. Serve warm.',ARRAY['rice','Simple kiribath (milk rice)']::TEXT[],ARRAY['Prep: 5','Cook: 30','Serves: 4','Ingredient: 250 g white rice','Ingredient: 500 ml water, adjust for rice variety','Ingredient: 200 ml coconut milk','Ingredient: 1/2 tsp salt']::TEXT[],'rice','https://srilankancuisine.org/2013/08/10/kiribath-with-pol-sambol-and-seeni-sambol/','A Taste of Sri Lankan Cuisine — kiribath',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("kind","slug") DO NOTHING;

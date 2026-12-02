// Versioned evergreen editorial entry, independent of production DB writes.
export const christmasTradition={
  "slug": "christmas-food-traditions",
  "path": "/traditions/christmas-food-traditions",
  "title": "Christmas food traditions in Sri Lanka",
  "summary": "Discover Sri Lankan Christmas food traditions, from rich cake, love cake and breudher to family meals, regional customs and sharing festive treats.",
  "category": "Christmas · Food culture",
  "reviewed": "2026-12-02",
  "sections": [
    {
      "heading": "What do Sri Lankans traditionally eat at Christmas?",
      "body": "Sri Lankan Christmas food varies by household, region and community. Rich fruit cake, love cake and breudher are familiar festive bakes, especially in accounts of Burgher and Christian family celebrations. A Christmas breakfast or dinner may also feature local rice dishes, curries, sweets and savouries. There is no single menu that every family follows.",
      "source": 0
    },
    {
      "heading": "Why food is part of the celebration",
      "body": "For Christian households, Christmas is first a religious celebration of the birth of Jesus Christ. Church services, visits and meals with family and friends are part of many celebrations. Sharing a home-baked cake with neighbours is one way festive hospitality extends beyond the immediate family. The food traditions of Sri Lanka reflect many communities and should not be treated as a single uniform custom.",
      "source": 1
    },
    {
      "heading": "The cakes that tell a story",
      "body": "Rich cake is a dense fruit-and-spice bake, while love cake is associated with semolina, cashews and fragrant flavourings. Breudher is a raised, buttery bread-cake linked with Dutch Burgher heritage; traditional versions can contain raisins. European baking influences have been adapted with ingredients and tastes familiar to Sri Lankan kitchens. Recipes and historical explanations vary, so the names alone do not establish ingredients or a precise origin.",
      "source": 2
    },
    {
      "heading": "Beyond the Christmas cake",
      "body": "A historical Explore Sri Lanka account describes festive tables that also feature kavum, kokis and murukku among different families. A Sunday Times personal recollection describes Christmas morning kiribath with lunu miris, seeni sambol and jaggery. These are examples of the variety of local celebration foods, not a universal Christmas menu.",
      "source": 3
    },
    {
      "heading": "A Christmas table in Negombo",
      "body": "Ceylon Today's 2025 account of Negombo describes residents recalling homemade cake gifts and an earlier tradition of mung kiribath in some households near the canal. Such recollections illustrate how coastal communities have their own food memories. They do not establish what every household in Negombo eats today.",
      "source": 4
    },
    {
      "heading": "How to explore the tradition respectfully",
      "body": "Ask a baker or family member about the recipe, the occasions on which they make it and what has changed over the years. A home-baked gift can carry a family story as well as flavour. If purchasing festive food, confirm ingredients, allergens, storage, collection dates and price directly. Our related Christmas cake guide explains the practical differences between the bakes; the seasonal collection helps you discover relevant businesses.",
      "source": null
    }
  ],
  "foods": [
    [
      "Rich cake",
      "Dense festive fruit-and-spice cake."
    ],
    [
      "Love cake",
      "Fragrant semolina and cashew-based cake; recipes vary."
    ],
    [
      "Breudher",
      "Buttery raised bread-cake associated with Dutch Burgher traditions."
    ],
    [
      "Kiribath",
      "Rice cooked with coconut milk; served at Christmas breakfast in some family accounts."
    ],
    [
      "Kokis & murukku",
      "Examples of savoury or festive snacks found on some local Christmas tables."
    ]
  ],
  "sources": [
    {
      "name": "Explore Sri Lanka — Christmas Mood in Colombo",
      "url": "https://exploresrilanka.lk/christmas-mood-in-colombo/"
    },
    {
      "name": "Roar Media — Sri Lankan Christmases, Past and Present",
      "url": "https://archive.roar.media/english/life/culture-identities/sri-lankan-christmases-past-present"
    },
    {
      "name": "Daily Express — Like a warm hug from home",
      "url": "https://dailyexpress.lk/culture-art/traditions/31546/"
    },
    {
      "name": "The Sunday Times — The thrill of Christmas past",
      "url": "https://www.sundaytimes.lk/231224/plus/the-thrill-of-christmas-past-542678.html"
    },
    {
      "name": "Ceylon Today — Christmas, Negombo Style",
      "url": "https://ceylontoday.lk/2025/12/20/christmas-negombo-style/"
    },
    {
      "name": "Explore Sri Lanka — Celebrating Christmas Through the Years",
      "url": "https://exploresrilanka.lk/celebrating-christmas-through-the-years/"
    },
    {
      "name": "The Sunday Times — Home bakers’ seasonal treats",
      "url": "https://www.sundaytimes.lk/251214/plus/home-bakers-seasonal-treats-624231.html"
    }
  ],
  "related": [
    {
      "name": "Compare rich cake, love cake and breudher",
      "path": "/stories/sri-lankan-christmas-cake-love-cake-breudher"
    },
    {
      "name": "Discover Christmas cakes",
      "path": "/seasonal/christmas-cakes"
    },
    {
      "name": "Christmas food & gifts",
      "path": "/seasonal"
    },
    {
      "name": "Explore Sri Lankan food",
      "path": "/food-atlas"
    }
  ]
} as const;
export const christmasReviewedAt=new Date(christmasTradition.reviewed+'T00:00:00+05:30');

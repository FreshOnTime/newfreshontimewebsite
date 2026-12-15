import type { BusinessType } from "./businessTypes";

export type Guide = {
  slug: string;
  type: Exclude<BusinessType, "other" | "gift_creator">;
  label: string;
  image: string;
  title: string;
  intro: string;
  question: string;
  steps: [string, string, string];
};
export const businessGuides: Guide[] = [
  {
    slug: "bakeries",
    type: "bakery",
    label: "Bakeries",
    image: "fish-buns",
    title: "List your bakery in Sri Lanka",
    intro:
      "Show customers what they can collect today and what needs a few days of notice. Keep everyday bakes and custom cakes on one page.",
    question: "Can you make a birthday cake for 20 people by Saturday morning?",
    steps: [
      "Photograph a whole cake and a slice. Give the weight and approximate number of portions.",
      "List a starting price for the standard finish and explain which decorations cost extra.",
      "Separate the order deadline from the collection window. Say how to confirm a custom design.",
    ],
  },
  {
    slug: "caterers",
    type: "caterer",
    label: "Caterers",
    image: "rice-and-curry",
    title: "List your catering service in Sri Lanka",
    intro:
      "Help organisers compare packages for office lunches, weddings and family events. A public catering profile can receive guest quote requests.",
    question:
      "What would lunch for 45 people in Kandy cost, including delivery and serving staff?",
    steps: [
      "Give a sample menu with a minimum headcount and a price per person or per tray.",
      "Describe the towns you cover and the lead time you need to source ingredients.",
      "Separate transport, staff and equipment costs. Ask for the date and venue before confirming capacity.",
    ],
  },
  {
    slug: "cafes",
    type: "cafe",
    label: "Cafés",
    image: "tea",
    title: "Publish your café menu in Sri Lanka",
    intro:
      "Give regulars and first-time visitors one menu to open from your social profile or a QR code at the counter.",
    question:
      "Can we collect six iced coffees and a box of pastries before 9 am?",
    steps: [
      "Start with a signature drink. Give cup sizes, prices and the cost of extras.",
      "List the breakfast or pastry selection and say when the kitchen stops taking orders.",
      "Use your public café address and a contact channel staff can check before the morning rush.",
    ],
  },
  {
    slug: "restaurants",
    type: "restaurant",
    label: "Restaurants",
    image: "restaurant-kitchen",
    title: "List your restaurant in Sri Lanka",
    intro:
      "Let diners check a menu, compare portions and ask about group meals before they travel to your restaurant.",
    question:
      "Do you serve your lunch menu on Sundays and can a group of eight sit together?",
    steps: [
      "Group dishes by meal period and state the days each menu is served.",
      "Include a photo of one full portion and list any sides included in the price.",
      "Explain dine-in and takeaway arrangements. Give diners a direct contact for table requests.",
    ],
  },
  {
    slug: "home-kitchens",
    type: "maker",
    label: "Home kitchens",
    image: "sweet-plate",
    title: "List your home kitchen in Sri Lanka",
    intro:
      "Advertise a small batch of sweets, lunch packs or preserves while keeping your home address private.",
    question:
      "Can I collect two boxes of kavum this Friday, and how many pieces are in each?",
    steps: [
      "List one batch with the pack size, price and collection day.",
      "Give a cutoff for preorders. Mark the batch sold out when you reach capacity.",
      "Use your town and an agreed public pickup point. Leave private directions off the public page.",
    ],
  },
  {
    slug: "food-brands",
    type: "food_brand",
    label: "Food brands",
    image: "recipe-ingredients",
    title: "List your food brand in Sri Lanka",
    intro:
      "Build a catalogue for retail customers and stockists who want to compare flavours, pack sizes and case quantities.",
    question:
      "Can a shop order a mixed case of your sauces and collect it next week?",
    steps: [
      "Show the front and label of the pack in your product photos. List each size separately.",
      "Describe ingredients and storage instructions using your current packaging.",
      "State units per case, minimum quantities and how retailers should request wholesale terms.",
    ],
  },
  {
    slug: "farms",
    type: "farm",
    label: "Farms",
    image: "fruit",
    title: "List your farm produce in Sri Lanka",
    intro:
      "Make the next harvest easier to plan by giving families and shop buyers a clear collection window and unit price.",
    question:
      "Will you have ten kilos of ripe mangoes available for pickup next week?",
    steps: [
      "Name the variety and state whether the price is per fruit, bunch, tray or kilogram.",
      "Describe the expected harvest window and when you can confirm the available quantity.",
      "Give collection days, minimum crate sizes and any return arrangements for reusable crates.",
    ],
  },
  {
    slug: "grocery-stores",
    type: "grocery",
    label: "Grocery stores",
    image: "market-crates",
    title: "List your speciality grocery store in Sri Lanka",
    intro:
      "Help shoppers check which brands and hard-to-find ingredients your shop carries before making a trip.",
    question:
      "Do you have red rice flour in one-kilo bags and can you set two aside?",
    steps: [
      "Start with the ingredients customers call about most. Include the brand and pack weight.",
      "Show the price per pack and distinguish single items from multipacks.",
      "Explain how customers can check current stock and arrange collection before travelling.",
    ],
  },
  {
    slug: "food-trucks",
    type: "mobile_food",
    label: "Food trucks & pop-ups",
    image: "kottu",
    title: "List your food truck or pop-up in Sri Lanka",
    intro:
      "Share a menu that follows your kitchen between events. After approval you can also request FreshPick Live access for serving updates.",
    question:
      "Are you serving at the market tonight and can we preorder for a group?",
    steps: [
      "Choose a short menu and show the price of each portion and add-on.",
      "Give the date, public venue and service window for the next stop. Remove outdated details after the event.",
      "Explain how people can check availability and where to collect preorders when they arrive.",
    ],
  },
  {slug:"home-living",type:"home_living",label:"Home & living",image:'hands-at-work',title:"List your home & living business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Can I order two matching ceramic bowls?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
  {slug:"fashion",type:"fashion",label:"Fashion & accessories",image:'hands-at-work',title:"List your fashion & accessories business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Is this bag available in another colour?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
  {slug:"beauty-wellness",type:"beauty_wellness",label:"Beauty & wellness",image:'hands-at-work',title:"List your beauty & wellness business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Can you share the ingredients and usage instructions?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
  {slug:"lifestyle-brands",type:"lifestyle_brand",label:"Lifestyle brands",image:'hands-at-work',title:"List your lifestyle brands business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Can you confirm the product dimensions and price?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
  {slug:"gifts",type:"gift_business",label:"Gifts & occasions",image:'hands-at-work',title:"List your gifts & occasions business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Can you personalise this gift for next Friday?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
  {slug:"local-retailers",type:"retailer",label:"Local retailers",image:'hands-at-work',title:"List your local retailers business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Is this item in stock for collection?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
  {slug:"workshops",type:"experience",label:"Workshops & experiences",image:'hands-at-work',title:"List your workshops & experiences business in Sri Lanka",intro:"Create a local business profile, publish your offerings and let customers contact you directly on FreshPick.",question:"Are there places available for two people?",steps:['Add clear photographs and a description of each offering.','State your listed price, available options and any customisation or booking requirements.','Add your public contact details so customers can confirm availability and arrangements directly.']},
];
export const guidePath = (g: Guide) => "/for-businesses/" + g.slug;
export const findGuide = (slug: string) =>
  businessGuides.find((g) => g.slug === slug);
export const signupPath = (g?: Guide) => (g ? "/join?type=" + g.type : "/join");

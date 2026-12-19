export const languageCookie = 'freshpick-language';
export const languages = {en:'English', si:'සිංහල', ta:'தமிழ்'} as const;
export type Language = keyof typeof languages;
export function languageOf(value?: string): Language {
  return value === 'si' || value === 'ta' ? value : 'en';
}

// Keep the underlying search terms, category values and seller content unchanged.
const words: Record<string, [string, string]> = {
  'Search':['සොයන්න','தேடுக'],
  'Find businesses, products or stories':['ව්‍යාපාර, නිෂ්පාදන හෝ කතා සොයන්න','வணிகங்கள், தயாரிப்புகள் அல்லது கதைகளைத் தேடுங்கள்'],
  'Search products or businesses':['නිෂ්පාදන හෝ ව්‍යාපාර සොයන්න','தயாரிப்புகள் அல்லது வணிகங்களைத் தேடுங்கள்'],
  'Search FreshPick':['FreshPick හි සොයන්න','FreshPick இல் தேடுங்கள்'],
  'What are you looking for?':['ඔබ සොයන්නේ කුමක්ද?','எதைத் தேடுகிறீர்கள்?'],
  'Everything':['සියල්ල','அனைத்தும்'],
  'Restaurants & cafés':['අවන්හල් සහ කැෆේ','உணவகங்கள் மற்றும் கஃபேக்கள்'],
  'Dishes & food culture':['කෑම වර්ග සහ ආහාර සංස්කෘතිය','உணவுகளும் உணவுப் பண்பாடும்'],
  'Independent makers & local providers':['ස්වාධීන නිෂ්පාදකයින් සහ දේශීය සැපයුම්කරුවන්','சுயாதீன உற்பத்தியாளர்களும் உள்ளூர் வழங்குநர்களும்'],
  'Brands & makers':['වෙළඳ නාම සහ නිෂ්පාදකයින්','பிராண்டுகளும் உற்பத்தியாளர்களும்'],
  'Products':['නිෂ්පාදන','தயாரிப்புகள்'],
  'Articles & guides':['ලිපි සහ මාර්ගෝපදේශ','கட்டுரைகளும் வழிகாட்டிகளும்'],
  'Comparisons & meal ideas':['සැසඳීම් සහ ආහාර අදහස්','ஒப்பீடுகளும் உணவு யோசனைகளும்'],
  'Live serving stops':['දැනට ආහාර සපයන ස්ථාන','தற்போது உணவு வழங்கும் இடங்கள்'],
  'Gift suppliers':['තෑගි සැපයුම්කරුවන්','பரிசுப் பொருள் வழங்குநர்கள்'],
  'Town or area':['නගරය හෝ ප්‍රදේශය','நகரம் அல்லது பகுதி'],
  'Choose or type a town':['නගරයක් තෝරන්න හෝ ටයිප් කරන්න','நகரத்தைத் தேர்ந்தெடுக்கவும் அல்லது தட்டச்சு செய்யவும்'],
  'All towns':['සියලු නගර','எல்லா நகரங்களும்'],
  'Business type':['ව්‍යාපාර වර්ගය','வணிக வகை'],
  'Any business type':['ඕනෑම ව්‍යාපාර වර්ගයක්','அனைத்து வணிக வகைகளும்'],
  'Food category':['ආහාර කාණ්ඩය','உணவு வகை'],
  'Any food category':['ඕනෑම ආහාර කාණ්ඩයක්','அனைத்து உணவு வகைகளும்'],
  'Business speciality':['ව්‍යාපාරයේ විශේෂත්වය','வணிகத்தின் சிறப்பு'],
  'Any speciality':['ඕනෑම විශේෂත්වයක්','அனைத்து சிறப்புகளும்'],
  'Maximum listed product price (LKR)':['උපරිම නිෂ්පාදන මිල (රු.)','அதிகபட்ச தயாரிப்பு விலை (ரூ.)'],
  'Any price':['ඕනෑම මිලක්','எந்த விலையும்'],
  'Dietary attribute (business-declared)':['ආහාර ලක්ෂණය (ව්‍යාපාරය සඳහන් කළ)','உணவுப் பண்பு (வணிகம் தெரிவித்தது)'],
  'Any':['ඕනෑම','அனைத்தும்'],
  'Clear filters':['පෙරහන් ඉවත් කරන්න','வடிகட்டிகளை நீக்குக'],
  'Search results':['සෙවුම් ප්‍රතිඵල','தேடல் முடிவுகள்'],
  'No matches':['ගැළපෙන ප්‍රතිඵල නැත','பொருத்தங்கள் இல்லை'],
  'No matching listings yet.':['ගැළපෙන ලැයිස්තු තවම නැත.','பொருத்தமான பட்டியல்கள் இன்னும் இல்லை.'],
  'No matching articles yet.':['ගැළපෙන ලිපි තවම නැත.','பொருத்தமான கட்டுரைகள் இன்னும் இல்லை.'],
  'Browse all results':['සියලු ප්‍රතිඵල බලන්න','அனைத்து முடிவுகளையும் காண்க'],
  'Try a nearby town, a different keyword or reset your filters.':['ළඟ නගරයක් හෝ වෙනත් වචනයක් යොදන්න. නැතිනම් පෙරහන් ඉවත් කරන්න.','அருகிலுள்ள நகரம் அல்லது வேறு சொல்லை முயற்சிக்கவும். வடிகட்டிகளையும் நீக்கலாம்.'],
  'Bakery':['බේකරි','வெதுப்பகம்'],
  'Prepared food':['පිසූ ආහාර','சமைத்த உணவு'],
  'Pantry':['වියළි ආහාර','மளிகைப் பொருட்கள்'],
  'Produce':['එළවළු සහ පලතුරු','காய்கறிகளும் பழங்களும்'],
  'Dairy & eggs':['කිරි නිෂ්පාදන සහ බිත්තර','பால் பொருட்களும் முட்டைகளும்'],
  'Drinks':['පාන වර්ග','பானங்கள்'],
  'Food gifts':['ආහාර තෑගි','உணவுப் பரிசுகள்'],
  'Restaurant':['අවන්හල','உணவகம்'],
  'Café':['කැෆේ','கஃபே'],
  'Report incorrect details':['වැරදි තොරතුරු වාර්තා කරන්න','தவறான தகவலைப் புகாரளிக்கவும்'],
  'Contact the business for a price':['මිල සඳහා ව්‍යාපාරය අමතන්න','விலைக்கு வணிகத்தைத் தொடர்புகொள்ளுங்கள்'],
  'Enquire on WhatsApp':['WhatsApp හරහා විමසන්න','WhatsApp வழியாக விசாரிக்கவும்'],
  'Enquire about this gift on WhatsApp':['මෙම තෑග්ග ගැන WhatsApp හරහා විමසන්න','இந்தப் பரிசைப் பற்றி WhatsApp வழியாக விசாரிக்கவும்'],
  'Confirm availability with seller':['ලබාගත හැකිදැයි විකුණුම්කරුගෙන් විමසන්න','கிடைக்குமா என்பதை விற்பனையாளரிடம் உறுதிசெய்யவும்'],
  'Confirm price, availability, collection or delivery and refunds directly with the business. FreshPick does not take payment.':['මිල, ලබාගත හැකි බව, භාරගැනීම හෝ බෙදාහැරීම සහ මුදල් ආපසු ගෙවීම ව්‍යාපාරයෙන් තහවුරු කරගන්න. FreshPick ගෙවීම් භාර නොගනී.','விலை, கிடைக்கும் நிலை, பெற்றுக்கொள்ளுதல் அல்லது விநியோகம் மற்றும் பணத்தைத் திரும்பப் பெறுதல் பற்றி வணிகத்திடம் உறுதிசெய்யுங்கள். FreshPick பணம் பெறுவதில்லை.'],
};
export function translate(lang: Language, label: string) {
  if (lang === 'en' || !Object.hasOwn(words, label)) return label;
  return words[label][lang === 'si' ? 0 : 1];
}

import { plain } from './stations';

export const CATEGORIES = ['dairy', 'meat', 'bread', 'produce', 'pantry', 'drinks', 'sweets', 'cleaning', 'hygiene', 'baby', 'pets'] as const;
export type Category = (typeof CATEGORIES)[number];
export interface Product {
  is: string;
  pl: string;
  en: string;
  category: Category;
  /** Other words people may type, in any language. */
  also: string;
  popular: boolean;
  /** The word that gives useful results at ASÍ; very short words give none. */
  search: string;
}

// Icelandic | Polish | English | other words. A leading * marks everyday products shown first.
// "egg=stór egg" shows the first word but searches for the second.
const LIST: Record<Category, string> = {
  dairy: `
*mjólk|mleko|milk|nabiał
*smjör|masło|butter
smjörvi|masło do smarowania|spreadable butter|miks
smjörlíki|margaryna|margarine
*egg=stór egg|jajka|eggs|jajko jaja
*ostur|ser żółty|cheese|gouda
rjómaostur|serek śmietankowy|cream cheese|philadelphia
kotasæla|serek wiejski|cottage cheese|twaróg
mozzarella|mozzarella|mozzarella|ser
parmesan|parmezan|parmesan|ser
fetaostur|ser feta|feta cheese
skyr|skyr|skyr|jogurt
jógúrt|jogurt|yoghurt|yogurt
grísk jógúrt|jogurt grecki|Greek yoghurt|yogurt
rjómi|śmietanka|cream|kremówka
sýrður rjómi|śmietana kwaśna|sour cream
súrmjólk|zsiadłe mleko|soured milk|kefir maślanka
haframjólk|mleko owsiane|oat milk|napój roślinny
möndlumjólk|mleko migdałowe|almond milk|napój roślinny
laktósafrí|bez laktozy|lactose-free|mleko`,
  meat: `
*kjúklingabringur|pierś z kurczaka|chicken breast|filet kurczak
kjúklingur|kurczak|chicken
kjúklingalæri|udka z kurczaka|chicken thighs|kurczak
*nautahakk|mielona wołowina|minced beef|mięso mielone ground
grísahakk|mielona wieprzowina|minced pork|mięso mielone ground
nautakjöt|wołowina|beef|mięso
grísakjöt|wieprzowina|pork|mięso świnina
grísakótilettur|kotlety wieprzowe|pork chops|schabowe schab
lambalæri|udziec jagnięcy|leg of lamb|mięso jagnięcina baranina lambakjöt
beikon|boczek|bacon|bekon
skinka|szynka|ham|wędlina
*pylsur|parówki|hot dogs|kiełbaski sausages
pepperoni|pepperoni|pepperoni|salami
salami|salami|salami|wędlina
lax=laxaflök|łosoś|salmon|ryba
þorskur|dorsz|cod|ryba
ýsa=ýsuflök|plamiak|haddock|ryba łupacz
fiskibollur|kotleciki rybne|fish balls|pulpety ryba
harðfiskur|suszona ryba|dried fish
rækjur|krewetki|prawns|shrimp
túnfiskur|tuńczyk|tuna|ryba konserwa
síld|śledź|herring|ryba śledzie`,
  bread: `
*brauð|chleb|bread|pieczywo
rúgbrauð|chleb żytni|rye bread|razowy
samlokubrauð|chleb tostowy|sandwich bread|toast
hamborgarabrauð|bułki do hamburgerów|burger buns
pylsubrauð|bułki do hot dogów|hot dog buns
tortilla|tortilla|tortilla|wrap placki
flatkökur|flatkökur|Icelandic flatbread|podpłomyk placki
hrökkbrauð|pieczywo chrupkie|crispbread
kleinur|kleinur|Icelandic doughnuts|pączki chruściki
morgunkorn|płatki śniadaniowe|breakfast cereal
haframjöl|płatki owsiane|oats|owsianka porridge
múslí|musli|muesli|granola`,
  produce: `
*kartöflur|ziemniaki|potatoes|kartofle pyry
laukur|cebula|onions
hvítlaukur|czosnek|garlic
gulrætur|marchew|carrots|marchewka
*tómatar|pomidory|tomatoes|pomidor
agúrka|ogórek|cucumber|ogórki
paprika|papryka|bell pepper
hvítkál|kapusta biała|white cabbage
blómkál|kalafior|cauliflower
brokkolí|brokuły|broccoli|brokuł
sveppir|pieczarki|mushrooms|grzyby
salat|sałata|lettuce|salad
spínat|szpinak|spinach
rófur|brukiew|swede|rzepa
avókadó|awokado|avocado
*bananar|banany|bananas|banan
epli|jabłka|apples|jabłko
appelsínur|pomarańcze|oranges|pomarańcza
sítrónur|cytryny|lemons|cytryna
vínber|winogrona|grapes
jarðarber|truskawki|strawberries
bláber|borówki|blueberries|jagody`,
  pantry: `
*hrísgrjón|ryż|rice
*pasta|makaron|pasta
spaghetti|spaghetti|spaghetti|makaron
núðlur|makaron instant|noodles|zupka chińska ramen
hveiti|mąka pszenna|wheat flour
*sykur|cukier|sugar
flórsykur|cukier puder|icing sugar
salt|sól|salt
pipar|pieprz|pepper
lyftiduft|proszek do pieczenia|baking powder
ger=þurrger|drożdże|yeast
ólífuolía|oliwa z oliwek|olive oil
repjuolía|olej rzepakowy|rapeseed oil
tómatsósa|ketchup|ketchup|sos pomidorowy
sinnep|musztarda|mustard
majónes|majonez|mayonnaise
pastasósa|sos do makaronu|pasta sauce
hakkaðir tómatar|pomidory w puszce|canned tomatoes|krojone konserwa
bakaðar baunir|fasolka po bretońsku|baked beans
nýrnabaunir|czerwona fasola|kidney beans
kjúklingabaunir|ciecierzyca|chickpeas
maís|kukurydza|sweetcorn|corn
hunang|miód|honey
sulta|dżem|jam|konfitura
hnetusmjör|masło orzechowe|peanut butter
súpa|zupa|soup
pizza|pizza|pizza|mrożona
franskar kartöflur|frytki|chips|french fries`,
  drinks: `
*kaffi|kawa|coffee
kaffibaunir|kawa ziarnista|coffee beans
te=earl grey|herbata|tea
kakó|kakao|cocoa
appelsínusafi|sok pomarańczowy|orange juice
eplasafi|sok jabłkowy|apple juice
sódavatn|woda gazowana|sparkling water|mineralna
coca cola|coca-cola|Coca-Cola|cola napój
pepsi|pepsi|Pepsi|cola napój
appelsín|oranżada Appelsín|Appelsín orange soda|napój
orkudrykkur|napój energetyczny|energy drink|energetyk
malt|napój słodowy|malt drink|Malt
léttöl|piwo słabe|light beer|low alcohol`,
  sweets: `
*súkkulaði|czekolada|chocolate
hafrakex|ciastka owsiane|oat biscuits|herbatniki cookies
lakkrís|lukrecja|liquorice
hlaup|żelki|gummy sweets
snakk|chipsy|crisps|potato chips przekąski
popp|popcorn|popcorn
hnetur|orzechy|nuts
möndlur|migdały|almonds
rúsínur|rodzynki|raisins
*ís=rjómaís|lody|ice cream
próteinstykki|baton proteinowy|protein bar|batonik`,
  cleaning: `
*þvottaefni|proszek do prania|laundry detergent|płyn kapsułki washing powder
mýkingarefni|płyn do płukania|fabric softener
uppþvottalögur|płyn do naczyń|washing-up liquid|dish soap
uppþvottavélatöflur|tabletki do zmywarki|dishwasher tablets|kapsułki
klór|wybielacz|bleach|chlor
ruslapokar|worki na śmieci|bin bags|trash bags
eldhúsrúllur|ręczniki papierowe|kitchen roll|paper towels
álpappír|folia aluminiowa|tin foil
bökunarpappír|papier do pieczenia|baking paper
plastfilma|folia spożywcza|cling film
rafhlöður|baterie|batteries
kerti|świece|candles|znicze`,
  hygiene: `
*klósettpappír|papier toaletowy|toilet paper|wc
sjampó|szampon|shampoo
hárnæring|odżywka do włosów|conditioner
sturtusápa|żel pod prysznic|shower gel
handsápa|mydło do rąk|hand soap
tannkrem|pasta do zębów|toothpaste
tannbursti|szczoteczka do zębów|toothbrush
svitalyktareyðir|dezodorant|deodorant|antyperspirant
dömubindi|podpaski|sanitary pads
túrtappar|tampony|tampons
rakvél|maszynka do golenia|razor
sólarvörn|krem z filtrem|sunscreen|opalanie
varasalvi|pomadka ochronna|lip balm`,
  baby: `
*bleiur|pieluchy|nappies|diapers pampersy bleyjur
blautþurrkur|chusteczki nawilżane|wet wipes
þurrmjólk|mleko modyfikowane|infant formula|mleko w proszku
barnamatur|jedzenie dla niemowląt|baby food|słoiczki
barnagrautur|kaszka dla dzieci|baby porridge`,
  pets: `
*hundamatur|karma dla psa|dog food|pies
kattamatur|karma dla kota|cat food|kot
kattasandur|żwirek dla kota|cat litter|kot
hundanammi|przysmaki dla psa|dog treats|pies`,
};

export const PRODUCTS: Product[] = CATEGORIES.flatMap((category) =>
  LIST[category].trim().split('\n').map((line) => {
    const [first = '', pl = '', en = '', also = ''] = line.split('|');
    const popular = first.startsWith('*');
    const [is = '', search = is] = first.replace('*', '').split('=');
    return { is, pl, en, category, also, popular, search };
  }));

/** 0 is the best match; null means no match. */
function score(p: Product, query: string, words: string[]): number | null {
  const names = [p.pl, p.en, p.is].map(plain);
  if (names.includes(query)) return 0;
  if (names.some((n) => n.startsWith(query))) return 1;
  const all = [...names, plain(p.also)].join(' ').split(/\s+/);
  if (words.every((w) => all.some((a) => a.startsWith(w)))) return 2;
  if (words.every((w) => all.some((a) => a.includes(w)))) return 3;
  return null;
}

export function findProducts(text: string): Product[] {
  const query = plain(text).trim().replace(/\s+/g, ' ');
  if (!query) return [];
  const words = query.split(' ');
  return PRODUCTS
    .map((product) => ({ product, rank: score(product, query, words) }))
    .filter((m): m is { product: Product; rank: number } => m.rank !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((m) => m.product);
}

/** ASÍ's public price comparison for an Icelandic word. */
export function asiLink(word: string): string {
  const clean = word.replace(/[/\\?#%]/g, ' ').replace(/\s+/g, ' ').trim();
  return `https://verdlagseftirlit.is/dashboard/search/${encodeURIComponent(clean)}/`;
}

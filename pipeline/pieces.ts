/** What he can wear, and how to look for the real thing. */
export interface Kind {
  /** Words to search for, after "men's" and the color. */
  words: string;
  /** A listing's title must contain one of these, so a "jacket" search can't return trousers. */
  must: RegExp;
  /** How wide it is drawn in the post, as a share of the picture. */
  wide: number;
  /** Titles to skip for this piece only. */
  not?: RegExp;
  /** What to call it in a title, when that isn't what the piece is usually called. */
  called?: string;
}

export const NEVER = /women|ladies|\bkids?\b|\bboys?\b|\bgirls?\b|toddler|baby|gift card|swatch|sample|\bset\b|\bdog\b|bundle|\bpack\b|repair|insole|laces\b|refurb|pre-?owned|vintage \d/i;

/** Keyed by the fitting room's own names for each piece. */
export const KINDS: Record<string, Kind> = {
  tee: { words: "crewneck t-shirt", must: /\btee\b|t-?shirt/i, not: /long sleeve|henley|polo/i, wide: 24 },
  tank: { words: "ribbed tank top", must: /tank|a-?shirt|sleeveless/i, not: /dress|bra\b|swim/i, wide: 22 },
  oxford: { words: "button-down shirt", must: /shirt|oxford|chambray|flannel/i, not: /t-?shirt|sweat|over ?shirt|jacket|polo|short sleeve|shoe/i, wide: 25 },
  cardigan: { words: "wool cardigan", must: /cardigan/i, wide: 26 },
  crewneck: { words: "crewneck wool sweater", must: /crew ?neck|sweater/i, not: /cardigan|vest|zip|cable|fisherman|sweatshirt|t-?shirt/i, wide: 26 },
  fisherman: { words: "cable knit fisherman sweater", must: /fisherman|cable|aran|sweater/i, not: /cardigan|vest|zip/i, wide: 26 },
  turtleneck: { words: "turtleneck sweater", must: /turtle ?neck|roll ?neck|mock ?neck/i, wide: 25 },
  hoodie: { words: "pullover hoodie", must: /hood/i, not: /jacket|tee|t-shirt/i, wide: 26 },
  quilted: { words: "quilted vest", must: /vest|gilet/i, not: /suit|sweater/i, wide: 25 },
  suit: { words: "suit vest waistcoat", must: /vest|waistcoat/i, not: /quilt|down|puffer|fleece|sweater/i, wide: 22 },
  fishing: { words: "utility pocket fishing vest", must: /vest/i, not: /quilt|down|puffer|fleece|suit|sweater/i, wide: 24 },
  blazer: { words: "blazer sport coat", must: /blazer|sport ?coat|suit jacket|sports jacket/i, wide: 27 },
  trucker: { words: "denim trucker jacket", must: /trucker|denim jacket|jean jacket|type i/i, not: /\bhat\b|\bcap\b/i, wide: 27 },
  chore: { words: "chore coat", must: /chore|work ?jacket|french jacket|shop coat/i, wide: 27 },
  barn: { words: "waxed barn coat", must: /barn|waxed|field|coat|cruiser/i, not: /pant|hat|cap|bag|vest/i, wide: 27 },
  mackinaw: { words: "wool mackinaw cruiser jacket", must: /mackinaw|cruiser|wool.*(jacket|coat)/i, not: /pant|hat|cap|bag|vest|overcoat/i, wide: 27 },
  field: { words: "M-65 field jacket", must: /field|m-?65|m-?43|military/i, not: /pant|hat|cap|bag|vest/i, wide: 27 },
  bomber: { words: "MA-1 nylon bomber jacket", must: /bomber|ma-?1|flight/i, not: /vest|hat/i, wide: 27 },
  leather: { words: "leather jacket", must: /leather.*(jacket|racer|blouson)|(jacket|racer|blouson).*leather|cafe racer/i, not: /vest/i, wide: 27 },
  shearling: { words: "shearling leather bomber jacket", must: /shearling|sherpa|b-?3|sheepskin/i, not: /vest|slipper|boot|denim/i, wide: 28 },
  shell: { words: "lightweight nylon track jacket", must: /jacket|windbreaker|track|coach/i, not: /pant|vest|leather|denim|puffer/i, wide: 27 },
  fleece: { words: "patterned full zip pile fleece jacket", must: /fleece|sherpa|synchilla|deep pile|retro-?x/i, not: /pant|vest|hat|blanket|lined/i, wide: 27 },
  puffer: { words: "down puffer jacket", must: /puffer|down|puffy/i, not: /vest|button/i, wide: 28 },
  parka: { words: "hooded down parka", must: /parka|down.*coat|puffer.*coat/i, not: /vest|pant|hat/i, wide: 28 },
  rain: { words: "hooded rain jacket", must: /rain|shell|parka|jacket/i, not: /pant|vest|boot|hat/i, wide: 27 },
  overcoat: { words: "wool overcoat topcoat", must: /overcoat|topcoat|top coat|coat/i, not: /rain|chore|sport|barn|waxed/i, wide: 25 },
  duster: { words: "long oversized coat", must: /coat|trench|duster/i, not: /chore|sport|barn/i, wide: 25 },
  scarf: { words: "wool scarf", must: /scarf/i, wide: 20 },
  tie: { words: "tie", must: /\btie\b|necktie/i, not: /bow|clip|bar\b/i, wide: 13 },
  raw: { words: "straight raw selvedge denim jeans", must: /jean|denim|selvedge|\d{3}/i, not: /jacket|shirt|short|vest|hat/i, wide: 22 },
  washed: { words: "washed straight jeans", must: /jean|denim/i, not: /jacket|shirt|short|vest|hat/i, wide: 22 },
  chino: { words: "chino pants", must: /chino|pant|trouser/i, not: /short\b|shorts|jacket/i, wide: 22 },
  wool: { words: "pleated wool trousers", must: /trouser|pant|slack/i, not: /short\b|shorts|jacket/i, wide: 22 },
  corduroy: { words: "corduroy pants", must: /corduroy|\bcords?\b/i, not: /short\b|shorts|jacket|shirt|hat|cap/i, wide: 22 },
  cargo: { words: "cargo pants", must: /cargo|fatigue|utility pant/i, not: /short\b|shorts|jacket/i, wide: 22 },
  gym: { words: "athletic gym shorts", must: /short/i, not: /shirt|sleeve/i, wide: 23 },
  strap: { words: "leather belt", must: /belt/i, not: /bag|loop/i, wide: 24 },
  web: { words: "canvas web belt", must: /belt/i, not: /bag|loop/i, wide: 24 },
  sneaker: { words: "canvas low top sneakers", must: /./, not: /sock|boot|shirt|pant|tee|short/i, wide: 25 },
  runner: { words: "chunky running sneakers", must: /./, not: /sock|boot|shirt|pant|tee|short|cap|jacket/i, wide: 26 },
  loafer: { words: "penny loafers", must: /loafer|penny|weejun|moc/i, wide: 25 },
  boot: { words: "lace-up leather boots", must: /boot|captain|president/i, not: /chelsea|rain|sock/i, wide: 25 },
  chelsea: { words: "chelsea boots", must: /chelsea|boot/i, not: /sock|lace/i, wide: 25 },
  snow: { words: "insulated winter snow boots", must: /boot/i, not: /sock/i, wide: 25 },
  beanie: { words: "knit beanie", must: /beanie|watch cap|knit cap|toque|knit hat/i, wide: 20 },
  cap: { words: "baseball cap", must: /\bcap\b|\bhat\b|ballcap|snapback|strapback/i, not: /beanie|bucket|knit|watch/i, wide: 23 },
  fedora: { words: "felt fedora hat", must: /fedora|\bhat\b|trilby/i, not: /beanie|bucket|baseball|\bcap\b/i, wide: 25 },
  cowboy: { words: "western cowboy hat", must: /cowboy|western|\bhat\b|cattleman/i, not: /beanie|bucket|baseball|\bcap\b/i, wide: 26 },
  openroad: { words: "open road cattleman felt hat short brim", must: /open road|cattleman|\bhat\b/i, not: /beanie|bucket|baseball|\bcap\b/i, wide: 25 },
  widebrim: { words: "wide flat brim fedora felt hat", must: /fedora|wide brim|\bhat\b/i, not: /beanie|bucket|baseball|\bcap\b/i, wide: 27 },
  bucket: { words: "bucket hat", must: /bucket/i, not: /bag|beanie/i, wide: 23 },
  crossbody: { words: "small crossbody bag", must: /cross ?body|shoulder|sacoche|bag/i, not: /tote|backpack|duffle/i, wide: 22 },
  sling: { words: "sling bag", must: /sling|hip|fanny|waist|bag/i, not: /tote|backpack|duffle/i, wide: 22 },
  messenger: { words: "messenger bag", must: /messenger|satchel|brief/i, wide: 25 },
  tote: { words: "canvas tote bag", must: /tote/i, wide: 24 },
  backpack: { words: "backpack", must: /backpack|rucksack|daypack|\bpack\b/i, wide: 22 },
  briefcase: { words: "leather briefcase", must: /brief/i, not: /boxer/i, wide: 25 },
  round: { words: "round eyeglasses frames", must: /./, not: /cleaner|case|cloth|cord|sun/i, wide: 22 },
  club: { words: "browline clubmaster sunglasses", must: /./, not: /cleaner|case|cloth|cord/i, wide: 22 },
  aviator: { words: "aviator sunglasses", must: /./, not: /cleaner|case|cloth|cord/i, wide: 22 },
  shades: { words: "wayfarer sunglasses", must: /./, not: /cleaner|case|cloth|cord/i, wide: 22 },
  wrap: { words: "wraparound sport sunglasses", must: /./, not: /cleaner|case|cloth|cord/i, wide: 22 },
  links: { words: "chain necklace", must: /chain|necklace/i, not: /wallet|key/i, wide: 18 },
  pearls: { words: "pearl necklace", must: /pearl/i, wide: 18 },
  dress: { words: "leather strap dress watch", must: /watch/i, not: /band only|strap only|smart|case|winder|cap\b/i, wide: 14 },
  diver: { words: "stainless steel dive watch", must: /watch/i, not: /band only|strap only|smart|case|winder|cap\b/i, wide: 14 },
  digital: { words: "retro digital watch resin strap", must: /watch/i, not: /band only|strap only|smart|case|winder|cap\b/i, wide: 14 },
};
/** Pieces that a material turns into something else to shop for, keyed by piece and material. Sleeve length works the same way. */
export const VARIANTS: Record<string, Partial<Kind>> = {
  "oxford:hawaiian": { words: "short sleeve shirt", must: /hawaiian|aloha|floral|tropical|camp/i, not: /t-?shirt|long sleeve|swim|short set/i, called: "Hawaiian shirt" },
  "oxford:short": { words: "short sleeve button-down shirt", must: /short.?sleeve|camp/i, not: /t-?shirt|sweat|polo|swim|short set/i, called: "short-sleeved shirt" },
  "tee:long": { words: "long sleeve t-shirt", must: /long.?sleeve/i, not: /henley|polo|waffle|thermal|sweat/i, called: "long-sleeved T-shirt" },
  "trucker:suede": { words: "trucker jacket", must: /suede/i, called: "suede jacket" },
};
/** Pieces whose photo has no single true color to copy, or that are too small to read one from. */
export const KEEP_COLOR = new Set(["round", "pearls"]);

// Every piece of clothing: its names, colors and materials.
import { type Cut, type Fabric, type FabricId, type LensId, type Measure, type MidId, type OuterId, type PieceId, type ShoeId } from './types.ts';

/** Widths are measured flat, seam to seam, the way online shops list them. */
export const PRESETS: Record<string, Cut> = {
  Skinny: { rise: 9, thigh: 11, knee: 7.4, hem: 6, inseam: 32.5 },
  Slim: { rise: 9.8, thigh: 11.8, knee: 8.2, hem: 6.9, inseam: 31.5 },
  Straight: { rise: 10.8, thigh: 12.6, knee: 9.2, hem: 8.4, inseam: 31.5 },
  Tapered: { rise: 11.4, thigh: 13.8, knee: 10, hem: 7.2, inseam: 28.5 },
  Wide: { rise: 12.2, thigh: 14, knee: 11.8, hem: 11.2, inseam: 29.2 },
  Barrel: { rise: 11.8, thigh: 14, knee: 13.6, hem: 8, inseam: 28 },
  Flare: { rise: 10.4, thigh: 11.6, knee: 8.2, hem: 11, inseam: 31 },
  Baggy: { rise: 9.4, thigh: 15, knee: 12.6, hem: 11, inseam: 33.5 },
};
export const SLIDERS: { key: Measure; name: string; min: number; max: number }[] = [
  { key: 'rise', name: 'Rise', min: 8.5, max: 13.5 },
  { key: 'thigh', name: 'Thigh width', min: 11, max: 16 },
  { key: 'knee', name: 'Knee width', min: 7.4, max: 14 },
  { key: 'hem', name: 'Hem width', min: 6, max: 13 },
  { key: 'inseam', name: 'Inseam', min: 24, max: 35 },
];
export const SLIDER_STEP = 0.1;
export const FABRICS: Record<FabricId, Fabric> = {
  raw: { name: 'Raw denim', color: '#26305a', stitch: '#c98d52', rough: 0.85, drape: 0.25, crinkle: 0.35, crease: 1, fade: 1, stiff: 0.3 },
  washed: { name: 'Washed denim', color: '#6f93bd', stitch: '#d8b27c', rough: 0.95, drape: 0.6, crinkle: 0.3, crease: 1, fade: 1, stiff: 0.16 },
  chino: { name: 'Cotton chino', color: '#c3a273', stitch: '#a98a5d', rough: 0.9, drape: 0.6, crinkle: 0.2, crease: 0.7, fade: 0.5, stiff: 0.14 },
  wool: { name: 'Wool', color: '#66636b', stitch: '#5b5860', rough: 1, drape: 1.3, crinkle: 0, crease: 0.08, fade: 0.15, stiff: 0.05, pleats: true },
  corduroy: { name: 'Corduroy', color: '#9a6b3f', stitch: '#7d5532', rough: 1, drape: 0.5, crinkle: 0.15, crease: 0.35, fade: 0.35, stiff: 0.2 },
  cargo: { name: 'Cargo', color: '#5f6146', stitch: '#4a4c36', rough: 0.95, drape: 0.6, crinkle: 0.35, crease: 0.45, fade: 0.45, stiff: 0.14, pockets: true },
  gym: { name: 'Gym shorts', color: '#25262c', stitch: '#3a3b43', rough: 0.72, drape: 1, crinkle: 0.4, crease: 0.12, fade: 0.12, stiff: 0.04, gym: true },
};
export const SHOES: Record<ShoeId, string> = { sneaker: 'Sneakers', runner: 'Chunky runners', loafer: 'Penny loafers', boot: 'Lace-up boots', chelsea: 'Chelsea boots', snow: 'Snow boots' };
export interface Option { name: string; color: string }
export const SHIRTS: Record<'tee' | 'oxford', Option> = { tee: { name: 'T-shirt', color: '#ddd5cb' }, oxford: { name: 'Button-down', color: '#a9c3e0' } };
export const MIDS: Record<MidId, Option> = { none: { name: 'None', color: '' }, cardigan: { name: 'Cardigan', color: '#48654f' }, crewneck: { name: 'Crew neck sweater', color: '#2f3a56' }, fisherman: { name: 'Fisherman sweater', color: '#e0d4bc' }, turtleneck: { name: 'Turtleneck', color: '#3a393e' }, hoodie: { name: 'Hoodie', color: '#8d8c91' } };
export const OUTERS: Record<OuterId, Option> = { none: { name: 'None', color: '' }, blazer: { name: 'Blazer', color: '#2a3452' }, trucker: { name: 'Trucker', color: '#2f4170' }, chore: { name: 'Chore coat', color: '#34559c' }, barn: { name: 'Barn coat', color: '#8f6c43' }, field: { name: 'Field jacket', color: '#5a5c3c' }, bomber: { name: 'Nylon bomber', color: '#2c2b31' }, leather: { name: 'Leather jacket', color: '#472418' }, shearling: { name: 'Shearling bomber', color: '#472418' }, shell: { name: 'Shiny shell', color: '#a9afb9' }, fleece: { name: 'Zip fleece', color: '#d9cbb0' }, puffer: { name: 'Puffer', color: '#26262b' }, rain: { name: 'Rain shell', color: '#d9622b' } };
export interface Item { colors: Option[]; fits?: boolean; materials?: Record<string, string>;
  /** Heading for the materials row when its options are something else, such as how the piece is fastened. */
  materialsTitle?: string }
const paints = (list: string): Option[] => list.split(', ').map(c => { const at = c.lastIndexOf(' '); return { name: c.slice(0, at), color: c.slice(at + 1) }; });
/** What each piece can be changed to. The first colour is the one its artwork is drawn in; the others shift from there. */
/** Any lens fits any frame. A see-through one lets his eyes show; the mirrored ones shine like metal. */
export const LENSES: Record<LensId, { name: string; color: string; opacity: number; shine?: number }> = {
  clear: { name: 'Clear', color: '#dfeef5', opacity: 0.22 }, dark: { name: 'Black', color: '#17161b', opacity: 1 }, green: { name: 'Bottle green', color: '#1f3a2c', opacity: 0.88 }, brown: { name: 'Brown', color: '#5a3219', opacity: 0.84 },
  yellow: { name: 'Yellow', color: '#f0b818', opacity: 0.55 }, rose: { name: 'Rose', color: '#e2607f', opacity: 0.55 }, blue: { name: 'Blue', color: '#3a7fc8', opacity: 0.55 }, mirror: { name: 'Silver mirror', color: '#aab4c6', opacity: 1, shine: 0.35 }, fire: { name: 'Fire mirror', color: '#e8622a', opacity: 1, shine: 0.35 },
};
/** The lens choices for a frame, starting with the one it comes with. */
const lensesFrom = (first: LensId) => Object.fromEntries([first, ...(Object.keys(LENSES) as LensId[]).filter(k => k !== first)].map(k => [k, LENSES[k].name]));
export const ITEMS: Record<string, Item> = {
  tank: { colors: paints('White #f4f2ee, Black #252428, Grey #9a9a9e, Navy #2b3350, Olive #5f6146') },
  tee: { fits: true, colors: paints('Cream #ddd5cb, White #f4f2ee, Grey #9a9a9e, Navy #2b3350, Black #252428, Rust #a4532f') },
  oxford: { fits: true, materialsTitle: 'Fabric', materials: { oxford: 'Oxford', linen: 'Linen', flannel: 'Flannel check', chambray: 'Chambray', corduroy: 'Corduroy', stripe: 'Stripe', wide: 'Wide stripe', paisley: 'Paisley', hawaiian: 'Hawaiian' }, colors: paints('Blue #8fb0d8, White #eef0f2, Pink #e3b4bb, Indigo #41587f, Red #a23a3a, Green #4f6b52, Teal #2c7a80, Black #29282c, Tan #a9743f, Chocolate #5a3826') },
  cardigan: { fits: true, materials: { shetland: 'Shetland wool', merino: 'Merino' }, colors: paints('Green #48654f, Oatmeal #c4b498, Grey #76777c, Navy #2f3a56, Burgundy #6b2b38, Mustard #b98a36') },
  crewneck: { fits: true, materials: { merino: 'Merino', lambswool: 'Lambswool' }, colors: paints('Navy #2f3a56, Grey #84838a, Camel #a9824f, Burgundy #6b2b38, Green #3f5c48, Cream #ddd2bd, Black #232226') },
  fisherman: { fits: true, colors: paints('Cream #e0d4bc, Oatmeal #b7a688, Navy #2e3853, Charcoal #45444a, Moss #5d6647, Rust #96522f') },
  turtleneck: { fits: true, materials: { merino: 'Merino', cashmere: 'Cashmere' }, colors: paints('Charcoal #3a393e, Black #232226, Cream #ddd2bd, Camel #a9824f, Navy #2b3450, Burgundy #632735') },
  blazer: { fits: true, materials: { wool: 'Wool', tweed: 'Tweed', corduroy: 'Corduroy' }, colors: paints('Navy #2a3452, Charcoal #3b3b41, Grey #7d7e84, Brown #6b4c38, Camel #a67f52, Forest #35473b') },
  trucker: { fits: true, materials: { denim: 'Denim', suede: 'Suede' }, colors: paints('Indigo #2f4170, Light wash #7c9cc2, Black #2a2a2f, Ecru #d8ccb2, Tan #a9743f, Chocolate #5a3826') },
  chore: { fits: true, colors: paints('Work blue #1a3b92, Navy #28324c, Olive #5b5f3f, Tan #a98555, Black #2a292c') },
  barn: { fits: true, materials: { duck: 'Duck canvas', waxed: 'Waxed cotton' }, colors: paints('Brown duck #8f6c43, Dark olive #4c4b33, Navy #2c3448, Black #2b2a2b') },
  mackinaw: { fits: true, materialsTitle: 'Pattern', materials: { plain: 'Plain', buffalo: 'Buffalo plaid' }, colors: paints('Red #a3262b, Forest #3a5541, Navy #2d3854, Charcoal #46454b, Camel #a67c4e, Cream #d8ccb4') },
  field: { fits: true, colors: paints('Army olive #5a5c3c, Khaki #a08e68, Navy #2d364c, Black #29292b') },
  bomber: { fits: true, colors: paints('Black #2c2b31, Sage #59614a, Navy #2a3350, Burgundy #552430') },
  leather: { fits: true, colors: paints('Dark brown #472418, Black #211d1e, Tan #8d5630, Oxblood #521a1e') },
  shearling: { fits: true, colors: paints('Dark brown #472418, Black #211d1e, Tan #8d5630') },
  hoodie: { fits: true, colors: paints('Grey #8d8c91, Black #28272b, Cream #ddd3c0, Forest #34503f, Washed purple #6d5a80, Orange #cf5f28') },
  shell: { fits: true, colors: paints('Silver #a9afb9, Black #1f2025, Cobalt #2446c4, Acid green #a9c92f, Orange #e2602a, Pink #dc7fa6') },
  fleece: { fits: true, materialsTitle: 'Pattern', materials: { mountains: 'Mountains', zigzag: 'Zigzag', nineties: 'Nineties', plain: 'Plain' }, colors: paints('Oatmeal #d9cbb0, Navy #27365c, Forest #2f5746, Purple #57407f, Brick #b04a30, Black #2a292e') },
  puffer: { fits: true, colors: paints('Black #26262b, Cobalt #2748b8, Red #b3282c, Forest #2f4d3c, Mustard #c4912f, Silver #a6abb4, Cream #ddd3c0') },
  parka: { fits: true, materials: { nylon: 'Nylon', corduroy: 'Corduroy' }, colors: paints('Sage #54604b, Navy #2b3450, Black #29292d, Red #b3222b, Tan #a9743f, Chocolate #5a3826, Rust #8f4a2c, Cream #d8ccb4') },
  rain: { fits: true, colors: paints('Orange #d9622b, Black #28292e, Teal #1f6f74, Yellow #d9ae2f, Olive #5c6142, Grey #85898f') },
  gym: { materials: { mesh: 'Mesh', jersey: 'Cotton jersey' }, colors: paints('Black #25262c, Navy #28365e, Grey #8b8c92, Red #a8262e, Green #2c5a43, Royal blue #2a4fae') },
  sock: { colors: paints('Cream #eeeae1, Grey #8f8e92, Black #222126, Navy #2c3654, Red #b02c30, Green #3f6148, Mustard #c4912f, Pink #dba0ae') },
  cargo: { materials: { cotton: 'Cotton ripstop', nylon: 'Nylon' }, colors: paints('Olive #5f6146, Black #29292d, Khaki #b39d74, Grey #75777b, Navy #2f3850') },
  duster: { fits: true, colors: paints('Black #29282c, Bone #cfc6b6, Ink #29324a, Moss #4b523d, Rust #87452b') },
  runner: { colors: paints('White #e9e7e1, Grey #9b9da2, Black #26262b, Acid green #a9c92f, Blue #3560c8') },
  crossbody: { materials: { nylon: 'Nylon', leather: 'Leather' }, colors: paints('Black #27272c, Olive #575b40, Brown #64361f, Orange #dd6428, Silver #a9adb6') },
  sling: { materials: { nylon: 'Nylon', leather: 'Leather' }, colors: paints('Black #27272c, Grey #85868c, Olive #575b40, Brown #64361f, Cobalt #2748b8') },
  messenger: { materials: { canvas: 'Waxed canvas', leather: 'Leather', nylon: 'Nylon' }, colors: paints('Olive #575b40, Tan #a06a3c, Brown #5c331f, Navy #2c3856, Black #27272c') },
  briefcase: { materials: { leather: 'Leather', aluminum: 'Aluminum' }, colors: paints('Brown #6b3a20, Tan #a8713f, Black #29282b, Oxblood #521a1e, Silver #a9adb6') },
  tote: { materials: { canvas: 'Canvas', leather: 'Leather' }, colors: paints('Natural #dccfb4, Black #29282c, Navy #2c3856, Tan #a06a3c, Red #a8322d') },
  backpack: { materials: { nylon: 'Nylon', canvas: 'Canvas' }, colors: paints('Navy #2b3656, Black #26262b, Olive #575b40, Orange #dd6428, Grey #85868c') },
  umbrella: { materialsTitle: 'Held', materials: { open: 'Open', closed: 'Closed' }, colors: paints('Black #26262b, Navy #2b3656, Yellow #e3b23a, Red #b8322f, Forest #2f4a3a, Sky #8fb4d4') },
  round: { materialsTitle: 'Lens', materials: lensesFrom('clear'), colors: paints('Gold #c79a4a, Silver #b4b8c0, Black #242226, Tortoise #6b3d20') },
  shades: { materialsTitle: 'Lens', materials: lensesFrom('dark'), colors: paints('Black #1d1b1e, Tortoise #6b3d20, Cream #e2d7c1, Red #b3262b, Clear blue #7fa3c4') },
  club: { materialsTitle: 'Lens', materials: lensesFrom('green'), colors: paints('Black #1d1b1e, Tortoise #6b3d20, Oxblood #5a1c24, Cream #e2d7c1') },
  aviator: { materialsTitle: 'Lens', materials: lensesFrom('green'), colors: paints('Gold #c79a4a, Silver #b4b8c0, Black #242226, Rose gold #c98a72') },
  wrap: { materialsTitle: 'Lens', materials: lensesFrom('mirror'), colors: paints('Silver #aab4c6, Black #1c1c22, Orange #e2672c, Green #5fae5a, Purple #7a57b8, White #eceae6') },
  links: { colors: paints('Silver #c3c7ce, Gold #cfa04a, Black #35343a') }, pearls: { colors: paints('Pearl #f1ebe0, Pink #e6c3c4, Black #3a3a42') },
  dress: { colors: paints('Brown #6b3a20, Black #211d1e, Tan #a8713f, Oxblood #521a1e, Green #3b4d3c') }, diver: { colors: paints('Black #1b1c20, Blue #1f3f7a, Green #1f5a40, White #ecebe6, Orange #d9622b') }, digital: { colors: paints('Black #1d1e22, Navy #26304d, Gray #7d8087, Olive #4d5238, White #e6e4de') },
  suit: { fits: true, materials: { wool: 'Wool', tweed: 'Tweed', corduroy: 'Corduroy' }, colors: paints('Navy #2a3452, Charcoal #3b3b41, Grey #7d7e84, Brown #6b4c38, Camel #a67f52, Forest #35473b') },
  fishing: { fits: true, colors: paints('Khaki #ab966b, Olive #5c6144, Black #2b2b2e, Navy #2f3b55, Cream #d3c8b0') },
  quilted: { fits: true, colors: paints('Olive #565c40, Black #29292d, Navy #2b3450, Rust #8f4a2c, Cream #cfc4ae') },
  overcoat: { fits: true, materials: { melton: 'Plain wool', herringbone: 'Herringbone' }, colors: paints('Camel #a67c4e, Charcoal #3b3a3f, Navy #262e45, Grey #7c7a7d, Dark green #34443a') },
  tie: { materialsTitle: 'Pattern', materials: { silk: 'Plain', stripe: 'Stripe', dot: 'Dots', paisley: 'Paisley', knit: 'Square knit' }, colors: paints('Burgundy #6e1f30, Navy #26304f, Green #2f5140, Gold #c08a35, Black #232228, Pink #d59aa6') },
  scarf: { materials: { lambswool: 'Plain wool', check: 'Check', paisley: 'Paisley', rib: 'Chunky rib' }, colors: paints('Red #a8322d, Camel #b88f5c, Grey #84838a, Navy #2c3654, Cream #dccfb8, Green #3f5c48') },
  beanie: { materials: { rib: 'Chunky rib', fine: 'Fine knit' }, colors: paints('Navy #2f3c5c, Black #262528, Grey #7d7c82, Rust #a5532c, Mustard #bd8f35, Cream #dccfb6') },
  cap: { materials: { cotton: 'Cotton twill', corduroy: 'Corduroy' }, colors: paints('Navy #2d3a5a, Black #262528, Khaki #b39c70, Green #3b5846, Red #a22a2f, Cream #ded3bc') },
  fedora: { materials: { felt: 'Wool felt', straw: 'Straw' }, colors: paints('Grey #6d6b70, Black #28272a, Brown #5d4030, Camel #ab8352, Natural straw #d8c08c') },
  openroad: { materials: { felt: 'Fur felt', straw: 'Straw' }, colors: paints('Silverbelly #cfc3ae, Black #28272a, Brown #5d4030, Tan #a57e55, Navy #2b3449, Natural straw #d8c08c') },
  widebrim: { materials: { felt: 'Wool felt', straw: 'Straw' }, colors: paints('Black #28272a, Camel #ab8352, Brown #5d4030, Grey #6d6b70, Cream #ddd0b6, Natural straw #d8c08c') },
  bucket: { materials: { cotton: 'Cotton twill', corduroy: 'Corduroy' }, colors: paints('Khaki #b39c70, Black #262528, Navy #2d3a5a, Olive #5f6146, Cream #ded3bc, Orange #cf5f28') },
  cowboy: { materials: { felt: 'Felt', straw: 'Straw' }, colors: paints('Tan #a57e55, Black #29272a, Brown #5a3c2a, Cream #ddd0b6, Natural straw #d8c08c') },
  raw: { colors: paints('Indigo #26305a, Black #25242a') }, washed: { colors: paints('Blue #6f93bd, Light blue #a3bdd6, Grey #85898f, Dark blue #46628c') },
  chino: { colors: paints('Khaki #c3a273, Stone #d6cab5, Olive #696a48, Navy #343e5c, Black #2c2b2e') }, wool: { colors: paints('Grey #66636b, Charcoal #3c3b41, Navy #2e364c, Brown #5f4a3b, Cream #d5c9b4') },
  corduroy: { colors: paints('Tan #9a6b3f, Chocolate #53382a, Olive #62633f, Navy #2f3a58, Rust #96502c, Cream #d6c8ab, Black #2b292c') },
  strap: { colors: paints('Brown #6e3a1f, Black #1d1a1c, Tan #a8703e, Oxblood #5a2024') }, web: { colors: paints('Olive #5f6544, Khaki #b39b6d, Navy #2e3957, Black #232226') },
  sneaker: { materials: { canvas: 'Canvas', leather: 'Leather', suede: 'Suede' }, colors: paints('Red #d3122f, White #f2efe8, Black #242226, Navy #2b3a66, Green #3f6a4c') },
  boot: { materials: { leather: 'Smooth leather', suede: 'Suede' }, colors: paints('Brown #66301b, Black #1f1b1c, Tan #a56b3a, Oxblood #58181c') },
  loafer: { materials: { leather: 'Smooth leather', suede: 'Suede' }, colors: paints('Burgundy #571a20, Black #211d1e, Brown #66301b, Tan #a56b3a') },
  chelsea: { materials: { leather: 'Smooth leather', suede: 'Suede' }, colors: paints('Black #221e1f, Brown #66301b, Tan #a56b3a, Sand #b89a72') },
  snow: { materials: { leather: 'Waxed leather', suede: 'Suede' }, colors: paints('Tan #96602f, Brown #66301b, Black #252122, Olive #555a3c') },
};
/** Hats with a shaped crown and a brim, and the color each takes in felt. */
export const FELT_HATS: Partial<Record<string, string>> = { fedora: 'Grey', openroad: 'Silverbelly', widebrim: 'Black', cowboy: 'Tan' };
export const STYLES: Record<PieceId, Record<string, string>> = {
  tee: { tee: 'T-shirt', tank: 'Tank top' }, shirt: { oxford: 'Button-down' }, mid: { cardigan: 'Cardigan', crewneck: 'Crew neck', fisherman: 'Fisherman', turtleneck: 'Turtleneck', hoodie: 'Hoodie' }, outer: { blazer: 'Blazer', trucker: 'Trucker', chore: 'Chore coat', barn: 'Barn coat', field: 'Field jacket', bomber: 'Bomber', leather: 'Leather jacket', shearling: 'Shearling bomber', shell: 'Shiny shell', fleece: 'Zip fleece', puffer: 'Puffer', rain: 'Rain shell' },
  bag: { crossbody: 'Crossbody', sling: 'Sling', messenger: 'Messenger', tote: 'Tote', backpack: 'Backpack', briefcase: 'Briefcase', umbrella: 'Umbrella' }, glasses: { round: 'Round', shades: 'Wayfarer', club: 'Clubmaster', aviator: 'Aviator', wrap: 'Y2K wrap' }, chain: { links: 'Chain', pearls: 'Pearls' }, watch: { dress: 'Leather strap', diver: 'Steel diver', digital: 'Digital' },
  hat: { beanie: 'Beanie', cap: 'Baseball cap', fedora: 'Fedora', openroad: 'Open road', widebrim: 'Wide brim', cowboy: 'Cowboy hat', bucket: 'Bucket hat' },
  vest: { quilted: 'Quilted vest', suit: 'Suit vest', fishing: 'Fishing vest' }, coat: { overcoat: 'Overcoat', duster: 'Draped long coat', parka: 'Down parka', mackinaw: 'Double mackinaw' }, scarf: { scarf: 'Scarf', tie: 'Necktie' },
  pants: Object.fromEntries(Object.entries(FABRICS).map(([k, f]) => [k, f.name])), belt: { strap: 'Leather', web: 'Canvas web' }, shoe: SHOES,
};

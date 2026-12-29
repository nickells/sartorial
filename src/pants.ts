// Fitting room. One unit in the 3D scene is one inch, so cuts use real garment measurements.
// THREE is a global from the three.js script tag; its types come from @types/three.
{
  /** True in ps2.html, the version of this page drawn like a PlayStation 2 game. */
  const PS2 = document.documentElement.dataset.look === 'ps2';

  // ---------- Types and data ----------
  type Measure = 'rise' | 'thigh' | 'knee' | 'hem' | 'inseam';
  type Cut = Record<Measure, number> & { cuffed?: boolean; /** Cut off around the knee, at the shorts inseam in inches. */ short?: boolean; shorts?: number; /** Drawn in with a cord at the ankle. Cargo pants only. */ cinched?: boolean };
  type FabricId = 'raw' | 'washed' | 'chino' | 'wool' | 'cargo' | 'gym';
  type BootId = 'boot' | 'chelsea' | 'snow';
  type LeatherShoeId = BootId | 'loafer';
  type ShoeId = 'sneaker' | 'runner' | LeatherShoeId;
  type BeltId = 'none' | 'strap' | 'web';
  type TeeId = 'none' | 'tee' | 'tank';
  type ShirtId = 'none' | 'oxford';
  /** How the button-down is worn. Open, it hangs loose and shows the T-shirt. */
  type FrontId = 'buttoned' | 'one' | 'two' | /** Open over a T-shirt with only the bottom button done up, and tucked in all round. */ 'ralph' | 'open';
  type MidId = 'none' | 'cardigan' | 'crewneck' | 'fisherman' | 'turtleneck' | 'hoodie';
  type OuterId = 'none' | 'blazer' | 'trucker' | 'chore' | 'barn' | 'field' | 'bomber' | 'leather' | 'shell' | 'fleece' | 'puffer' | 'rain';
  type VestId = 'none' | 'quilted' | 'suit' | 'fishing';
  type CoatId = 'none' | 'overcoat' | 'duster';
  type BagId = 'none' | 'crossbody' | 'sling' | 'messenger' | 'tote' | 'backpack' | 'briefcase';
  type GlassesId = 'none' | 'round' | 'shades' | 'club' | 'aviator' | 'wrap';
  type LensId = 'clear' | 'dark' | 'green' | 'brown' | 'yellow' | 'rose' | 'blue' | 'mirror' | 'fire';
  type ChainId = 'none' | 'links' | 'pearls';
  type ScarfId = 'none' | 'scarf' | 'tie';
  type HatId = 'none' | 'beanie' | 'cap' | 'fedora' | 'cowboy';
  type TopId = 'tucked' | 'cropped' | 'regular' | 'long';
  type TabId = 'hat' | 'tee' | 'shirt' | 'mid' | 'vest' | 'outer' | 'coat' | 'scarf' | 'pants' | 'shoe' | 'bag' | 'glasses' | 'chain';
  /** Everything he can wear. The belt has no tab of its own: it is part of the pants. */
  type PieceId = TabId | 'belt';
  type FitId = 'slim' | 'regular' | 'boxy';
  /** Choices made for one piece. Anything left out uses that piece's first option. */
  type PrintId = 'none' | 'stripe' | 'ringer' | 'pocket' | 'sun' | 'words' | 'daisy' | 'varsity' | 'mushroom' | 'wave';
  type CollarId = 'down' | 'camp';
  type SleevesId = 'long' | 'cuffed' | 'short';
  interface Look { color?: string; fit?: FitId; material?: string; top?: TopId; print?: PrintId; collar?: CollarId; sleeves?: SleevesId }
  /** A name for a random guy, and a line about him. */
  interface State { cut: Cut; preset: string; fabric: FabricId; shoe: ShoeId; belt: BeltId; tee: TeeId; shirt: ShirtId; front: FrontId; /** Whether jackets are done up. Shared, so it carries over from one jacket to the next. */ jacketShut: boolean; /** The same for vests, so a buttoned vest can go under an open jacket. */ vestShut: boolean; /** Whether a cardigan is worn open. */ knitOpen: boolean; mid: MidId; vest: VestId; outer: OuterId; coat: CoatId; scarf: ScarfId; hat: HatId; bag: BagId; glasses: GlassesId; chain: ChainId; dark: boolean; live: boolean; close: boolean; tab: TabId;
    /** What to put back on when a piece is switched on again. */
    last: Partial<Record<PieceId, string>>; looks: Record<string, Look>; wear: number; pinned: Cut | null; /** The ready-made outfit he has on, until something is changed by hand. */ outfit: string; /** How the randomizer chose its colors. */ scheme: string; /** Bare ankles. Loafers start this way. */ sockless: boolean }
  interface Fabric { name: string; color: string; stitch: string; rough: number; drape: number; crinkle: number;
    /** Depth of set-in creases, how much the colour fades with wear, and how strongly cloth resists folding. */
    crease: number; fade: number; stiff: number; pleats?: boolean; /** Has a big flap pocket on each thigh. */ pockets?: boolean; /** Pull-on shorts: elastic waist and drawstring, no fly, belt loops or back pockets. */ gym?: boolean }

  /** Widths are measured flat, seam to seam, the way online shops list them. */
  const PRESETS: Record<string, Cut> = {
    Skinny: { rise: 9, thigh: 11, knee: 7.4, hem: 6, inseam: 32.5 },
    Slim: { rise: 9.8, thigh: 11.8, knee: 8.2, hem: 6.9, inseam: 31.5 },
    Straight: { rise: 10.8, thigh: 12.6, knee: 9.2, hem: 8.4, inseam: 31.5 },
    Tapered: { rise: 11.4, thigh: 13.8, knee: 10, hem: 7.2, inseam: 28.5 },
    Wide: { rise: 12.2, thigh: 14, knee: 11.8, hem: 11.2, inseam: 29.2 },
    Barrel: { rise: 11.8, thigh: 14, knee: 13.6, hem: 8, inseam: 28 },
    Flare: { rise: 10.4, thigh: 11.6, knee: 8.2, hem: 11, inseam: 31 },
    Baggy: { rise: 9.4, thigh: 15, knee: 12.6, hem: 11, inseam: 33.5 },
  };
  const SLIDERS: { key: Measure; name: string; min: number; max: number }[] = [
    { key: 'rise', name: 'Rise', min: 8.5, max: 13.5 },
    { key: 'thigh', name: 'Thigh width', min: 11, max: 16 },
    { key: 'knee', name: 'Knee width', min: 7.4, max: 14 },
    { key: 'hem', name: 'Hem width', min: 6, max: 13 },
    { key: 'inseam', name: 'Inseam', min: 24, max: 35 },
  ];
  const SLIDER_STEP = 0.1;
  const FABRICS: Record<FabricId, Fabric> = {
    raw: { name: 'Raw denim', color: '#26305a', stitch: '#c98d52', rough: 0.85, drape: 0.25, crinkle: 0.35, crease: 1, fade: 1, stiff: 0.3 },
    washed: { name: 'Washed denim', color: '#6f93bd', stitch: '#d8b27c', rough: 0.95, drape: 0.6, crinkle: 0.3, crease: 1, fade: 1, stiff: 0.16 },
    chino: { name: 'Cotton chino', color: '#c3a273', stitch: '#a98a5d', rough: 0.9, drape: 0.6, crinkle: 0.2, crease: 0.7, fade: 0.5, stiff: 0.14 },
    wool: { name: 'Wool', color: '#66636b', stitch: '#5b5860', rough: 1, drape: 1.3, crinkle: 0, crease: 0.08, fade: 0.15, stiff: 0.05, pleats: true },
    cargo: { name: 'Cargo', color: '#5f6146', stitch: '#4a4c36', rough: 0.95, drape: 0.6, crinkle: 0.35, crease: 0.45, fade: 0.45, stiff: 0.14, pockets: true },
    gym: { name: 'Gym shorts', color: '#25262c', stitch: '#3a3b43', rough: 0.72, drape: 1, crinkle: 0.4, crease: 0.12, fade: 0.12, stiff: 0.04, gym: true },
  };
  const SHOES: Record<ShoeId, string> = { sneaker: 'Sneakers', runner: 'Chunky runners', loafer: 'Penny loafers', boot: 'Lace-up boots', chelsea: 'Chelsea boots', snow: 'Snow boots' };
  interface Option { name: string; color: string }
  const SHIRTS: Record<'tee' | 'oxford', Option> = { tee: { name: 'T-shirt', color: '#ddd5cb' }, oxford: { name: 'Button-down', color: '#a9c3e0' } };
  const MIDS: Record<MidId, Option> = { none: { name: 'None', color: '' }, cardigan: { name: 'Cardigan', color: '#48654f' }, crewneck: { name: 'Crew neck sweater', color: '#2f3a56' }, fisherman: { name: 'Fisherman sweater', color: '#e0d4bc' }, turtleneck: { name: 'Turtleneck', color: '#3a393e' }, hoodie: { name: 'Hoodie', color: '#8d8c91' } };
  const OUTERS: Record<OuterId, Option> = { none: { name: 'None', color: '' }, blazer: { name: 'Blazer', color: '#2a3452' }, trucker: { name: 'Trucker', color: '#2f4170' }, chore: { name: 'Chore coat', color: '#34559c' }, barn: { name: 'Barn coat', color: '#8f6c43' }, field: { name: 'Field jacket', color: '#5a5c3c' }, bomber: { name: 'Nylon bomber', color: '#2c2b31' }, leather: { name: 'Leather jacket', color: '#472418' }, shell: { name: 'Shiny shell', color: '#a9afb9' }, fleece: { name: 'Zip fleece', color: '#d9cbb0' }, puffer: { name: 'Puffer', color: '#26262b' }, rain: { name: 'Rain shell', color: '#d9622b' } };
  interface Item { colors: Option[]; fits?: boolean; materials?: Record<string, string>;
    /** Heading for the materials row when its options are something else, such as how the piece is fastened. */
    materialsTitle?: string }
  const paints = (list: string): Option[] => list.split(', ').map(c => { const at = c.lastIndexOf(' '); return { name: c.slice(0, at), color: c.slice(at + 1) }; });
  /** What each piece can be changed to. The first colour is the one its artwork is drawn in; the others shift from there. */
  /** Any lens fits any frame. A see-through one lets his eyes show; the mirrored ones shine like metal. */
  const LENSES: Record<LensId, { name: string; color: string; opacity: number; shine?: number }> = {
    clear: { name: 'Clear', color: '#dfeef5', opacity: 0.22 }, dark: { name: 'Black', color: '#17161b', opacity: 1 }, green: { name: 'Bottle green', color: '#1f3a2c', opacity: 0.88 }, brown: { name: 'Brown', color: '#5a3219', opacity: 0.84 },
    yellow: { name: 'Yellow', color: '#f0b818', opacity: 0.55 }, rose: { name: 'Rose', color: '#e2607f', opacity: 0.55 }, blue: { name: 'Blue', color: '#3a7fc8', opacity: 0.55 }, mirror: { name: 'Silver mirror', color: '#aab4c6', opacity: 1, shine: 0.35 }, fire: { name: 'Fire mirror', color: '#e8622a', opacity: 1, shine: 0.35 },
  };
  /** The lens choices for a frame, starting with the one it comes with. */
  const lensesFrom = (first: LensId) => Object.fromEntries([first, ...(Object.keys(LENSES) as LensId[]).filter(k => k !== first)].map(k => [k, LENSES[k].name]));
  const ITEMS: Record<string, Item> = {
    tank: { colors: paints('White #f4f2ee, Black #252428, Grey #9a9a9e, Navy #2b3350, Olive #5f6146') },
    tee: { fits: true, colors: paints('Cream #ddd5cb, White #f4f2ee, Grey #9a9a9e, Navy #2b3350, Black #252428, Rust #a4532f') },
    oxford: { fits: true, materialsTitle: 'Fabric', materials: { oxford: 'Oxford', linen: 'Linen', flannel: 'Flannel check', chambray: 'Chambray', stripe: 'Stripe', wide: 'Wide stripe', paisley: 'Paisley', hawaiian: 'Hawaiian' }, colors: paints('Blue #8fb0d8, White #eef0f2, Pink #e3b4bb, Indigo #41587f, Red #a23a3a, Green #4f6b52, Teal #2c7a80, Black #29282c') },
    cardigan: { fits: true, materials: { shetland: 'Shetland wool', merino: 'Merino' }, colors: paints('Green #48654f, Oatmeal #c4b498, Grey #76777c, Navy #2f3a56, Burgundy #6b2b38, Mustard #b98a36') },
    crewneck: { fits: true, materials: { merino: 'Merino', lambswool: 'Lambswool' }, colors: paints('Navy #2f3a56, Grey #84838a, Camel #a9824f, Burgundy #6b2b38, Green #3f5c48, Cream #ddd2bd, Black #232226') },
    fisherman: { fits: true, colors: paints('Cream #e0d4bc, Oatmeal #b7a688, Navy #2e3853, Charcoal #45444a, Moss #5d6647, Rust #96522f') },
    turtleneck: { fits: true, materials: { merino: 'Merino', cashmere: 'Cashmere' }, colors: paints('Charcoal #3a393e, Black #232226, Cream #ddd2bd, Camel #a9824f, Navy #2b3450, Burgundy #632735') },
    blazer: { fits: true, materials: { wool: 'Wool', tweed: 'Tweed', corduroy: 'Corduroy' }, colors: paints('Navy #2a3452, Charcoal #3b3b41, Grey #7d7e84, Brown #6b4c38, Camel #a67f52, Forest #35473b') },
    trucker: { fits: true, materials: { denim: 'Denim', suede: 'Suede' }, colors: paints('Indigo #2f4170, Light wash #7c9cc2, Black #2a2a2f, Ecru #d8ccb2, Tan #a9743f, Chocolate #5a3826') },
    chore: { fits: true, colors: paints('Work blue #1a3b92, Navy #28324c, Olive #5b5f3f, Tan #a98555, Black #2a292c') },
    barn: { fits: true, materials: { duck: 'Duck canvas', waxed: 'Waxed cotton' }, colors: paints('Brown duck #8f6c43, Dark olive #4c4b33, Navy #2c3448, Black #2b2a2b') },
    field: { fits: true, colors: paints('Army olive #5a5c3c, Khaki #a08e68, Navy #2d364c, Black #29292b') },
    bomber: { fits: true, colors: paints('Black #2c2b31, Sage #59614a, Navy #2a3350, Burgundy #552430') },
    leather: { fits: true, colors: paints('Dark brown #472418, Black #211d1e, Tan #8d5630, Oxblood #521a1e') },
    hoodie: { fits: true, colors: paints('Grey #8d8c91, Black #28272b, Cream #ddd3c0, Forest #34503f, Washed purple #6d5a80, Orange #cf5f28') },
    shell: { fits: true, colors: paints('Silver #a9afb9, Black #1f2025, Cobalt #2446c4, Acid green #a9c92f, Orange #e2602a, Pink #dc7fa6') },
    fleece: { fits: true, materialsTitle: 'Pattern', materials: { mountains: 'Mountains', zigzag: 'Zigzag', nineties: 'Nineties', plain: 'Plain' }, colors: paints('Oatmeal #d9cbb0, Navy #27365c, Forest #2f5746, Purple #57407f, Brick #b04a30, Black #2a292e') },
    puffer: { fits: true, colors: paints('Black #26262b, Cobalt #2748b8, Red #b3282c, Forest #2f4d3c, Mustard #c4912f, Silver #a6abb4, Cream #ddd3c0') },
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
    round: { materialsTitle: 'Lens', materials: lensesFrom('clear'), colors: paints('Gold #c79a4a, Silver #b4b8c0, Black #242226, Tortoise #6b3d20') },
    shades: { materialsTitle: 'Lens', materials: lensesFrom('dark'), colors: paints('Black #1d1b1e, Tortoise #6b3d20, Cream #e2d7c1, Red #b3262b, Clear blue #7fa3c4') },
    club: { materialsTitle: 'Lens', materials: lensesFrom('green'), colors: paints('Black #1d1b1e, Tortoise #6b3d20, Oxblood #5a1c24, Cream #e2d7c1') },
    aviator: { materialsTitle: 'Lens', materials: lensesFrom('green'), colors: paints('Gold #c79a4a, Silver #b4b8c0, Black #242226, Rose gold #c98a72') },
    wrap: { materialsTitle: 'Lens', materials: lensesFrom('mirror'), colors: paints('Silver #aab4c6, Black #1c1c22, Orange #e2672c, Green #5fae5a, Purple #7a57b8, White #eceae6') },
    links: { colors: paints('Silver #c3c7ce, Gold #cfa04a, Black #35343a') }, pearls: { colors: paints('Pearl #f1ebe0, Pink #e6c3c4, Black #3a3a42') },
    suit: { fits: true, materials: { wool: 'Wool', tweed: 'Tweed', corduroy: 'Corduroy' }, colors: paints('Navy #2a3452, Charcoal #3b3b41, Grey #7d7e84, Brown #6b4c38, Camel #a67f52, Forest #35473b') },
    fishing: { fits: true, colors: paints('Khaki #ab966b, Olive #5c6144, Black #2b2b2e, Navy #2f3b55, Cream #d3c8b0') },
    quilted: { fits: true, colors: paints('Olive #565c40, Black #29292d, Navy #2b3450, Rust #8f4a2c, Cream #cfc4ae') },
    overcoat: { fits: true, materials: { melton: 'Plain wool', herringbone: 'Herringbone' }, colors: paints('Camel #a67c4e, Charcoal #3b3a3f, Navy #262e45, Grey #7c7a7d, Dark green #34443a') },
    tie: { materialsTitle: 'Pattern', materials: { silk: 'Plain', stripe: 'Stripe', dot: 'Dots', paisley: 'Paisley', knit: 'Square knit' }, colors: paints('Burgundy #6e1f30, Navy #26304f, Green #2f5140, Gold #c08a35, Black #232228, Pink #d59aa6') },
    scarf: { materials: { lambswool: 'Plain wool', check: 'Check', paisley: 'Paisley', rib: 'Chunky rib' }, colors: paints('Red #a8322d, Camel #b88f5c, Grey #84838a, Navy #2c3654, Cream #dccfb8, Green #3f5c48') },
    beanie: { materials: { rib: 'Chunky rib', fine: 'Fine knit' }, colors: paints('Navy #2f3c5c, Black #262528, Grey #7d7c82, Rust #a5532c, Mustard #bd8f35, Cream #dccfb6') },
    cap: { materials: { cotton: 'Cotton twill', corduroy: 'Corduroy' }, colors: paints('Navy #2d3a5a, Black #262528, Khaki #b39c70, Green #3b5846, Red #a22a2f, Cream #ded3bc') },
    fedora: { materials: { felt: 'Wool felt', straw: 'Straw' }, colors: paints('Grey #6d6b70, Black #28272a, Brown #5d4030, Camel #ab8352, Natural straw #d8c08c') },
    cowboy: { materials: { felt: 'Felt', straw: 'Straw' }, colors: paints('Tan #a57e55, Black #29272a, Brown #5a3c2a, Cream #ddd0b6, Natural straw #d8c08c') },
    raw: { colors: paints('Indigo #26305a, Black #25242a') }, washed: { colors: paints('Blue #6f93bd, Light blue #a3bdd6, Grey #85898f, Dark blue #46628c') },
    chino: { colors: paints('Khaki #c3a273, Stone #d6cab5, Olive #696a48, Navy #343e5c, Black #2c2b2e') }, wool: { colors: paints('Grey #66636b, Charcoal #3c3b41, Navy #2e364c, Brown #5f4a3b, Cream #d5c9b4') },
    strap: { colors: paints('Brown #6e3a1f, Black #1d1a1c, Tan #a8703e, Oxblood #5a2024') }, web: { colors: paints('Olive #5f6544, Khaki #b39b6d, Navy #2e3957, Black #232226') },
    sneaker: { materials: { canvas: 'Canvas', leather: 'Leather', suede: 'Suede' }, colors: paints('Red #d3122f, White #f2efe8, Black #242226, Navy #2b3a66, Green #3f6a4c') },
    boot: { materials: { leather: 'Smooth leather', suede: 'Suede' }, colors: paints('Brown #66301b, Black #1f1b1c, Tan #a56b3a, Oxblood #58181c') },
    loafer: { materials: { leather: 'Smooth leather', suede: 'Suede' }, colors: paints('Burgundy #571a20, Black #211d1e, Brown #66301b, Tan #a56b3a') },
    chelsea: { materials: { leather: 'Smooth leather', suede: 'Suede' }, colors: paints('Black #221e1f, Brown #66301b, Tan #a56b3a, Sand #b89a72') },
    snow: { materials: { leather: 'Waxed leather', suede: 'Suede' }, colors: paints('Tan #96602f, Brown #66301b, Black #252122, Olive #555a3c') },
  };
  const colorOf = (id: string) => S.looks[id]?.color ?? ITEMS[id].colors[0].color;
  /** How each jacket and vest does up. */
  const FASTENS: Record<string, string> = { blazer: 'Buttoned', trucker: 'Buttoned', chore: 'Buttoned', barn: 'Buttoned', field: 'Snapped', bomber: 'Zipped', leather: 'Zipped', shell: 'Zipped', fleece: 'Zipped', puffer: 'Zipped', rain: 'Zipped', quilted: 'Buttoned', suit: 'Buttoned', fishing: 'Zipped', cardigan: 'Buttoned' };
  const isShut = (id: string) => id in FASTENS && (id === 'cardigan' ? !S.knitOpen : id in STYLES.vest ? S.vestShut : S.jacketShut);
  const PRINTS: Record<PrintId, string> = { none: 'Plain', stripe: 'Striped', ringer: 'Ringer', pocket: 'Pocket', sun: 'Sunset', words: 'Punk band', daisy: 'Daisy', varsity: 'Varsity', mushroom: 'Mushrooms', wave: 'Big wave' };
  /** The button-down's collar and sleeves. Until he picks his own, a Hawaiian print comes with a camp collar and short sleeves, and any other fabric with neither. */
  const chosenCollar = (): CollarId => S.looks.oxford?.collar ?? (materialOf('oxford') === 'hawaiian' ? 'camp' : 'down');
  const sleevesOf = (id: string): SleevesId => S.looks[id]?.sleeves ?? (id === 'tee' || (id === 'oxford' && materialOf(id) === 'hawaiian') ? 'short' : 'long');
  const printOf = (id: string): PrintId => { const print = S.looks[id]?.print; return print && print in PRINTS ? print : 'none'; }; // a saved outfit may have a print that has since been removed
  const fitOf = (id: string): FitId => S.looks[id]?.fit ?? 'regular';
  const materialOf = (id: string) => { const all = Object.keys(ITEMS[id].materials ?? { '': '' }), chosen = S.looks[id]?.material; return chosen && all.includes(chosen) ? chosen : all[0]; }; // a saved material may no longer exist
  /** Extra room each fit adds, in inches: at the waist, through the sleeve, and how straight the sides hang (0 to 1). */
  const FITS: Record<FitId, { waist: number; arm: number; hang: number }> = { slim: { waist: -0.55, arm: -0.14, hang: 0 }, regular: { waist: 0, arm: 0, hang: 0.25 }, boxy: { waist: 0.3, arm: 0.32, hang: 0.8 } };
  const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  /** Moves a colour by the same amount as the base colour has moved, so thread, fades and scuffs keep their contrast in any colour. */
  const shiftFrom = (ref: string, target: string) => {
    if (ref === target) return (c: string) => c;
    const a = rgb(ref), b = rgb(target);
    return (c: string) => c[0] === '#' ? '#' + rgb(c).map((v, i) => Math.round(Math.min(255, Math.max(0, v + b[i] - a[i]))).toString(16).padStart(2, '0')).join('') : c;
  };
  const TOPS: Record<TopId, string> = { tucked: 'Tucked in', cropped: 'Cropped', regular: 'Regular', long: 'Long' };

  const S: State = { cut: { ...PRESETS.Wide }, preset: 'Wide', fabric: 'raw', shoe: 'sneaker', belt: 'strap', tee: 'none', shirt: 'oxford', front: 'buttoned', jacketShut: false, vestShut: false, knitOpen: false, mid: 'none', vest: 'none', outer: 'none', coat: 'none', scarf: 'none', hat: 'none', bag: 'none', glasses: 'none', chain: 'none', dark: false, live: true, close: false, tab: 'shirt', last: {}, looks: {}, wear: 0.55, pinned: null, outfit: '', scheme: '', sockless: false };

  /** Which shirts can be seen. A turtleneck replaces both, and a pullover holds the button-down shut. */
  /** A suit vest is cut close, so it goes under a cardigan, and is not worn with a chunky pullover at all. */
  const vestInside = () => S.vest === 'suit' && S.mid === 'cardigan', tooChunky = (mid: MidId | undefined) => mid === 'crewneck' || mid === 'fisherman' || mid === 'hoodie';
  const inPullover = () => S.mid === 'crewneck' || S.mid === 'fisherman' || S.mid === 'hoodie';
  const ALL_BUT_ONE = 9; // buttons undone in a Ralph tuck
  /** A tie buttons any collar up. */
  const collarOf = (): CollarId => S.scarf === 'tie' ? 'down' : chosenCollar();
  /** Whether a camp collar shows: no top button, and a front that folds back flat into small lapels. A pullover holds it shut like any other shirt. */
  const campCollar = () => S.shirt !== 'none' && collarOf() === 'camp' && S.mid !== 'turtleneck' && !inPullover();
  const shirtsSeen = () => {
    const turtle = S.mid === 'turtleneck', oxford = S.shirt !== 'none' && !turtle, open = oxford && S.front === 'open' && !inPullover();
    const undone = oxford && !inPullover() ? { buttoned: 0, one: 1, two: 2, ralph: ALL_BUT_ONE, open: 0 }[S.front] + (campCollar() && !open && S.front !== 'ralph' ? 1 : 0) : 0; // buttons undone at the neck. A camp collar never has the top one
    return { turtle, oxford, open, undone, tee: S.tee !== 'none' && !turtle && (!oxford || open || undone > 0) };
  };
  /** How creased the button-down is, from freshly ironed (0) to slept in (1). It moves in steps, because each one rebuilds the shirt. */
  const CREASE_STEPS = 8, creased = () => Math.round(smooth(0, 1, S.wear) * CREASE_STEPS) / CREASE_STEPS;
  /** How long a shirt or turtleneck is worn. An open button-down cannot be tucked in, so it hangs long instead. */
  /** The turtleneck's ribbing is drawn at a set height, so its regular and long hems stay within that. */
  const turtleneckEnd = (other: number) => { const top = topOf('turtleneck'), LONG = 35; return top === 'regular' ? TURTLENECK_HEM_Y : top === 'long' ? LONG : other; };
  const topOf = (id: string): TopId => { const chosen = S.looks[id]?.top, top = chosen && chosen in TOPS ? chosen : 'tucked'; /* an outfit saved by an older version may have a part tuck */ if (id in STYLES.tee && shirtsSeen().undone) return 'tucked'; if (id === 'oxford' && S.front === 'ralph') return 'tucked'; return id === 'oxford' && S.front === 'open' && top === 'tucked' ? 'long' : top; };

  // ---------- Body proportions, in inches from the floor ----------
  const HEIGHT = 71, CROTCH_Y = 31, HIP_Y = 36, KNEE_Y = 19.5, ANKLE_Y = 3.2, PELVIS_Y = 38, SPINE_Y = 43, NECK_Y = 60.5;
  const SHOULDER_Y = 54.8, ELBOW_Y = 45.2, WRIST_Y = 35.6, HIP_X = 3.9, SHOULDER_X = 7.1;
  /** Turns rise into waistband height; the front rise is measured along a curve, so it starts just under the crotch point. */
  const RISE_BASE_Y = 29.8;
  const CROP_HEM_Y = 40.8, REGULAR_HEM_Y = 36.2, LONG_HEM_Y = 32.5, CARDIGAN_HEM_Y = 37.4, BOMBER_HEM_Y = 39.2, TRUCKER_HEM_Y = 38.5, CHORE_HEM_Y = 31.6, RAIN_HEM_Y = 34.2, VEST_HEM_Y = 36.4, SUIT_VEST_HEM_Y = 37.6, FISHING_HEM_Y = 38.4, COAT_HEM_Y = 22, DUSTER_HEM_Y = 13.5, FISHERMAN_HEM_Y = 36.8, TURTLENECK_HEM_Y = 37.6;
  const BODY_THIGH_FLAT = 11;
  /** Each leg crosses the centre line by this much at the crotch; the overlap is trimmed flat. */
  const CROTCH_OVERLAP = -1.6;

  // ---------- Small maths helpers ----------
  const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  /** Straight-line lookup through [position, value] pairs sorted by position. */
  const along = (pts: number[][], v: number) => {
    if (v <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (v - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
    return pts[pts.length - 1][1];
  };
  /** Smooth curve through hem, knee and thigh that never bulges past those three points. */
  const profile = (h: number, a: number[], b: number[], c: number[]) => {
    const s1 = (b[1] - a[1]) / (b[0] - a[0]), s2 = (c[1] - b[1]) / (c[0] - b[0]);
    const mid = s1 * s2 > 0 ? (2 * s1 * s2) / (s1 + s2) : 0;
    const [p, q, m0, m1] = h < b[0] ? [a, b, s1, mid] : [b, c, mid, s2];
    const w = q[0] - p[0], t = clamp((h - p[0]) / w), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * w * m0 + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * w * m1;
  };

  // ---------- Pants shape, shared by the 3D mesh and the small drawings ----------
  const LEG_RADIUS = [[2, 1.5], [6, 1.65], [13, 2.3], [16.5, 2.2], [19.5, 2.2], [25, 2.9], [31, 3.4], [34, 3.5]];
  const BODY_HALF_WIDTH = [[30, 7.1], [35, 6.9], [39, 6.1], [43, 5.5], [48, 5.9], [53, 6.6], [55.4, 6.95], [56.2, 7], [56.8, 6.7], [57.4, 5.8], [58.05, 4.5], [58.8, 3.1], [60, 2.2], [63, 2]];
  const BODY_HALF_DEPTH = [[30, 4.1], [35, 4.5], [39, 4], [43, 3.6], [50, 4.2], [55, 3.7], [57, 2.9], [58.8, 2.5], [60, 2.2], [63, 2]];

  /** Crotch height. Close-cut thighs sit up near the body; roomy ones hang low, at CROTCH_Y. Inches, by flat thigh width. */
  const CROTCH_LIFT = 1.5, CLOSE_THIGH = 12.6, ROOMY_THIGH = 13.8;
  const crotchOf = (c: Cut) => CROTCH_Y + CROTCH_LIFT * (1 - smooth(CLOSE_THIGH, ROOMY_THIGH, c.thigh));
  const SHORTS_INSEAM = 8.5, SHORTS_MIN = 3, SHORTS_MAX = 14, SHORTS_STEP = 0.5;
  /** Where shorts end, by how far the hem is above the knee. */
  const shortsName = (above: number) => above > 8 ? 'Very short' : above > 4.5 ? 'Mid-thigh' : above > 1.2 ? 'Just above the knee' : above > -1.2 ? 'At the knee' : 'Below the knee';
  const TURN_UP = 1.75; // height of a rolled pants cuff, in inches
  const CUFF_TOP_Y = 6.8; // top of the snow boots' fleece cuff
  const isBoot = (shoe: ShoeId): shoe is BootId => shoe === 'boot' || shoe === 'chelsea' || shoe === 'snow';
  const fit = (c: Cut, shoe: ShoeId) => {
    const crotchY = crotchOf(c);
    // A narrow hem catches on top of the shoe; a wide one falls past it towards the floor.
    // Snow boots are the exception: the pants are tucked into the cuff.
    const inseam = c.short ? c.shorts ?? SHORTS_INSEAM : c.inseam, TUCK_Y = 6, tucked = shoe === 'snow' && crotchY - inseam < TUCK_Y + 0.3, cinched = !!c.cinched && !c.short && !tucked, lowest = tucked ? TUCK_Y : cinched ? 3.8 : lerp(3.3, 0.35, smooth(6.8, 10, c.hem));
    const CINCH_RADIUS = 2.1, CINCH_RISE = 3; // the cord pulls the hem in to the ankle, and the leg balloons over it
    const cuffed = !!c.cuffed && !tucked && !cinched, wanted = crotchY - inseam + (cuffed ? TURN_UP : 0);
    const hemY = Math.max(lowest, wanted), excess = tucked ? 0 : Math.max(0, lowest - wanted);
    const waistY = RISE_BASE_Y + c.rise;
    // Flat width is half the circumference, so radius = flat width / pi.
    const TUCKED_RADIUS = 2.25;
    const hem = [hemY, tucked ? Math.min(TUCKED_RADIUS, c.hem / Math.PI) : c.hem / Math.PI], knee = [KNEE_Y, c.knee / Math.PI], thigh = [crotchY, c.thigh / Math.PI];
    const radius = (h: number) => {
      const shoeRadius = isBoot(shoe) && h < 9.5 ? (shoe === 'snow' ? 0 : 2.65) : h < 4.6 ? 2.05 : 0;
      const loose = c.short ? lerp(thigh[1] * 0.96, thigh[1], smooth(hemY, crotchY, h)) : profile(Math.min(h, crotchY), hem, knee, thigh), cloth = cinched ? lerp(CINCH_RADIUS, loose, smooth(hemY, hemY + CINCH_RISE, h)) : loose; // inside the cuff, then billowing out above it
      return Math.max(tucked ? Math.min(cloth, TUCKED_RADIUS + Math.max(0, h - CUFF_TOP_Y) * 0.8) : cloth, along(LEG_RADIUS, h) + 0.12, shoeRadius);
    };
    /** Centre and half-size of one leg's cross-section at height h. Above the crotch the two legs merge into the seat. */
    const section = (h: number) => {
      // Spare cloth at the top of the thigh hangs front and back rather than sticking out sideways.
      const full = radius(h), squash = Math.max(0, full - along(LEG_RADIUS, h)) * 0.4 * smooth(20, crotchY, h);
      const r = full - squash, depth = full + squash * 0.5, legX = HIP_X + Math.max(0, r - HIP_X) * 0.5;
      if (h <= crotchY) {
        // The inner edges close up just below the crotch so the legs join without a gap.
        const inner = lerp(legX - r, CROTCH_OVERLAP, smooth(crotchY - 2.2, crotchY, h)), outer = legX + r;
        return { cx: (outer + inner) / 2, rx: (outer - inner) / 2, rz: depth };
      }
      const t = (h - crotchY) / (waistY - crotchY);
      const waistWidth = along(BODY_HALF_WIDTH, waistY) + 0.25;
      const outer = Math.max(lerp(legX + r, waistWidth, Math.pow(t, 1.6)), along(BODY_HALF_WIDTH, h) + 0.25);
      const cx = lerp((legX + r + CROTCH_OVERLAP) / 2, 0, smooth(-0.15, 0.5, t));
      return { cx, rx: outer - cx, rz: Math.max(lerp(depth, along(BODY_HALF_DEPTH, waistY) + 0.2, t), along(BODY_HALF_DEPTH, h) + 0.2) };
    };
    /** Shapes are built in rows of points at the same height, so remember each height. */
    const once = <T,>(work: (h: number) => T) => { const known = new Map<number, T>(); return (h: number) => { let v = known.get(h); if (v === undefined) { v = work(h); known.set(h, v); } return v; }; };
    return { hemY, crotchY, excess, tucked, cuffed, cinched, waistY, radius: once(radius), section: once(section) };
  };

  const cutIcon = (c: Cut) => {
    const f = fit(c, 'sneaker'), out: string[] = [], inn: string[] = [], steps = 24;
    for (let i = 0; i <= steps; i++) {
      const h = lerp(f.waistY, f.hemY, i / steps), s = f.section(h), y = (44 - h).toFixed(1);
      out.push(`${(s.cx + s.rx).toFixed(1)} ${y}`);
      if (h < f.crotchY) inn.unshift(`${Math.max(0.3, s.cx - s.rx).toFixed(1)} ${y}`);
    }
    const leg = `M0 ${(44 - f.waistY).toFixed(1)}L${out.join('L')}L${inn.join('L')}L0 ${(44 - f.crotchY).toFixed(1)}Z`;
    return `<svg viewBox="-11 0 22 45" aria-hidden="true"><path d="${leg}"/><path d="${leg}" transform="scale(-1 1)"/></svg>`;
  };

  // ---------- Controls: one tab per piece of clothing ----------
  const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
  let onWear: () => void = () => {}; // the 3D scene plugs in here once it starts
  let onLook: () => void = () => {};
  let onAge: () => void = () => {};

  const TABS: Record<TabId, string> = { hat: 'Hat', tee: 'T-shirt', shirt: 'Button-down', mid: 'Knit', vest: 'Vest', outer: 'Jacket', coat: 'Coat', scarf: 'Neckwear', pants: 'Pants', shoe: 'Shoes', bag: 'Bag', glasses: 'Glasses', chain: 'Chain' };
  /** Line drawings for the tabs, on a 24 by 24 grid. */
  const SYMBOLS: Record<TabId, string> = {
    hat: 'M2.5 16.5c5 3 14 3 19 0M6.5 18 7.3 8.5c.2-2.3 2.2-2.8 4.7-1.5 2.5-1.3 4.5-.8 4.7 1.5l.8 9.5M7 14.2c3 1.2 7 1.2 10 0',
    tee: 'M8.5 4 3 7l2 4.3 2.5-1.1V20h9v-9.8l2.5 1.1L21 7l-5.5-3c-1 2.2-6 2.2-7 0Z',
    shirt: 'M8.5 3.5 4.5 6 3 18h3l1.5-6.5v9h9v-9L18 18h3L19.5 6l-4-2.5L12 7ZM12 7v13.5M8.5 3.5 8 8l4-1 4 1-.5-4.5M14 11.5h.1M14 14.5h.1M14 17.5h.1',
    mid: 'M9 4 4.5 6.5 3 18h3.2l1.3-6v8.5h9V12l1.3 6H21L19.5 6.5 15 4c-1 1.7-5 1.7-6 0ZM7.5 17.8h9M9.8 9.5 12 11.5l2.2-2M9.8 13 12 15l2.2-2',
    vest: 'M8.5 3 6 5c.6 3-.1 5-1.5 6.2V20.5h15v-9.3C18.1 10 17.4 8 18 5l-2.5-2L12 10.5ZM12 10.5v10M4.5 14.5H12M12 14.5h7.5M4.5 17.5h15',
    outer: 'M9 3.5 4.5 6 3 17.5h3.2l1.3-5V19h9v-6.5l1.3 5H21L19.5 6 15 3.5ZM9 3.5 8.5 9l3.5-2 3.5 2-.5-5.5M12 7v12M9 14.5h1.2M13.8 14.5H15',
    coat: 'M9 2.5 5 4.5l-1.5 10h2.7L7 10 5.5 21.5h13L17 10l.8 4.5h2.7L19 4.5l-4-2L12 10ZM12 10v11.5M8.3 15.5h1.5M14.2 15.5h1.5',
    scarf: 'M7 4.5c2.5-2 7.5-2 10 0 1 2.2 0 4.2-2.2 5-2.3.8-5.3.5-7.3-1C6.3 7.5 6 5.8 7 4.5ZM8.5 9.2 7 18.5h5l1-8.7M7 18.5V21M9.5 18.5V21M12 18.5V21M7.5 15.5h5',
    pants: 'M7 3h10l1.5 18H14l-2-11-2 11H5.5ZM6.8 6h10.4M12 6v4',
    shoe: 'M7 3h6.5v7.5c1 2 3 2.3 5.5 3 1.5.5 2 1.5 2 3H6c1-4 1.5-9 1-13.5ZM6 16.5h15V20h-8v-1.3h-2V20H6ZM10.5 6.5h3M10.5 9.5h3',
    bag: 'M4 10h16l1 10.5H3ZM8 12.5V7.5a4 4 0 0 1 8 0v5',
    glasses: 'M2.5 10.5h7.5v2.5a3.5 3.5 0 0 1-7.5 0ZM14 10.5h7.5v2.5a3.5 3.5 0 0 1-7.5 0ZM10 11.5c1.2-.9 2.8-.9 4 0M2.5 10.5 4 7M21.5 10.5 20 7',
    chain: 'M4 3.5c.5 8 4 12 8 12s7.5-4 8-12M12 15.5l2 2.5-2 3-2-3Z',
  };
  const STYLES: Record<PieceId, Record<string, string>> = {
    tee: { tee: 'T-shirt', tank: 'Tank top' }, shirt: { oxford: 'Button-down' }, mid: { cardigan: 'Cardigan', crewneck: 'Crew neck', fisherman: 'Fisherman', turtleneck: 'Turtleneck', hoodie: 'Hoodie' }, outer: { blazer: 'Blazer', trucker: 'Trucker', chore: 'Chore coat', barn: 'Barn coat', field: 'Field jacket', bomber: 'Bomber', leather: 'Leather jacket', shell: 'Shiny shell', fleece: 'Zip fleece', puffer: 'Puffer', rain: 'Rain shell' },
    bag: { crossbody: 'Crossbody', sling: 'Sling', messenger: 'Messenger', tote: 'Tote', backpack: 'Backpack', briefcase: 'Briefcase' }, glasses: { round: 'Round', shades: 'Wayfarer', club: 'Clubmaster', aviator: 'Aviator', wrap: 'Y2K wrap' }, chain: { links: 'Chain', pearls: 'Pearls' },
    hat: { beanie: 'Beanie', cap: 'Baseball cap', fedora: 'Fedora', cowboy: 'Cowboy hat' },
    vest: { quilted: 'Quilted vest', suit: 'Suit vest', fishing: 'Fishing vest' }, coat: { overcoat: 'Overcoat', duster: 'Draped long coat' }, scarf: { scarf: 'Scarf', tie: 'Necktie' },
    pants: Object.fromEntries(Object.entries(FABRICS).map(([k, f]) => [k, f.name])), belt: { strap: 'Leather', web: 'Canvas web' }, shoe: SHOES,
  };
  const wornIn = (tab: PieceId): string => tab === 'pants' ? S.fabric : S[tab];
  /** The piece a tab's options are about: what is worn, or what would go back on. */
  const isGym = () => S.fabric === 'gym', beltOn = () => S.belt !== 'none' && !isGym();
  /** What was done to the legs, kept when a different cut is chosen. */
  const legsOf = ({ cuffed, short, shorts, cinched }: Cut) => ({ cuffed, short, shorts, cinched });
  let longBefore = false; // whether he wore full-length pants before the gym shorts, to go back to
  const pieceIn = (tab: PieceId) => wornIn(tab) !== 'none' ? wornIn(tab) : S.last[tab] ?? Object.keys(STYLES[tab])[0];
  const ALWAYS_ON: TabId[] = ['pants', 'shoe'];
  const wearPiece = (tab: PieceId, on: boolean) => { if (on === (wornIn(tab) !== 'none')) return; if (!on) S.last = { ...S.last, [tab]: wornIn(tab) }; Object.assign(S, { [tab]: on ? pieceIn(tab) : 'none' }); };
  const block = (title: string, body: string) => `<h2>${title}</h2>${body}`;
  /** A row of buttons. Each says which setting it changes and to what. */
  const choices = (set: string, options: Record<string, string>) => `<div class="row">${Object.entries(options).map(([k, name]) => `<button id="${set}-${k}" data-set="${set}" data-to="${k}">${name}</button>`).join('')}</div>`;
  $('tabs').innerHTML = Object.entries(TABS).map(([k, name]) => `<div class="piece" role="presentation"><button role="tab" id="tab-${k}" data-tab="${k}" aria-controls="options"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SYMBOLS[k as TabId]}"/></svg>${name}</button>${ALWAYS_ON.includes(k as TabId) ? '' : `<button role="switch" class="switch" id="on-${k}" data-on="${k}" aria-label="Wear ${name.toLowerCase()}"></button>`}</div>`).join('');
  $('wear').innerHTML = `<label for="s-wear">New to worn in<output id="o-wear"></output><input id="s-wear" data-wear type="range" min="0" max="1" step="0.01"></label>`;
  $('bar').innerHTML = `<button data-view="0">Front</button><button data-view="1">Side</button><button data-view="2">Back</button>
    <button id="close" data-close>Close-up</button><button id="dark" data-dark>Silhouette</button><button id="live" data-live>Live wrinkles</button>
    <button data-idle="check">Check the fit</button>${Object.entries({ pockets: 'Hands in pockets', hips: 'Hands on hips', crossed: 'Arms crossed', cuff: 'Fix a cuff', lean: 'Lean on a wall' }).map(([k, name]) => `<button data-idle="${k}" aria-pressed="false">${name}</button>`).join('')}`;

  const colorRow = (set: 'color' | 'beltcolor' | 'sockcolor', item: Item) => `<div class="row colors">${item.colors.map((c, i) => `<button id="${set}-${i}" data-set="${set}" data-to="${c.color}"><span class="dot" style="background:${c.color}"></span>${c.name}</button>`).join('')}<label class="any" for="any-${set}"><input id="any-${set}" type="color">Any color</label></div>`;
  const tabBody = () => {
    const tab = S.tab, id = pieceIn(tab), item = ITEMS[id], out: string[] = [];
    if (wornIn(tab) === 'none') out.push('<p class="off">Switched off. Pick any option to put it on.</p>');
    if (tab === 'pants') out.push(block('Cut', `<div id="cuts">${Object.keys(PRESETS).map(n => `<button id="cut-${n}" data-cut="${n}">${cutIcon({ ...PRESETS[n], short: S.cut.short, shorts: S.cut.shorts })}${n}</button>`).join('')}</div>`));
    if (Object.keys(STYLES[tab]).length > 1) out.push(block(tab === 'glasses' ? 'Frame' : 'Style', choices(tab, STYLES[tab])));
    if (item) {
      if (item.fits) out.push(block('Fit', choices('fit', { slim: 'Slim', regular: 'Regular', boxy: 'Boxy' })));
      if (id === 'oxford') out.push(block('Collar', choices('collar', { down: 'Button-down', camp: 'Camp' })), block('Sleeves', choices('sleeves', { long: 'Long', cuffed: 'Cuffed', short: 'Short' })));
      if (id === 'tee') out.push(block('Sleeves', choices('sleeves', { short: 'Short', long: 'Long' })));
      if (id === 'oxford') out.push(block('Front', choices('front', { buttoned: 'Buttoned', one: '1 undone', two: '2 undone', ralph: 'Ralph tuck', open: 'Open' })));
      if (id in FASTENS) out.push(block('Front', choices('jacketfront', { open: 'Open', closed: FASTENS[id] })));
      if (tab === 'tee' || tab === 'shirt' || id === 'turtleneck') out.push(block('Length', choices('top', id === 'oxford' && S.front === 'open' ? { cropped: TOPS.cropped, regular: TOPS.regular, long: TOPS.long } : id === 'oxford' && S.front === 'ralph' ? { tucked: TOPS.tucked } : id === 'oxford' ? TOPS : { tucked: TOPS.tucked, cropped: TOPS.cropped, regular: TOPS.regular, long: TOPS.long })));
      if (id === 'tee') out.push(block('Print', choices('print', PRINTS)));
      if (item.materials) out.push(block(item.materialsTitle ?? 'Material', choices('material', item.materials)));
      out.push(block(tab === 'glasses' ? 'Frame color' : 'Color', colorRow('color', item)));
    }
    if (tab === 'pants') out.push(block('Length', (isGym() ? '' : choices('length', { full: 'Full length', shorts: 'Shorts' })) + (S.cut.short ? `<div class="wide"><label for="s-shorts">Shorts inseam<output id="o-shorts"></output><input id="s-shorts" data-shorts type="range" min="${SHORTS_MIN}" max="${SHORTS_MAX}" step="${SHORTS_STEP}"></label></div>` : '')));
    if (tab === 'shoe' && S.shoe !== 'snow') out.push(`<div class="titled"><h2>Socks</h2><button role="switch" class="switch" id="on-sock" data-sock aria-label="Wear socks"></button></div>${S.sockless ? '' : colorRow('sockcolor', ITEMS.sock)}`);
    if (tab === 'pants' && !isGym()) out.push(block('Hem', choices('hem', { plain: 'Plain', cuffed: 'Cuffed', ...(S.fabric === 'cargo' && !S.cut.short ? { cinched: 'Cinched' } : {}) })));
    if (tab === 'pants' && !isGym()) out.push(`<div class="titled"><h2>Belt</h2><button role="switch" class="switch" id="on-belt" data-on="belt" aria-label="Wear belt"></button></div>${S.belt === 'none' ? '' : choices('belt', STYLES.belt) + colorRow('beltcolor', ITEMS[S.belt])}`);
    if (tab === 'pants') out.push(block('Measurements', `<div id="sliders">${SLIDERS.filter(s => !S.cut.short || s.key === 'rise' || s.key === 'thigh').map(s => `<label for="s-${s.key}">${s.name}<output id="o-${s.key}"></output><input id="s-${s.key}" data-key="${s.key}" type="range" min="${s.min}" max="${s.max}" step="${SLIDER_STEP}"></label>`).join('')}</div><div class="row"><button id="pin" data-pin>Pin to compare</button></div>`));
    return out.join('');
  };

  // ---------- Ready-made outfits, and a randomizer ----------
  interface Outfit extends Partial<Omit<State, 'cut' | 'looks'>> { cut: string; cuffed?: boolean; short?: boolean; shorts?: number; cinched?: boolean; looks: Record<string, Look> }
  /** One of a piece's own colors, by name. */
  const tone = (id: string, name: string) => ITEMS[id].colors.find(c => c.name === name)!.color;
  const look = (id: string, name: string, more: Look = {}): Record<string, Look> => ({ [id]: { ...more, color: tone(id, name) } });
  const OUTFITS: Record<string, Outfit> = {
    Heritage: { cut: 'Straight', cuffed: true, fabric: 'raw', shoe: 'boot', belt: 'strap', shirt: 'oxford', outer: 'chore', hat: 'beanie', wear: 0.75,
      looks: { ...look('raw', 'Indigo'), ...look('boot', 'Brown'), ...look('strap', 'Brown'), ...look('oxford', 'White', { material: 'chambray' }), ...look('chore', 'Tan'), ...look('beanie', 'Rust') } },
    Streetwear: { cut: 'Baggy', fabric: 'washed', shoe: 'runner', tee: 'tee', outer: 'puffer', hat: 'cap', chain: 'links', wear: 0.4,
      looks: { ...look('washed', 'Grey'), ...look('runner', 'White'), ...look('tee', 'White', { fit: 'boxy', top: 'regular', print: 'daisy' }), ...look('puffer', 'Black', { fit: 'boxy' }), ...look('cap', 'Green'), ...look('links', 'Silver') } },
    Gorpcore: { cut: 'Tapered', fabric: 'cargo', shoe: 'runner', belt: 'web', tee: 'tee', vest: 'quilted', outer: 'rain', hat: 'beanie', bag: 'backpack', glasses: 'wrap', wear: 0.35,
      looks: { ...look('cargo', 'Khaki', { material: 'nylon' }), ...look('runner', 'Grey'), ...look('web', 'Olive'), ...look('tee', 'Cream', { top: 'tucked' }), ...look('quilted', 'Olive'), ...look('rain', 'Orange'), ...look('beanie', 'Mustard'), ...look('backpack', 'Olive'), ...look('wrap', 'Silver') } },
    Techwear: { cut: 'Tapered', cinched: true, fabric: 'cargo', shoe: 'runner', mid: 'turtleneck', outer: 'rain', jacketShut: true, bag: 'crossbody', glasses: 'wrap', wear: 0.05,
      looks: { ...look('cargo', 'Black', { material: 'nylon' }), ...look('runner', 'Black'), ...look('turtleneck', 'Black'), ...look('rain', 'Black'), ...look('crossbody', 'Black'), ...look('wrap', 'Black', { material: 'dark' }) } },
    Cityboy: { cut: 'Wide', fabric: 'chino', shoe: 'loafer', shirt: 'oxford', mid: 'cardigan', hat: 'cap', bag: 'tote', glasses: 'round', wear: 0.3,
      looks: { ...look('chino', 'Khaki'), ...look('loafer', 'Black'), ...look('oxford', 'Blue', { fit: 'boxy', top: 'long' }), ...look('cardigan', 'Navy', { fit: 'boxy' }), ...look('cap', 'Cream'), ...look('tote', 'Natural'), ...look('round', 'Gold') } },
  };
  const BARE: Partial<State> = { belt: 'none', tee: 'none', shirt: 'none', front: 'buttoned', jacketShut: false, vestShut: false, knitOpen: false, mid: 'none', vest: 'none', outer: 'none', coat: 'none', scarf: 'none', hat: 'none', bag: 'none', glasses: 'none', chain: 'none', pinned: null, outfit: '', scheme: '' };
  const KEEP_OUTFITS = 30, earlier: Partial<State>[] = []; // what he wore before, so a good one is never lost to one press too many
  const putOn = ({ cut, cuffed, short, shorts, cinched, looks, ...rest }: Outfit) => {
    const { tab: _tab, close: _close, dark: _dark, live: _live, ...before } = S; earlier.push(structuredClone(before)); if (earlier.length > KEEP_OUTFITS) earlier.shift();
    longBefore = false; Object.assign(S, BARE, { sockless: rest.shoe === 'loafer' }, rest, { cut: { ...PRESETS[cut], cuffed, short, shorts, cinched }, preset: cut, looks: { ...S.looks, ...looks }, close: false });
  };

  const pick = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)];
  const chance = (odds: number) => Math.random() < odds;
  /** Hue in degrees, plus strength and lightness from 0 to 1. */
  const hueOf = (hex: string) => {
    const [red, green, blue] = rgb(hex).map(v => v / 255), high = Math.max(red, green, blue), strong = high - Math.min(red, green, blue);
    const hue = !strong ? 0 : high === red ? ((green - blue) / strong + 6) % 6 : high === green ? (blue - red) / strong + 2 : (red - green) / strong + 4;
    return { hue: hue * 60, strong, light: 0.3 * red + 0.59 * green + 0.11 * blue };
  };
  const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  /** Colors that go with anything: greys, near-blacks, and the quiet browns, tans, olives and navies most wardrobes are built on. */
  const isNeutral = (hex: string) => {
    const { hue, strong, light } = hueOf(hex);
    if (hue > 80 && hue < 200 && strong > 0.07 && light > 0.13) return false; // even a dull green reads as green
    return strong < 0.14 || light < 0.17 || (hue > 18 && hue < 75 && strong < 0.34 && light < 0.85) || (hue > 205 && hue < 240 && strong < 0.24);
  };
  type Mood = 'warm' | 'cool';
  /** Patterns loud enough to fight with each other, by piece. For a T-shirt these are its prints. Fine ones, like a thin stripe or a dotted tie, go with anything. */
  const BOLD: Record<string, string[]> = { tee: ['stripe', 'sun', 'words', 'daisy', 'varsity', 'mushroom', 'wave'], oxford: ['flannel', 'wide', 'paisley', 'hawaiian'], tie: ['paisley'], scarf: ['check', 'paisley'], fleece: ['mountains', 'zigzag', 'nineties'] };
  /** What a piece wears instead when something else has the bold pattern. */
  const CALM: Record<string, Look> = { tee: { print: 'none' }, oxford: { material: 'oxford' }, tie: { material: 'silk' }, scarf: { material: 'lambswool' }, fleece: { material: 'plain' } };
  /** Invents an outfit: picks pieces that make sense together for the weather, then colors them to a simple rule. */
  const invent = (): Outfit => {
    const cold = chance(0.6), wild = chance(0.35); // wild outfits mix more, and wear bigger shapes
    const short = !cold && chance(0.4), fabric = pick<FabricId>(['raw', 'washed', 'chino', 'cargo', ...(short ? ['gym' as const, 'gym' as const] : ['wool' as const])]);
    const cut = short ? pick(['Straight', 'Wide', 'Baggy']) : pick(fabric === 'cargo' ? ['Straight', 'Tapered', 'Wide', 'Baggy'] : fabric === 'wool' ? ['Straight', 'Tapered', 'Wide', 'Barrel'] : Object.keys(PRESETS)), roomy = PRESETS[cut].thigh > ROOMY_THIGH - 0.1;
    const o: Outfit = { cut, short, shorts: short ? pick(fabric === 'gym' ? [5, 7, 9] : [5.5, 7, 8.5, 10]) : undefined, fabric, shoe: 'sneaker', looks: {}, wear: 0.1 + Math.random() * 0.75 };
    const set = (id: string, change: Look) => { o.looks[id] = { ...o.looks[id], ...change }; };
    // Closest to the body first
    const base = pick(cold ? ['tee', 'shirt', 'shirt', 'turtleneck'] : ['tee', 'tee', 'shirt', 'open']);
    if (base === 'tee' || base === 'open') { o.tee = 'tee'; set('tee', { print: chance(wild ? 0.6 : 0.2) ? pick(['stripe', 'ringer', 'pocket', 'sun', 'words', 'daisy', 'varsity', 'mushroom', 'wave'] as const) : chance(0.3) ? pick(['stripe', 'pocket'] as const) : 'none', sleeves: chance(cold ? 0.4 : 0.12) ? 'long' : 'short' }); if (!cold && chance(0.25)) o.tee = 'tank'; }
    if (base === 'shirt' || base === 'open') { o.shirt = 'oxford'; o.front = base === 'open' ? 'open' : 'buttoned'; set('oxford', { material: pick(cold ? ['oxford', 'flannel', 'flannel', 'chambray', 'stripe', 'wide', 'paisley'] : ['oxford', 'linen', 'chambray', 'stripe', 'wide', 'paisley', 'hawaiian', 'hawaiian']) }); if (o.looks.oxford.material !== 'hawaiian') set('oxford', pick<Look>(cold ? [{}, {}, {}, { sleeves: 'cuffed' }] : [{}, { sleeves: 'cuffed' }, { sleeves: 'cuffed' }, { sleeves: 'short' }, { sleeves: 'short', collar: 'camp' }])); }
    if (base === 'turtleneck') { o.mid = 'turtleneck'; set('turtleneck', { material: pick(['merino', 'cashmere']) }); }
    else if (base !== 'open' && chance(cold ? 0.6 : 0.15)) o.mid = pick(base === 'tee' ? ['hoodie', 'hoodie', 'cardigan', 'crewneck', 'fisherman'] as const : ['cardigan', 'crewneck', 'fisherman', 'hoodie'] as const);
    if (chance(cold ? 0.85 : 0.2)) {
      const layer = pick(cold ? ['jacket', 'jacket', 'jacket', 'coat', 'both', 'vest'] : ['jacket', 'vest']);
      const tailored = fabric !== 'cargo' && fabric !== 'gym' ? ['blazer', 'blazer'] as const : [];
      if (layer === 'jacket') o.outer = pick([...tailored, ...(cold ? ['trucker', 'chore', 'barn', 'field', 'bomber', 'leather', 'shell', 'fleece', 'fleece', 'puffer', 'rain'] as const : ['trucker', 'chore', 'bomber', 'shell', 'rain'] as const)]);
      if (layer === 'both') o.outer = pick([...tailored, 'trucker', 'bomber', 'leather'] as const);
      if (o.outer === 'trucker' && chance(0.35)) set('trucker', { material: 'suede', color: tone('trucker', pick(['Tan', 'Chocolate'])) });
      if (o.outer === 'fleece') set('fleece', { material: pick(['mountains', 'zigzag', 'nineties']) });
      if (o.outer === 'blazer') set('blazer', { material: pick(['wool', 'wool', 'tweed', 'corduroy']) });
      if (layer === 'coat' || layer === 'both') { o.coat = pick(['overcoat', 'duster'] as const); set('overcoat', { material: pick(['melton', 'melton', 'herringbone']) }); }
      if (layer === 'vest') { o.vest = pick(['quilted', 'fishing', ...(tooChunky(o.mid) ? [] : tailored.slice(1).map(() => 'suit' as const))] as const); o.vestShut = o.vest === 'suit' || chance(0.4); }
      if (layer === 'jacket' && o.outer === 'blazer' && base === 'shirt' && !o.mid && chance(0.4)) { // a three-piece: the vest matches the blazer
        const cloth = { material: o.looks.blazer!.material, color: tone('blazer', pick(['Navy', 'Charcoal', 'Grey', 'Brown'])) }; o.vest = 'suit'; o.vestShut = true; set('suit', cloth); set('blazer', cloth);
      }
      o.jacketShut = layer === 'jacket' && chance(0.25);
    }
    // Shape: one roomy half is easy, two is a choice. Nothing goes baggy underneath something slim.
    const topFit: FitId = wild || (!roomy && chance(0.35)) ? 'boxy' : !roomy && chance(0.2) ? 'slim' : 'regular';
    for (const id of [o.tee, o.shirt, o.mid]) if (id && id !== 'none' && ITEMS[id].fits) set(id, { fit: topFit });
    for (const id of [o.vest, o.outer, o.coat]) if (id && id !== 'none') set(id, { fit: topFit === 'boxy' && chance(0.6) ? 'boxy' : 'regular' });
    const length: TopId = fabric === 'cargo' || fabric === 'gym' || !roomy && chance(0.5) ? 'regular' : topFit === 'boxy' && chance(0.4) ? 'cropped' : 'tucked';
    for (const id of ['tee', 'tank', 'oxford', 'turtleneck']) set(id, { top: id === 'oxford' && o.front === 'open' ? pick(['regular', 'long'] as const) : length });
    if (length === 'tucked') o.belt = fabric === 'cargo' ? 'web' : chance(0.75) ? 'strap' : 'none';
    // Shoes to suit the legs
    const rough = o.outer === 'rain' || o.outer === 'puffer' || o.outer === 'barn';
    o.shoe = fabric === 'gym' ? pick(['runner', 'runner', 'sneaker'] as const) : short ? pick(['sneaker', 'runner', 'loafer'] as const) : fabric === 'cargo' ? pick(['runner', 'runner', 'sneaker', 'boot'] as const) : fabric === 'wool' ? pick(['loafer', 'chelsea', 'sneaker', 'runner'] as const)
      : cut === 'Skinny' || cut === 'Flare' ? pick(['chelsea', 'chelsea', 'boot'] as const) : cold && rough && chance(0.3) ? 'snow' : pick(['sneaker', 'runner', 'loafer', 'boot', 'boot', 'chelsea'] as const);
    if (o.shoe !== 'runner' && o.shoe !== 'sneaker') set(o.shoe, { material: pick(['leather', 'leather', 'suede']) });
    o.cinched = fabric === 'cargo' && !short && o.shoe === 'runner' && chance(0.4);
    o.cuffed = !o.cinched && fabric !== 'wool' && fabric !== 'cargo' && fabric !== 'gym' && cut !== 'Flare' && chance(o.shoe === 'boot' || o.shoe === 'loafer' ? 0.5 : 0.2);
    if (fabric === 'cargo') set('cargo', { material: pick(['cotton', 'nylon']) });
    // Finishing touches: a couple, not all of them
    const western = o.shoe === 'boot' && (o.outer === 'trucker' || o.outer === 'leather' || o.looks.oxford?.material === 'flannel'), dressy = o.coat === 'overcoat' || o.outer === 'blazer' || fabric === 'wool';
    if (base === 'shirt' && dressy && o.mid !== 'hoodie' && chance(0.5)) { o.scarf = 'tie'; set('tie', { material: pick(['silk', 'stripe', 'dot', 'paisley', 'knit']) }); set('oxford', { top: 'tucked', material: pick(['oxford', 'oxford', 'chambray', 'stripe']), sleeves: 'long' }); }
    if (base === 'shirt' && o.scarf !== 'tie' && (o.front ?? 'buttoned') === 'buttoned') { if (chance(0.4)) o.front = pick(['one', 'one', 'two'] as const); }
    if (o.front === 'open' && !o.mid && length === 'tucked' && chance(0.4)) o.front = 'ralph';
    const extras: (() => void)[] = [
      () => { o.hat = western && chance(0.6) ? 'cowboy' : dressy && chance(0.5) ? 'fedora' : cold ? pick(['beanie', 'beanie', 'cap'] as const) : 'cap'; },
      () => { o.bag = pick(rough || fabric === 'cargo' ? ['backpack', 'crossbody', 'sling', 'messenger'] as const : dressy ? ['briefcase', 'messenger', 'tote'] as const : ['tote', 'crossbody', 'backpack', 'messenger', 'sling'] as const); },
      () => { o.glasses = fabric === 'cargo' || o.outer === 'shell' ? pick(['wrap', 'wrap', 'shades'] as const) : pick(['round', 'shades', 'club', 'aviator'] as const); const lens: LensId[] = { round: ['clear', 'clear', 'yellow', 'rose', 'blue', 'dark'], shades: ['dark', 'dark', 'green', 'brown'], club: ['green', 'dark', 'brown', 'clear'], aviator: ['green', 'brown', 'yellow', 'rose', 'mirror'], wrap: ['mirror', 'fire', 'dark', 'blue'] }[o.glasses] as LensId[]; set(o.glasses, { material: pick(lens) }); },
      () => { if (cold && o.scarf !== 'tie' && o.mid !== 'hoodie' && o.outer !== 'rain' && o.outer !== 'puffer') { o.scarf = 'scarf'; set('scarf', { material: pick(['lambswool', 'check', 'paisley', 'rib']) }); } else if (o.tee && !o.jacketShut) o.chain = pick(['links', 'pearls'] as const); },
    ];
    for (let left = wild ? 3 : pick([1, 2, 2]); left > 0; left--) extras.splice(Math.floor(Math.random() * extras.length), 1)[0]();

    // One bold pattern is plenty. A patterned fleece always keeps its own, and once in a while he gets away with two
    const MIX_ANYWAY = 0.07, teeHidden = o.mid === 'turtleneck' || tooChunky(o.mid), bold = [o.tee, o.shirt, o.scarf, o.outer].filter((id): id is NonNullable<typeof id> => !!id && id in BOLD && !(id === 'tee' && teeHidden) && BOLD[id].includes((id === 'tee' ? o.looks[id].print : o.looks[id].material) ?? ''));
    if (bold.length > 1 && !chance(MIX_ANYWAY)) { const star = bold.find(id => id === 'fleece') ?? pick(bold); for (const id of bold) if (id !== star) set(id, CALM[id]); }
    // Stripes on stripes always fight, even when the shirt's are thin
    if (o.tee && o.shirt && o.looks[o.tee].print === 'stripe' && ['stripe', 'wide'].includes(o.looks[o.shirt].material ?? '')) set(o.tee, CALM.tee);

    // Colors. Everything starts neutral; the rule decides how many pieces may be something else, and which hues.
    const { mood, rule } = { mood: pick<Mood>(['warm', 'cool']), rule: pick(['quiet', 'quiet', 'pop', 'pop', 'pop', 'near', 'opposite']) };
    const worn = [o.tee, o.shirt, o.mid, o.vest, o.outer, o.coat, o.scarf, o.fabric, o.shoe, o.hat, o.bag].filter((id): id is NonNullable<typeof id> => !!id && id !== 'none') as string[];
    const DENIM = ['raw', 'washed', 'trucker'], CLASSICS = ['Brown', 'Tan', 'Camel'], SMALL = ['tee', 'scarf', 'tie', 'beanie', 'cap', 'crossbody', 'sling', 'tote', 'backpack', 'sneaker', 'runner', 'cardigan', 'crewneck', 'hoodie'];
    const brights = (id: string) => DENIM.includes(id) ? [] : ITEMS[id].colors.filter(c => !isNeutral(c.color) && !CLASSICS.includes(c.name));
    const accents: { id: string; option: Option }[] = [];
    if (rule !== 'quiet') {
      const lead = pick(worn.filter(id => brights(id).length && !o.looks[id]?.color));
      if (lead) {
        const option = pick(brights(lead)), { hue } = hueOf(option.color); accents.push({ id: lead, option });
        const [low, high] = { pop: [0, 0], near: [12, 50], opposite: [145, 180] }[rule] ?? [0, 0];
        const partners = high ? worn.filter(id => id !== lead && SMALL.includes(id)).flatMap(id => brights(id).filter(c => { const gap = hueGap(hue, hueOf(c.color).hue); return gap >= low && gap <= high; }).map(c => ({ id, option: c }))) : [];
        if (partners.length) accents.push(pick(partners));
      }
    }
    for (const { id, option } of accents) set(id, { color: option.color });
    /** How well a neutral sits against the pieces it touches: clearly lighter or darker is good, nearly matching is not. */
    const suits = (color: string, beside: string[]) => {
      const { hue, strong, light } = hueOf(color), brown = strong > 0.12 && hue > 10 && hue < 60, black = light < 0.17 && strong < 0.08;
      let score = Math.random() * 0.5 + (mood === 'warm' ? (brown ? 0.25 : black ? -0.2 : 0) : brown ? -0.25 : 0.1);
      for (const other of beside) { const gap = Math.abs(light - hueOf(other).light); score += gap < 0.06 ? (color === other ? 0 : -0.5) : gap < 0.12 ? -0.1 : Math.min(gap, 0.4) * 0.8; }
      return score;
    };
    const layered = worn.filter(id => id !== o.shoe && id !== o.hat && id !== o.bag);
    for (const id of worn) if (!o.looks[id]?.color) {
      const at = layered.indexOf(id), beside = (at < 0 ? [o.fabric!] : [layered[at - 1], layered[at + 1]]).map(k => k && o.looks[k]?.color).filter((c): c is string => !!c);
      const quiet = DENIM.includes(id) ? ITEMS[id].colors.filter(c => c.name !== 'Tan' && c.name !== 'Chocolate') : ITEMS[id].colors.filter(c => isNeutral(c.color) || CLASSICS.includes(c.name)), from = quiet.length ? quiet : [...ITEMS[id].colors].sort((a, b) => hueOf(a.color).strong - hueOf(b.color).strong).slice(0, 1);
      set(id, { color: from.map(c => ({ c, score: suits(c.color, beside) })).sort((a, b) => b.score - a.score)[0].c.color });
    }
    // Socks stay quiet, or now and then pick up the accent
    if (o.shoe === 'loafer') o.sockless = short || chance(0.5);
    const echo = accents.length && chance(0.3) ? ITEMS.sock.colors.filter(c => !isNeutral(c.color) && hueGap(hueOf(c.color).hue, hueOf(accents[0].option.color).hue) < 25)[0] : undefined;
    set('sock', { color: (echo ?? pick(ITEMS.sock.colors.filter(c => isNeutral(c.color)))).color });
    // Leather matches leather, and metal matches metal
    const brownShoe = o.shoe !== 'sneaker' && o.shoe !== 'runner' && hueOf(o.looks[o.shoe!].color!).light > 0.16;
    set('strap', { color: tone('strap', brownShoe ? 'Brown' : 'Black') }); set('web', { color: tone('web', mood === 'warm' ? 'Olive' : 'Black') });
    const metal = mood === 'warm' ? 'Gold' : 'Silver'; for (const id of ['round', 'aviator']) set(id, { color: tone(id, metal) }); set('links', { color: tone('links', metal) }); set('pearls', { color: tone('pearls', 'Pearl') });
    for (const id of ['shades', 'club']) set(id, { color: tone(id, mood === 'warm' ? 'Tortoise' : 'Black') }); set('wrap', { color: tone('wrap', mood === 'warm' ? 'Black' : 'Silver') });
    const named = accents.map(({ id, option }) => { const tab = (Object.keys(STYLES) as PieceId[]).find(t => id in STYLES[t])!, what = STYLES[tab][id].toLowerCase(); return `${option.name.toLowerCase()} ${tab !== 'pants' ? what : short ? what.replace(' shorts', '') + ' shorts' : what + ' pants'}`; });
    o.scheme = !named.length ? (mood === 'warm' ? 'All neutrals, on the warm side' : 'All neutrals, on the cool side') : named.length === 1 ? `Neutrals and one pop: ${named[0]}` : `Neutrals, with ${named.join(' and ')}: ${rule === 'near' ? 'neighbors' : 'opposites'} on the color wheel`;
    return o;
  };

  $('outfits').innerHTML = `${Object.keys(OUTFITS).map(n => `<button id="outfit-${n}" data-outfit="${n}">${n} guy</button>`).join('')}<button id="surprise" data-surprise>Surprise me</button><button id="undo" data-undo>Go back</button>`;

  const breakName = (excess: number, hemY: number, hem: number) =>
    hemY > 5.5 ? 'Cropped, ankle shows' : excess <= 0.1 ? 'No break, sits clean' : excess < 1.6 ? 'Slight break' : excess < 3 ? 'Full break' : hem > 9 ? 'Puddles on the shoe' : 'Stacks at the ankle';

  const wearName = (w: number) => w < 0.06 ? 'New' : w < 0.35 ? 'Broken in' : w < 0.72 ? 'Nicely faded' : 'Beat up';

  const press = (sel: string, on: (d: DOMStringMap) => boolean) => document.querySelectorAll<HTMLElement>(sel).forEach(b => b.setAttribute('aria-pressed', String(on(b.dataset))));
  let shownBody = '';
  const paint = () => {
    press('[data-outfit]', d => d.outfit === S.outfit); $<HTMLButtonElement>('undo').disabled = !earlier.length;
    const id = pieceIn(S.tab), off = wornIn(S.tab) === 'none', bodyKey = S.tab + id + S.front + off + S.belt + !!S.cut.short + S.sockless;
    if (bodyKey !== shownBody) {
      // The options only change shape with the tab or style. Put keyboard focus back on the button that was just pressed.
      const focused = document.activeElement?.id; shownBody = bodyKey;
      $('options').innerHTML = tabBody(); $('options').setAttribute('aria-labelledby', 'tab-' + S.tab);
      if (focused) document.getElementById(focused)?.focus();
    }
    document.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => {
      const tab = b.dataset.tab as TabId, on = tab === S.tab, worn = wornIn(tab);
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      const flip = document.getElementById('on-' + tab); if (flip) flip.setAttribute('aria-checked', String(worn !== 'none'));
      b.classList.toggle('unworn', worn === 'none');
    });
    document.getElementById('on-belt')?.setAttribute('aria-checked', String(S.belt !== 'none'));
    document.getElementById('on-sock')?.setAttribute('aria-checked', String(!S.sockless));
    if (document.getElementById('s-shorts')) { const long = S.cut.shorts ?? SHORTS_INSEAM; $<HTMLInputElement>('s-shorts').value = String(long); $('o-shorts').textContent = long.toFixed(1) + ' in'; }
    if (S.tab === 'pants') for (const s of SLIDERS) if (document.getElementById('s-' + s.key)) {
      $<HTMLInputElement>('s-' + s.key).value = String(S.cut[s.key]);
      $('o-' + s.key).textContent = S.cut[s.key].toFixed(1) + ' in';
    }
    // Nothing is marked as chosen while the piece is off
    const now: Record<string, string> = off ? {} : { ...S.tab === 'pants' ? { pants: S.fabric, hem: S.cut.cinched ? 'cinched' : S.cut.cuffed ? 'cuffed' : 'plain', length: S.cut.short ? 'shorts' : 'full', belt: S.belt, beltcolor: colorOf(pieceIn('belt')) } : { [S.tab]: id }, sockcolor: colorOf('sock'), front: S.front, jacketfront: isShut(id) ? 'closed' : 'open', top: topOf(id), print: printOf(id), color: colorOf(id), fit: fitOf(id), material: materialOf(id), collar: collarOf(), sleeves: sleevesOf(id) };
    $<HTMLInputElement>('any-color').value = colorOf(id); const anyBelt = document.getElementById('any-beltcolor') as HTMLInputElement | null; if (anyBelt) anyBelt.value = colorOf(S.belt); const anySock = document.getElementById('any-sockcolor') as HTMLInputElement | null; if (anySock) anySock.value = colorOf('sock');
    $<HTMLInputElement>('s-wear').value = String(S.wear); $('o-wear').textContent = wearName(S.wear);
    press('[data-cut]', d => d.cut === S.preset); press('[data-set]', d => now[d.set!] === d.to);
    press('#dark', () => S.dark); press('#live', () => S.live); press('#close', () => S.close); press('#pin', () => !!S.pinned);
    const pin = document.getElementById('pin'); if (pin) pin.textContent = S.pinned ? 'Unpin' : 'Pin to compare';
    const f = fit(S.cut, S.shoe);
    const vestClosed = isShut(S.vest);
    const JACKET_ENDS: Record<string, number> = { trucker: TRUCKER_HEM_Y, bomber: BOMBER_HEM_Y, leather: BOMBER_HEM_Y, shell: BOMBER_HEM_Y, fleece: BOMBER_HEM_Y, puffer: BOMBER_HEM_Y, rain: RAIN_HEM_Y }, jacketEnd = isShut(S.outer) ? JACKET_ENDS[S.outer] ?? CHORE_HEM_Y : f.waistY;
    // Anything closed at the front covers the waist. An open jacket or coat still shows it between the edges.
    const seen = shirtsSeen(), endOf = (id: string) => ({ tucked: f.waistY, cropped: CROP_HEM_Y, regular: REGULAR_HEM_Y, long: LONG_HEM_Y })[topOf(id)];
    const shirtEnd = Math.min(seen.oxford && !seen.open ? endOf('oxford') : f.waistY, seen.tee ? endOf(S.tee) : f.waistY);
    const knitEnd = S.mid === 'cardigan' ? S.knitOpen ? f.waistY : CARDIGAN_HEM_Y : inPullover() ? FISHERMAN_HEM_Y : seen.turtle ? turtleneckEnd(endOf('turtleneck')) : f.waistY;
    const legTop = Math.min(f.waistY, shirtEnd, knitEnd, vestClosed ? { quilted: VEST_HEM_Y, suit: SUIT_VEST_HEM_Y, fishing: FISHING_HEM_Y, none: f.waistY }[S.vest] : f.waistY, jacketEnd);
    const room = (S.cut.thigh - BODY_THIGH_FLAT) * 2; // flat width counts once for the front and once for the back
    const rows = [['Legs look like', `${Math.round((legTop / HEIGHT) * 100)}% of total height`]];
    if (S.tab === 'pants') rows.push(['Room at thigh', room < 0.3 ? 'None, skin tight' : `${room.toFixed(1)} in around the leg`]);
    if (S.tab === 'pants' || S.tab === 'shoe') rows.push([S.cut.short ? 'Shorts end' : 'At the shoe', S.cut.short ? shortsName(f.hemY - KNEE_Y) : f.tucked ? 'Tucked into the cuff' : f.cinched ? 'Cinched at the ankle' : breakName(f.excess, f.hemY, S.cut.hem)]);
    if (beltOn() && legTop < f.waistY) rows.push(['Belt', shirtEnd < f.waistY ? 'Hidden under the shirt' : knitEnd < f.waistY ? `Hidden under the ${S.mid === 'fisherman' || S.mid === 'crewneck' ? 'sweater' : S.mid}` : `Hidden under the ${vestClosed ? 'vest' : 'jacket'}`]);
    if (S.shirt !== 'none' && seen.turtle) rows.push(['Button-down', 'Hidden under the turtleneck']);
    if (S.scarf === 'tie' && seen.turtle) rows.push(['Necktie', 'Hidden under the turtleneck']);
    if (S.tee !== 'none' && !seen.tee) rows.push([STYLES.tee[S.tee], `Hidden under the ${seen.turtle ? 'turtleneck' : 'button-down'}`]);
    const overChain = S.mid === 'hoodie' ? 'hoodie' : seen.oxford && !seen.open && !seen.undone && S.scarf === 'tie' ? 'button-down' : '';
    if (S.chain !== 'none' && overChain) rows.push(['Chain', `Hidden under the ${overChain}`]);
    if (S.scheme) rows.unshift(['Colors', S.scheme]);
    $('read').innerHTML = rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  };

  const setLook = (change: Look, piece: PieceId = S.tab) => { const id = pieceIn(piece); S.looks = { ...S.looks, [id]: { ...S.looks[id], ...change } }; };
  const dyeSocks = (color: string) => { S.looks = { ...S.looks, sock: { color } }; };
  $('panel').addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (el.type === 'color') return; // handled once a color is settled on, below
    if ('wear' in el.dataset) { S.wear = Number(el.value); paint(); onAge(); return; }
    if ('shorts' in el.dataset) { S.cut = { ...S.cut, shorts: Number(el.value) }; S.outfit = S.scheme = ''; paint(); onWear(); return; }
    S.cut = { ...S.cut, [el.dataset.key as Measure]: Number(el.value) };
    S.preset = S.outfit = S.scheme = '';
    paint(); onWear();
  });
  $('panel').addEventListener('change', e => { const el = e.target as HTMLInputElement; if (el.type === 'color') { S.outfit = S.scheme = ''; if (el.id === 'any-sockcolor') dyeSocks(el.value); else setLook({ color: el.value }, el.id === 'any-beltcolor' ? 'belt' : S.tab); wearPiece(S.tab, true); paint(); onWear(); } });
  const openTab = (tab: TabId) => { S.tab = tab; paint(); onLook(); };
  $('tabs').addEventListener('keydown', e => {
    const all = Object.keys(TABS) as TabId[], step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!step) return;
    openTab(all[(all.indexOf(S.tab) + step + all.length) % all.length]); $('tab-' + S.tab).focus(); e.preventDefault();
  });
  $('panel').addEventListener('click', e => {
    const d = (e.target as Element).closest('button')?.dataset;
    if (!d) return;
    if (d.tab) { openTab(d.tab as TabId); return; }
    if (d.outfit || 'surprise' in d || 'undo' in d) {
      if (d.outfit) { putOn(OUTFITS[d.outfit]); S.outfit = d.outfit; } else if ('surprise' in d) putOn(invent()); else Object.assign(S, earlier.pop(), { close: false });
      paint(); onWear(); onLook(); return;
    }
    S.outfit = S.scheme = ''; const hadTie = S.scarf === 'tie', hadSuitVest = S.vest === 'suit'; // changed by hand from here on
    if ('pin' in d) S.pinned = S.pinned ? null : { ...S.cut };
    if (d.cut) { S.cut = { ...PRESETS[d.cut], ...legsOf(S.cut) }; S.preset = d.cut; }
    if ('sock' in d) S.sockless = !S.sockless;
    if (d.on) { wearPiece(d.on as PieceId, wornIn(d.on as PieceId) === 'none'); }
    if (d.set) {
      const to = d.to!;
      if (d.set === 'color' || d.set === 'fit' || d.set === 'material' || d.set === 'top' || d.set === 'print' || d.set === 'collar' || d.set === 'sleeves') { if (d.set === 'material' && pieceIn(S.tab) === 'trucker' && to !== materialOf('trucker')) setLook({ color: tone('trucker', to === 'suede' ? 'Tan' : 'Indigo') }); setLook({ [d.set]: to }); } // suede starts out tan, and denim blue
      else if (d.set === 'jacketfront') { if (S.tab === 'mid') S.knitOpen = to === 'open'; else if (S.tab === 'vest') S.vestShut = to === 'closed'; else S.jacketShut = to === 'closed'; }
      else if (d.set === 'vest') { if (to === 'suit' && S.vest !== 'suit') S.vestShut = true; S.vest = to as VestId; } // a suit vest is nearly always worn buttoned
      else if (d.set === 'sockcolor') dyeSocks(to);
      else if (d.set === 'shoe') { if (to !== S.shoe) S.sockless = to === 'loafer'; S.shoe = to as ShoeId; }
      else if (d.set === 'beltcolor') setLook({ color: to }, 'belt');
      else if (d.set === 'hem') S.cut = { ...S.cut, cuffed: to === 'cuffed', cinched: to === 'cinched' };
      else if (d.set === 'length') S.cut = { ...S.cut, short: to === 'shorts' };
      else if (d.set === 'pants') {
        const was = isGym(); S.fabric = to as FabricId; if (to !== 'cargo') S.cut = { ...S.cut, cinched: false };
        if (isGym() && !was) { longBefore = !S.cut.short; S.cut = { ...S.cut, short: true, cuffed: false }; } else if (was && !isGym() && longBefore) S.cut = { ...S.cut, short: false };
      }
      else Object.assign(S, { [d.set]: to });
      wearPiece(S.tab, true);
      if (((d.set === 'front' && to !== 'buttoned') || (d.set === 'collar' && to === 'camp')) && S.scarf === 'tie') S.scarf = 'none'; // nobody undoes a button under a tie
      if (d.set === 'front' && (to === 'open' || to === 'ralph')) wearPiece('tee', true); // something to show underneath
    }
    if (S.vest === 'suit' && tooChunky(S.mid)) wearPiece(hadSuitVest ? 'vest' : 'mid', false); // the one just picked stays on
    if (S.scarf === 'tie' && !hadTie) { wearPiece('shirt', true); S.front = 'buttoned'; } // a tie needs a collar
    paint(); onWear();
  });

  // ---------- Live wrinkle solver ----------
  // Each garment is a grid of points that follows the skeleton as a smooth guide. On top of that, every point tries to
  // keep its original distance to its neighbours, so when a bent elbow or hip squeezes the guide, the cloth has to
  // buckle into folds. (Known as "wrinkle meshes": Mueller and Chentanez, 2010.)
  /** Small rigid pieces, such as buttons, that ride on the cloth. */
  interface Trim { corner: Uint32Array; within: Float32Array; local: Float32Array; facing: Float32Array }
  interface ClothJob {
    rows: number; cols: number; closed: boolean; tris: Uint32Array;
    guide: Float32Array; guideN: Float32Array; memory: Float32Array; boneOf: Uint8Array; weightOf: Float32Array;
    /** How far each point may leave the guide: at all, towards the body, and away from it. */
    reach: Float32Array; inward: Float32Array; outward: Float32Array;
    fold: number; recall: number; shade: number; trim: Trim | null;
    /** The shoe this garment has to stay outside of, for pants. */
    shoe?: ShoeHull;
  }
  type ToCloth = { type: 'load'; version: number; jobs: ClothJob[] } | { type: 'step'; version: number; bones: Float32Array; dt: number; passes: number; /** Leave out every fold and show the smooth shape. */ plain: boolean; spare: Float32Array[] };
  interface FromCloth { version: number; out: Float32Array[]; ms: number }

  /** Outline of a shoe: rings of [height, centre, half width, half length] from the floor up, and a grid with the height of its top surface. */
  interface ShoeHull { rings: Float32Array; top: Float32Array; step: number; across: number; back: number; high: number; /** How far the laces stand out. */ lace: number; bone: number; x: number; /** Height above the hem where the hem's own shift starts to fade. */ firm: number }
  /** If a point is inside the shoe, puts the shortest sensible way out into `out`: up over the top, or out past a side or the heel. x is measured from the middle of the shoe. Also sent to the background worker, so it must not use anything defined outside itself. */
  const shoePush = (h: ShoeHull, x: number, y: number, z: number, out: number[], hem = false) => {
    out[0] = out[1] = out[2] = 0;
    if (y >= h.high || y < -1) return false;
    const { rings } = h, low = Math.max(y, 0), ax = Math.abs(x); let k = 0; while (k < rings.length - 8 && rings[k + 4] < low) k += 4;
    const t = Math.min(1, Math.max(0, (low - rings[k]) / (rings[k + 4] - rings[k]))), mix = (i: number) => rings[k + i] + (rings[k + 4 + i] - rings[k + i]) * t, mid = mix(1), wide = mix(2), LACE_HALF = 1.6, LACE_LOW = 2.9, long = mix(3) + (z > mid && y > LACE_LOW ? h.lace * Math.min(1, Math.max(0, (LACE_HALF - ax) / 0.3)) : 0), along = (z - mid) / long;
    if (ax >= wide || Math.abs(along) >= 1) return false;
    const side = wide * (1 - along * along) ** 0.4 - ax; if (side <= 0) return false;
    const half = long * Math.sqrt(1 - (ax / wide) ** 2.5), heel = z - (mid - half);
    // Going out over the toe is only sensible high up, on the slope of the tongue.
    const FAR = 4, toe = mid + half - z, slope = Math.min(1, Math.max(0, (y - 2.2) / 1.2)), toeCost = toe * (FAR + (1 - FAR) * slope);
    const i = Math.min(h.across - 1, Math.round(ax / h.step)), j = Math.max(0, Math.round((z - h.back) / h.step)), up = Math.max(0, (h.top[j * h.across + i] ?? 0) - y);
    // The front of a hem always goes up and over, so neighbouring strips never part ways.
    const HEM_FRONT = 0.8; if (hem && z > HEM_FRONT) { out[1] = up; return true; }
    const least = Math.min(side, heel, toeCost, up);
    if (least === up) out[1] = up; else if (least === side) out[0] = x < 0 ? -side : side; else out[2] = least === heel ? -heel : toe;
    return true;
  };

  /** Turns separate pushes along a hem into one smooth arch that falls away gently from its highest point. `at` holds the hem's own points. */
  const hemArch = (shift: Float32Array, at: ArrayLike<number>, cols: number) => {
    const FALL = 0.75, SMOOTHING = 4;
    for (const way of [1, -1]) for (let n = 0; n < cols * 2; n++) {
      const j = (((way * n) % cols) + cols) % cols, k = (j - way + cols) % cols, a = j * 3, b = k * 3;
      shift[a + 1] = Math.max(shift[a + 1], shift[b + 1] - FALL * Math.hypot(at[a] - at[b], at[a + 2] - at[b + 2]));
    }
    for (let n = 0; n < SMOOTHING; n++) { const was = shift.slice(); for (let j = 0; j < cols; j++) for (let k = 0; k < 3; k++) shift[j * 3 + k] = (was[((j + cols - 1) % cols) * 3 + k] + 2 * was[j * 3 + k] + was[((j + 1) % cols) * 3 + k]) / 4; }
  };

  /** Runs inside a background worker, so it must not use anything defined outside itself, apart from shoePush and hemArch, which are sent along with it. */
  const clothWorker = (send: (m: FromCloth, move: ArrayBuffer[]) => void) => {
    interface Links { ends: Uint32Array; nums: Float32Array }
    interface Cloth extends ClothJob { points: number; near: Links; far: Links; offset: Float32Array; none: Float32Array; p: Float32Array; b: Float32Array; bn: Float32Array; main: Uint8Array }
    let cloths: Cloth[] = [], version = -1;

    const prepare = (job: ClothJob): Cloth => {
      const { rows, cols, closed, reach, guide, memory, weightOf, boneOf } = job, stride = cols + 1, points = (rows + 1) * stride;
      const set = guide.map((v, i) => v + memory[i]), main = new Uint8Array(points);
      for (let i = 0; i < points; i++) { let best = 0; for (let k = 1; k < 4; k++) if (weightOf[i * 4 + k] > weightOf[i * 4 + best]) best = k; main[i] = boneOf[i * 4 + best]; }
      const pack = () => ({ ends: [] as number[], nums: [] as number[] }), near = pack(), far = pack();
      const last = closed ? cols - 1 : cols;
      const link = (to: typeof near, i: number, j: number, i2: number, j2: number, pull: number, push: number) => {
        if (i2 < 0) return;
        if (closed) j2 = (j2 + cols) % cols; else if (j2 < 0 || j2 > cols) return;
        const u = i * stride + j, v = i2 * stride + j2, mu = reach[u] ? 1 : 0, mv = reach[v] ? 1 : 0;
        if (!mu && !mv) return;
        to.ends.push(u * 3, v * 3);
        to.nums.push(Math.hypot(set[u * 3] - set[v * 3], set[u * 3 + 1] - set[v * 3 + 1], set[u * 3 + 2] - set[v * 3 + 2]), pull, push, mu / (mu + mv), mv / (mu + mv));
      };
      for (let i = rows; i >= 0; i--) for (let j = 0; j <= last; j++) {
        // Neighbours up and across stop stretching; diagonals stop shearing; every-other-point links resist folding.
        link(near, i, j, i - 1, j, 0.9, 0.75); link(near, i, j, i, j + 1, 0.9, 0.6);
        link(far, i, j, i - 1, j + 1, 0.6, 0.3); link(far, i, j, i - 1, j - 1, 0.6, 0.3);
        link(far, i, j, i - 2, j, job.fold, job.fold); link(far, i, j, i, j + 2, job.fold, job.fold);
      }
      const done = (l: typeof near): Links => ({ ends: Uint32Array.from(l.ends), nums: Float32Array.from(l.nums) });
      return { ...job, points, near: done(near), far: done(far), offset: memory.slice(), none: new Float32Array(points * 3), p: new Float32Array(points * 3), b: new Float32Array(points * 3), bn: new Float32Array(points * 3), main };
    };

    const solve = (p: Float32Array, { ends, nums }: Links) => {
      for (let e = 0, k = 0; e < ends.length; e += 2, k += 5) {
        const a = ends[e], c = ends[e + 1], dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], dz = p[c + 2] - p[a + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6, gap = len - nums[k], s = ((gap > 0 ? nums[k + 1] : nums[k + 2]) * gap) / len;
        const sa = s * nums[k + 3], sc = s * nums[k + 4];
        p[a] += dx * sa; p[a + 1] += dy * sa; p[a + 2] += dz * sa;
        p[c] -= dx * sc; p[c + 1] -= dy * sc; p[c + 2] -= dz * sc;
      }
    };

    /** Moves points out of the shoe, wherever the foot has gone. Works in the shoe's own space. */
    const push = [0, 0, 0];
    const outOfShoe = (h: ShoeHull, bones: Float32Array, p: Float32Array, q: number, hem = false) => {
      const o = h.bone * 16, X = p[q] - bones[o + 12], Y = p[q + 1] - bones[o + 13], Z = p[q + 2] - bones[o + 14];
      const y = bones[o + 4] * X + bones[o + 5] * Y + bones[o + 6] * Z; if (y >= h.high) return false;
      if (!shoePush(h, bones[o] * X + bones[o + 1] * Y + bones[o + 2] * Z - h.x, y, bones[o + 8] * X + bones[o + 9] * Y + bones[o + 10] * Z, push, hem)) return false;
      const [a, b, c] = push; for (let k = 0; k < 3; k++) push[k] = bones[o + k] * a + bones[o + 4 + k] * b + bones[o + 8 + k] * c;
      return true;
    };
    /** The dip in the hem: where the edge would cut into the shoe, that whole strip of cloth rides up over it or out around it. */
    const dip = (c: Cloth, h: ShoeHull, bones: Float32Array) => {
      const stride = c.cols + 1, { b, p, guide } = c, shift = new Float32Array(stride * 3); let any = false;
      for (let j = 0; j < c.cols; j++) if (outOfShoe(h, bones, b, j * 3, true)) { any = true; for (let k = 0; k < 3; k++) shift[j * 3 + k] = push[k]; }
      if (!any) return;
      hemArch(shift, b, c.cols);
      for (let k = 0; k < 3; k++) shift[c.cols * 3 + k] = shift[k];
      for (let j = 0; j < stride; j++) {
        const sx = shift[j * 3], sy = shift[j * 3 + 1], sz = shift[j * 3 + 2], size = Math.sqrt(sx * sx + sy * sy + sz * sz); if (size < 1e-4) continue;
        const fade = Math.max(4, size * 3), EASE_OUT = 12, base = guide[j * 3 + 1] + h.firm;
        for (let i = 0; i <= c.rows; i++) {
          const q = (i * stride + j) * 3, above = Math.max(0, guide[q + 1] - base); if (above >= EASE_OUT && above >= fade) break;
          // The lift bunches up near the shoe; a push out to the side or back eases away up the calf, so it leaves no shelf.
          const t = Math.min(1, above / fade), u = Math.min(1, above / EASE_OUT), w = 1 - t * t * (3 - 2 * t), o = 1 - u * u * (3 - 2 * u);
          b[q] += sx * o; b[q + 1] += sy * w; b[q + 2] += sz * o; p[q] += sx * o; p[q + 1] += sy * w; p[q + 2] += sz * o;
        }
      }
    };

    /** Output layout: positions, normals and shading for every point, then positions and normals for the trim. */
    const advance = (c: Cloth, bones: Float32Array, dt: number, passes: number, plain: boolean, out: Float32Array) => {
      const memory = plain ? c.none : c.memory;
      const { points, guide, guideN, offset, p, b, bn, boneOf, weightOf, main, reach, inward, outward, tris } = c;
      const back = passes ? Math.min(1, c.recall * dt) : 1;
      for (let i = 0; i < points; i++) {
        const q = i * 3, x = guide[q], y = guide[q + 1], z = guide[q + 2], nx = guideN[q], ny = guideN[q + 1], nz = guideN[q + 2];
        let X = 0, Y = 0, Z = 0, NX = 0, NY = 0, NZ = 0;
        for (let k = 0; k < 4; k++) {
          const w = weightOf[i * 4 + k]; if (!w) continue;
          const o = boneOf[i * 4 + k] * 16;
          X += w * (bones[o] * x + bones[o + 4] * y + bones[o + 8] * z + bones[o + 12]); Y += w * (bones[o + 1] * x + bones[o + 5] * y + bones[o + 9] * z + bones[o + 13]); Z += w * (bones[o + 2] * x + bones[o + 6] * y + bones[o + 10] * z + bones[o + 14]);
          NX += w * (bones[o] * nx + bones[o + 4] * ny + bones[o + 8] * nz); NY += w * (bones[o + 1] * nx + bones[o + 5] * ny + bones[o + 9] * nz); NZ += w * (bones[o + 2] * nx + bones[o + 6] * ny + bones[o + 10] * nz);
        }
        const nl = 1 / (Math.sqrt(NX * NX + NY * NY + NZ * NZ) || 1);
        NX *= nl; NY *= nl; NZ *= nl;
        b[q] = X; b[q + 1] = Y; b[q + 2] = Z; bn[q] = NX; bn[q + 1] = NY; bn[q + 2] = NZ;
        // Folds ride along with the limb, and slowly settle back towards their set-in shape.
        const o = main[i] * 16;
        const ox = offset[q] + (memory[q] - offset[q]) * back, oy = offset[q + 1] + (memory[q + 1] - offset[q + 1]) * back, oz = offset[q + 2] + (memory[q + 2] - offset[q + 2]) * back;
        p[q] = X + bones[o] * ox + bones[o + 4] * oy + bones[o + 8] * oz; p[q + 1] = Y + bones[o + 1] * ox + bones[o + 5] * oy + bones[o + 9] * oz; p[q + 2] = Z + bones[o + 2] * ox + bones[o + 6] * oy + bones[o + 10] * oz;
      }
      const shoe = c.shoe, NEAR_SHOE = 9;
      const clear = () => { if (shoe) for (let i = 0; i < points; i++) { const q = i * 3; if (guide[q + 1] < NEAR_SHOE && outOfShoe(shoe, bones, p, q)) { p[q] += push[0]; p[q + 1] += push[1]; p[q + 2] += push[2]; } } };
      if (shoe) dip(c, shoe, bones);
      for (let pass = 0; pass < passes; pass++) {
        if (pass % 2 === 0) solve(p, c.far);
        solve(p, c.near);
        // Keep each point near the guide, off the body underneath, and inside the next layer out.
        for (let i = 0; i < points; i++) {
          const q = i * 3; let dx = p[q] - b[q], dy = p[q + 1] - b[q + 1], dz = p[q + 2] - b[q + 2];
          const d = dx * bn[q] + dy * bn[q + 1] + dz * bn[q + 2], fix = d < -inward[i] ? -inward[i] - d : d > outward[i] ? outward[i] - d : 0;
          dx += bn[q] * fix; dy += bn[q + 1] * fix; dz += bn[q + 2] * fix;
          const len = Math.sqrt(dx * dx + dy * dy + dz * dz), s = len > reach[i] ? reach[i] / len : 1;
          p[q] = b[q] + dx * s; p[q + 1] = b[q + 1] + dy * s; p[q + 2] = b[q + 2] + dz * s;
        }
        clear();
      }
      if (!passes) clear();
      const stride = c.cols + 1, size = points * 3;
      if (c.closed) for (let i = c.cols; i < points; i += stride) for (let k = 0; k < 3; k++) p[i * 3 + k] = p[(i - c.cols) * 3 + k];
      const N = out.subarray(size, size * 2), color = out.subarray(size * 2, size * 3);
      out.set(p, 0); N.fill(0);
      for (let i = 0; i < points; i++) {
        const q = i * 3, o = main[i] * 16, dx = p[q] - b[q], dy = p[q + 1] - b[q + 1], dz = p[q + 2] - b[q + 2];
        offset[q] = bones[o] * dx + bones[o + 1] * dy + bones[o + 2] * dz; offset[q + 1] = bones[o + 4] * dx + bones[o + 5] * dy + bones[o + 6] * dz; offset[q + 2] = bones[o + 8] * dx + bones[o + 9] * dy + bones[o + 10] * dz;
        // Less light gets into the valleys between folds.
        color[q] = color[q + 1] = color[q + 2] = Math.min(1.12, Math.max(0.55, 1 + c.shade * (dx * bn[q] + dy * bn[q + 1] + dz * bn[q + 2])));
      }
      for (let t = 0; t < tris.length; t += 3) {
        const a = tris[t] * 3, d = tris[t + 1] * 3, e = tris[t + 2] * 3;
        const ux = p[d] - p[a], uy = p[d + 1] - p[a + 1], uz = p[d + 2] - p[a + 2], vx = p[e] - p[a], vy = p[e + 1] - p[a + 1], vz = p[e + 2] - p[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[d] += nx; N[d + 1] += ny; N[d + 2] += nz; N[e] += nx; N[e + 1] += ny; N[e + 2] += nz;
      }
      if (c.closed) for (let i = 0; i < points; i += stride) for (let k = 0; k < 3; k++) { const a = i * 3 + k, d = (i + c.cols) * 3 + k; N[a] = N[d] = N[a] + N[d]; }
      for (let q = 0; q < size; q += 3) { const l = 1 / (Math.sqrt(N[q] ** 2 + N[q + 1] ** 2 + N[q + 2] ** 2) || 1); N[q] *= l; N[q + 1] *= l; N[q + 2] *= l; }
      if (!c.trim) return;
      const { corner, within, local, facing } = c.trim, count = corner.length;
      for (let i = 0; i < count; i++) {
        const k0 = corner[i] * 3, k1 = k0 + 3, k2 = k0 + stride * 3, k3 = k2 + 3, u = within[i * 2], v = within[i * 2 + 1], q = i * 3, P = size * 3 + q, M = P + count * 3;
        const at = [0, 0, 0], n = [0, 0, 0], t = [0, 0, 0];
        for (let k = 0; k < 3; k++) {
          at[k] = (p[k0 + k] * (1 - u) + p[k1 + k] * u) * (1 - v) + (p[k2 + k] * (1 - u) + p[k3 + k] * u) * v;
          n[k] = (N[k0 + k] + bn[k0 + k]) / 2; t[k] = p[k1 + k] - p[k0 + k];
        }
        const nl = 1 / (Math.hypot(n[0], n[1], n[2]) || 1); for (let k = 0; k < 3; k++) n[k] *= nl;
        const along = t[0] * n[0] + t[1] * n[1] + t[2] * n[2]; for (let k = 0; k < 3; k++) t[k] -= n[k] * along;
        const tl = 1 / (Math.hypot(t[0], t[1], t[2]) || 1); for (let k = 0; k < 3; k++) t[k] *= tl;
        const s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
        for (let k = 0; k < 3; k++) {
          out[P + k] = at[k] + t[k] * local[q] + s[k] * local[q + 1] + n[k] * local[q + 2];
          out[M + k] = t[k] * facing[q] + s[k] * facing[q + 1] + n[k] * facing[q + 2];
        }
      }
    };

    return (m: ToCloth) => {
      if (m.type === 'load') { cloths = m.jobs.map(prepare); version = m.version; return; }
      const start = performance.now();
      const out = cloths.map(c => {
        const need = c.points * 9 + (c.trim ? c.trim.corner.length * 6 : 0), i = m.spare.findIndex(s => s.length === need);
        const o = i < 0 ? new Float32Array(need) : m.spare.splice(i, 1)[0];
        advance(c, m.bones, m.dt, m.passes, m.plain, o); return o;
      });
      send({ version, out, ms: performance.now() - start }, out.map(o => o.buffer as ArrayBuffer));
    };
  };

  // ---------- 3D scene ----------
  const startScene = () => {
    THREE.ColorManagement.legacyMode = false; // treat hex colours as sRGB
    const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    type Vec = ReturnType<typeof V>;
    const canvas = $<HTMLCanvasElement>('view');
    // ---------- PS2 graphics chip ----------
    const PS2_LINES = 448, PS2_PIXEL = 512 / (448 * 4 / 3); // games drew 512 by 448 pixels and the TV stretched that to 4:3, so each pixel is a little wider than tall
    /** Writes a finished color the way the chip stored 16-bit pictures: add its own 4 by 4 dither pattern, then keep 5 of the 8 bits per channel. */
    const PS2_WRITE = `{
      const mat4 DIMX = mat4(-4.0, 2.0, -3.0, 3.0, 0.0, -2.0, 1.0, -1.0, -3.0, 3.0, -4.0, 2.0, 1.0, -1.0, 0.0, -2.0);
      ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
      gl_FragColor.rgb = floor(clamp(gl_FragColor.rgb * 255.0 + 0.5 + DIMX[cell.x][cell.y], 0.0, 255.0) / 8.0) / 31.0;
    }`;
    if (PS2) {
      const chunks = THREE.ShaderChunk as unknown as Record<string, string>, lib = THREE.ShaderLib as unknown as Record<string, { vertexShader: string; fragmentShader: string }>;
      const uses = (...names: string[]) => names.map(n => `#include <${n}>\n`).join('');
      chunks.encodings_fragment += PS2_WRITE;
      // Coarse polygons cut corners, so layers that nearly touch would cross. A garment with a NUDGE is sorted as if it were that many inches nearer; nothing moves on screen.
      chunks.project_vertex += `
        #ifdef NUDGE
          { // Round the far side of the neck the inner layers are the nearer ones, so there the order reverses
            vec3 eye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float side = clamp(4.0 * dot(normalize(transformed.xz + 1e-4), normalize(eye.xz)), -1.0, 1.0), by = NUDGE * mix(1.0, side, smoothstep(55.0, 57.0, transformed.y)); // from the collarbone up, in inches
            #ifdef WRAPS
              if (side < 0.0) by = mix(NUDGE, WRAPS * side, smoothstep(55.0, 57.0, transformed.y));
            #endif
            vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1.0 - by / length(mvPosition.xyz)), 1.0); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
        #endif`;
      // Textures are at most 256 pixels and always read at that one size. With no smaller copies to fall back on, they shimmer at a distance.
      chunks.map_fragment = chunks.map_fragment.replace('texture2D( map, vUv )', 'textureLod( map, vUv, max( 0.0, ceil( log2( float( max( textureSize( map, 0 ).x, textureSize( map, 0 ).y ) ) / 256.0 ) ) ) )');
      // Light is worked out only at the corners of each polygon and blended across it. Everything but transparency and the floor's shadow is decided there.
      lib.physical.vertexShader = `varying vec3 vLight; varying vec3 vBack; varying vec3 vShine; uniform float roughness;
        ${uses('common', 'uv_pars_vertex', 'color_pars_vertex', 'skinning_pars_vertex', 'shadowmap_pars_vertex', 'lights_pars_begin')}
        void main() {
          ${uses('uv_vertex', 'color_vertex', 'beginnormal_vertex', 'skinbase_vertex', 'skinnormal_vertex', 'defaultnormal_vertex', 'begin_vertex', 'skinning_vertex', 'project_vertex', 'worldpos_vertex', 'shadowmap_vertex')}
          vec3 n = normalize(transformedNormal), eye = normalize(-mvPosition.xyz); float gloss = 1.0 - roughness;
          vLight = vBack = ambientLightColor; vShine = vec3(0.0);
          #if NUM_HEMI_LIGHTS > 0
            for (int i = 0; i < NUM_HEMI_LIGHTS; i++) { vLight += getHemisphereLightIrradiance(hemisphereLights[i], n); vBack += getHemisphereLightIrradiance(hemisphereLights[i], -n); }
          #endif
          #if NUM_DIR_LIGHTS > 0
            for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
              vec3 to = directionalLights[i].direction, tint = directionalLights[i].color; float facing = dot(n, to);
              vLight += tint * max(facing, 0.0); vBack += tint * max(-facing, 0.0);
              if (facing > 0.0) vShine += tint * gloss * gloss * pow(max(dot(n, normalize(to + eye)), 0.0), mix(4.0, 40.0, gloss));
            }
          #endif
          const float BRIGHTEST = 255.0 / 128.0; // the chip counts 128 as full brightness, so light can nearly double a texture
          vLight = min(vLight * RECIPROCAL_PI, BRIGHTEST); vBack = min(vBack * RECIPROCAL_PI, BRIGHTEST); vShine *= RECIPROCAL_PI * 0.5;
        }`;
      // Texture times light, straight in screen colors: consoles then did no gamma correction, which is why their shading falls off so hard
      lib.physical.fragmentShader = `uniform vec3 diffuse; uniform float opacity; uniform bool receiveShadow; varying vec3 vLight; varying vec3 vBack; varying vec3 vShine;
        ${uses('common', 'packing', 'uv_pars_fragment', 'map_pars_fragment', 'alphatest_pars_fragment', 'color_pars_fragment', 'shadowmap_pars_fragment', 'shadowmask_pars_fragment')}
        void main() {
          vec4 diffuseColor = vec4(diffuse, opacity);
          ${uses('map_fragment', 'color_fragment', 'alphatest_fragment')}
          #ifdef OPAQUE
            diffuseColor.a = 1.0;
          #endif
          const float SHADOW = 0.4;
          vec3 light = (gl_FrontFacing ? vLight : vBack) * mix(SHADOW, 1.0, getShadowMask());
          gl_FragColor = vec4(LinearTosRGB(vec4(diffuseColor.rgb, 1.0)).rgb * light + (gl_FrontFacing ? vShine : vec3(0.0)), diffuseColor.a);
          ${PS2_WRITE}
        }`;
    }
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !PS2, alpha: true });
    const MAX_PIXEL_RATIO = 2; // sharper than this only costs phone battery
    renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 10, 800);
    scene.add(PS2 ? new THREE.HemisphereLight('#eef2ff', '#5a6cae', 0.62) : new THREE.HemisphereLight('#fff4f2', '#a86a80', 0.62));
    const key = new THREE.DirectionalLight('#fff3e2', PS2 ? 0.76 : 0.98);
    key.position.set(-50, 110, 90); key.target.position.set(0, 30, 0); key.castShadow = true;
    key.shadow.mapSize.setScalar(PS2 ? 256 : 2048); key.shadow.normalBias = 0.25; key.shadow.radius = 5;
    Object.assign(key.shadow.camera, { left: -45, right: 45, top: 50, bottom: -50, near: 20, far: 260 });
    const rim = PS2 ? new THREE.DirectionalLight('#6fb4ff', 0.7) : new THREE.DirectionalLight('#ffd0dc', 0.7); rim.position.set(70, 60, -80);
    scene.add(key, key.target, rim);

    const root = new THREE.Group(); scene.add(root);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(21, 22, 1.6, PS2 ? 24 : 72), new THREE.MeshStandardMaterial({ color: PS2 ? '#2f4f96' : '#e8b3c2', roughness: 0.9 }));
    floor.position.y = -0.82; floor.receiveShadow = true; scene.add(floor);

    // Skeleton. Every bone sits directly under the root; poses are solved in one shared space.
    const J: Record<string, Vec> = {
      pelvis: V(0, PELVIS_Y), spine: V(0, SPINE_Y), head: V(0, NECK_Y),
    };
    for (const [n, s] of [['0', 1], ['1', -1]] as const) Object.assign(J, {
      ['thigh' + n]: V(s * HIP_X, HIP_Y), ['shorts' + n]: V(s * HIP_X, HIP_Y), ['shin' + n]: V(s * HIP_X, KNEE_Y), ['cloth' + n]: V(s * HIP_X, KNEE_Y), ['foot' + n]: V(s * HIP_X, ANKLE_Y),
      ['arm' + n]: V(s * SHOULDER_X, SHOULDER_Y), ['fore' + n]: V(s * SHOULDER_X, ELBOW_Y), ['hand' + n]: V(s * SHOULDER_X, WRIST_Y),
    });
    const names = Object.keys(J), boneAt = Object.fromEntries(names.map((n, i) => [n, i]));
    const B: Record<string, InstanceType<typeof THREE.Bone>> = {};
    for (const n of names) { B[n] = new THREE.Bone(); B[n].position.copy(J[n]); root.add(B[n]); }
    const skeleton = new THREE.Skeleton(names.map(n => B[n]), names.map(n => new THREE.Matrix4().makeTranslation(-J[n].x, -J[n].y, -J[n].z)));

    /** Builds a tube from rows of points. Weights say which bones move each point. */
    type Weights = [string, number][];
    /** True while a change of clothes is being worked out in advance: only the list of garments to build matters then, and nothing on screen changes. */
    let planning = false;
    interface Point { x: number; y: number; z: number; w?: Weights; u?: number; v?: number }
    /** Low poly: the same grid drawn with only some of its rows and columns. It starts from a few even ones, then adds whichever is furthest from where the coarse shape would put it, so folds, brims and open edges survive. */
    const lowPoly = (pos: Float32Array, rows: number, cols: number, mirror: boolean) => {
      const CLOSE = 0.1, stride = cols + 1, limb = cols <= 70; // stops once every point is within this many inches, or at the most rows and columns allowed
      /** How far the points of one line are from straight edges between two others. */
      const off = (line: number, from: number, to: number, count: number, at: (line: number, k: number) => number) => {
        let worst = 0;
        for (let k = 0; k <= count; k++) {
          const p = at(line, k) * 3, a = at(from, k) * 3, b = at(to, k) * 3, dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], x = pos[p] - pos[a], y = pos[p + 1] - pos[a + 1], z = pos[p + 2] - pos[a + 2];
          const t = clamp((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz + 1e-9)); worst = Math.max(worst, (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2);
        }
        return Math.sqrt(worst);
      };
      const choose = (lines: number, count: number, first: number, most: number, at: (line: number, k: number) => number) => {
        const kept = [...new Set(Array.from({ length: first + 1 }, (_, i) => Math.round((i * lines) / first)))], worstIn = (from: number, to: number) => { let far = 0, line = -1; for (let i = from + 1; i < to; i++) { const d = off(i, from, to, count, at); if (d > far) { far = d; line = i; } } return { far, line }; };
        const spans = kept.slice(1).map((to, i) => ({ from: kept[i], to, ...worstIn(kept[i], to) }));
        while (spans.length < most) {
          const i = spans.reduce((best, s, k) => s.far > spans[best].far ? k : best, 0), { from, to, far, line } = spans[i]; if (far < CLOSE) break;
          spans.splice(i, 1, { from, to: line, ...worstIn(from, line) }, { from: line, to, ...worstIn(line, to) });
        }
        return [0, ...spans.map(s => s.to)];
      };
      const down = choose(rows, cols, 4, limb ? 9 : 14, (line, k) => line * stride + k), round = choose(cols, rows, 8, limb ? 8 : 16, (line, k) => k * stride + line), idx: number[] = [];
      for (let i = 1; i < down.length; i++) for (let j = 1; j < round.length; j++) {
        const [a, b, c, d] = [[i - 1, j - 1], [i - 1, j], [i, j - 1], [i, j]].map(([r, q]) => down[r] * stride + round[q]);
        idx.push(...(mirror ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
      }
      return idx;
    };
    const tube = (rows: number, cols: number, at: (i: number, a: number) => Point, mirror = false, closed = true, keepAll = false) => {
      if (planning) return new THREE.BufferGeometry();
      const stride = cols + 1, points = (rows + 1) * stride, pos = new Float32Array(points * 3), uv = new Float32Array(points * 2), si = new Uint16Array(points * 4), sw = new Float32Array(points * 4), idx = new Uint32Array(rows * cols * 6), nor = new Float32Array(points * 3);
      for (let i = 0, n = 0, t = 0; i <= rows; i++) for (let j = 0; j <= cols; j++, n++) {
        const p = at(i, ((closed ? j % cols : j) / cols) * Math.PI * 2), w = p.w;
        pos[n * 3] = mirror ? -p.x : p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; uv[n * 2] = p.u ?? j / cols; uv[n * 2 + 1] = p.v ?? i / rows;
        if (w) for (let k = 0; k < w.length && k < 4; k++) { si[n * 4 + k] = boneAt[w[k][0]]; sw[n * 4 + k] = w[k][1]; }
        if (i < rows && j < cols) {
          const b = n + 1, c = n + stride, d = c + 1;
          idx[t] = n; idx[t + 1] = mirror ? b : c; idx[t + 2] = mirror ? c : b; idx[t + 3] = b; idx[t + 4] = mirror ? d : c; idx[t + 5] = mirror ? c : d; t += 6;
        }
      }
      // Each point faces the average way of the triangles around it
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[c] - pos[b], uy = pos[c + 1] - pos[b + 1], uz = pos[c + 2] - pos[b + 2], vx = pos[a] - pos[b], vy = pos[a + 1] - pos[b + 1], vz = pos[a + 2] - pos[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        nor[a] += x; nor[a + 1] += y; nor[a + 2] += z; nor[b] += x; nor[b + 1] += y; nor[b + 2] += z; nor[c] += x; nor[c + 1] += y; nor[c + 2] += z;
      }
      for (let q = 0; q < nor.length; q += 3) { const l = Math.sqrt(nor[q] ** 2 + nor[q + 1] ** 2 + nor[q + 2] ** 2) || 1; nor[q] /= l; nor[q + 1] /= l; nor[q + 2] /= l; }
      const g = new THREE.BufferGeometry(), give = (name: string, values: Float32Array | Uint16Array, size: number) => g.setAttribute(name, new THREE.BufferAttribute(values, size));
      give('position', pos, 3); give('uv', uv, 2); give('color', new Float32Array(points * 3).fill(1), 3); give('skinIndex', si, 4); give('skinWeight', sw, 4); give('normal', nor, 3); g.setIndex(new THREE.BufferAttribute(idx, 1));
      const THIN = 12; // cords and fringe have few sides already, and several strands share one grid
      if (PS2 && cols > THIN && !keepAll) { g.userData.solved = idx; g.setIndex(lowPoly(pos, rows, cols, mirror)); } // wrinkles are still worked out on the full grid
      // The first and last column are the same line of points: share one normal so no seam shows.
      const n = g.getAttribute('normal') as InstanceType<typeof THREE.BufferAttribute>;
      if (closed) for (let i = 0; i <= rows; i++) {
        const a = i * (cols + 1), b = a + cols, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
        n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
      }
      return g;
    };
    type Mat = InstanceType<typeof THREE.MeshStandardMaterial>;
    const mat = (color: string, roughness = 0.8): Mat => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
    const skin = (g: InstanceType<typeof THREE.BufferGeometry>, m: InstanceType<typeof THREE.Material>) => {
      const mesh = new THREE.SkinnedMesh(g, m);
      mesh.bind(skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh); return mesh;
    };

    // ---------- Body ----------
    const skinMat = mat('#c98f6d', 0.75), hairMat = mat('#33201d', 0.62), eyeMat = mat('#241417', 0.3);
    const TUBE_COLS = 40;
    const legWeights = (h: number, n: number): Weights => {
      const hip = smooth(29, 36, h), knee = smooth(16.5, 22.5, h);
      return [['pelvis', hip], ['thigh' + n, (1 - hip) * knee], ['shin' + n, (1 - hip) * (1 - knee)]];
    };
    const torsoWeights = (y: number): Weights => { const t = smooth(38, 48, y), hd = smooth(59.5, 62, y); return [['pelvis', 1 - t], ['spine', t * (1 - hd)], ['head', t * hd]]; };
    const armWeights = (y: number, n: number): Weights => { const t = smooth(43.5, 47, y); return [['arm' + n, t], ['fore' + n, 1 - t]]; };
    /** The wrist is a ball this wide, in inches from its middle, so the hand can bend any way without its base poking out. */
    const WRIST_BALL = 1.05;
    const ARM_RADIUS = [[WRIST_Y, WRIST_BALL], [37.5, 1.2], [42, 1.55], [45, 1.45], [51, 1.75], [54.8, 1.8], [55.5, 1.68], [56, 1.35], [56.35, 0.85], [56.5, 0.05]];
    const bareArms = [0, 1].map(() => skin(new THREE.BufferGeometry(), skinMat));
    /** Four-sided bars run through lists of points [x, y, z, width, thickness], joined into one shape. `across` is the way each bar is wide. */
    const bars = (list: { points: number[][]; across: Vec }[]) => {
      const pos: number[] = [], idx: number[] = [];
      for (const { points, across } of list) {
        const first = pos.length / 3, at = (i: number) => V(points[i][0], points[i][1], points[i][2]), last = points.length - 1;
        points.forEach(([, , , wide, thick], i) => {
          const way = at(Math.min(last, i + 1)).sub(at(Math.max(0, i - 1))).normalize(), side = across.clone().addScaledVector(way, -across.dot(way)).normalize(), out = way.cross(side);
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(...at(i).addScaledVector(side, (u * wide) / 2).addScaledVector(out, (v * thick) / 2).toArray());
          if (i < last) for (let k = 0; k < 4; k++) { const p = first + i * 4 + k, q = first + i * 4 + ((k + 1) % 4); idx.push(p, q, p + 4, q, q + 4, p + 4); }
        });
        const end = first + last * 4; idx.push(first, first + 2, first + 1, first, first + 3, first + 2, end, end + 1, end + 2, end, end + 2, end + 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    /** One continuous skin over a set of bones. Each bone is a run of points [x, y, z, radius]. Bones in the same group melt together by `melt` inches, and each group melts into the ones before it by `join`. */
    type BoneGroup = { bones: number[][][]; melt: number; join: number };
    const oneSkin = (rough: BoneGroup[]) => {
      // Rounds off the corners between a bone's points, so no bands show in the skin
      const PIECES = 7, rounded = (bone: number[][]) => { if (bone.length < 2) return bone; const curve = new THREE.CatmullRomCurve3(bone.map(([x, y, z]) => V(x, y, z))), last = bone.length - 1; return Array.from({ length: PIECES + 1 }, (_, i) => { const t = i / PIECES, k = Math.min(last - 1, Math.floor(t * last)); return [...curve.getPoint(t).toArray(), lerp(bone[k][3], bone[k + 1][3], smooth(0, 1, t * last - k))]; }); };
      /** A bone, and a ball that holds all of it, to tell quickly that the bone is too far away to matter. */
      const held = (bone: number[][]) => { const mid = [0, 1, 2].map(k => bone.reduce((sum, q) => sum + q[k], 0) / bone.length); return { bone, mid, reach: Math.max(...bone.map(q => Math.hypot(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]) + q[3])) }; };
      const groups = rough.map(g => ({ ...g, bones: g.bones.map(b => held(rounded(b))) }));
      const CELL = 0.1, ROOM = 0.25, melted = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - (h * h * k) / 4; };
      const toBone = (x: number, y: number, z: number, bone: number[][]) => {
        let near = Infinity;
        for (let i = 0; i < bone.length; i++) {
          const a = bone[i], b = bone[Math.min(i + 1, bone.length - 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1));
          const ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, ez = z - a[2] - dz * t; near = Math.min(near, Math.sqrt(ex * ex + ey * ey + ez * ez) - lerp(a[3], b[3], t));
        }
        return near;
      };
      /** How far a point is outside the skin, or inside it when negative. */
      const depth = (x: number, y: number, z: number) => groups.reduce((all, { bones, melt, join }) => melted(all, bones.reduce((d, { bone, mid: [a, b, c], reach }) => Math.sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - reach - d >= melt ? d : melted(d, toBone(x, y, z, bone), melt), 1e3), join), 1e3);
      const every = groups.flatMap(g => g.bones.flatMap(b => b.bone)), low = [0, 1, 2].map(k => Math.min(...every.map(q => q[k] - q[3])) - ROOM), size = [0, 1, 2].map(k => Math.ceil((Math.max(...every.map(q => q[k] + q[3])) + ROOM - low[k]) / CELL) + 1), step = [1, size[0], size[0] * size[1]];
      const grid = new Float32Array(size[0] * size[1] * size[2]), SURE = 0.8;
      // Far from the skin, a point tells us about its neighbours too, so those can be skipped
      for (let z = 0; z < size[2]; z++) for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; ) { const d = depth(low[0] + x * CELL, low[1] + y * CELL, low[2] + z * CELL), same = 1 + Math.floor((Math.abs(d) * SURE) / CELL); for (let k = 0; k < same && x < size[0]; k++, x++) grid[x + y * step[1] + z * step[2]] = d; }
      // One point in every little cube the skin passes through, moved exactly onto the skin, then a square across every cube edge it cuts
      const pos: number[] = [], normal: number[] = [], idx: number[] = [], pointIn = new Int32Array(grid.length).fill(-1), TINY = 0.01;
      const slope = (q: number[]) => { const d = [0, 1, 2].map(k => { const a = [...q], b = [...q]; a[k] += TINY; b[k] -= TINY; return depth(a[0], a[1], a[2]) - depth(b[0], b[1], b[2]); }), long = Math.hypot(...d) || 1; return d.map(v => v / long); };
      for (let z = 0; z < size[2] - 1; z++) for (let y = 0; y < size[1] - 1; y++) for (let x = 0; x < size[0] - 1; x++) {
        const at = x + y * step[1] + z * step[2], sum = [0, 0, 0]; let cuts = 0;
        for (let corner = 0; corner < 8; corner++) for (let k = 0; k < 3; k++) {
          if (corner & (1 << k)) continue; const from = at + (corner & 1) + ((corner >> 1) & 1) * step[1] + (corner >> 2) * step[2], a = grid[from], b = grid[from + step[k]]; if (a < 0 === b < 0) continue;
          cuts++; for (let m = 0; m < 3; m++) sum[m] += ((corner >> m) & 1) + (m === k ? a / (a - b) : 0);
        }
        if (!cuts) continue;
        const q = [x, y, z].map((v, k) => low[k] + (v + sum[k] / cuts) * CELL), off = depth(q[0], q[1], q[2]), n = slope(q); pointIn[at] = pos.length / 3; pos.push(...q.map((v, k) => v - n[k] * off)); normal.push(...n);
      }
      for (let i = 0; i < grid.length; i++) for (let k = 0; k < 3; k++) {
        const next = i + step[k]; if (next >= grid.length || grid[i] < 0 === grid[next] < 0) continue;
        const u = step[(k + 1) % 3], v = step[(k + 2) % 3], [a, b, c, d] = [i, i - u, i - u - v, i - v].map(cell => pointIn[cell]); if (grid[i] < 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(idx); return g;
    };
    /** The ordinary page's left hand, open and closed, laid out like the ones below. Each ends in a ball that sits just over the end of the arm, so the two look like one piece. */
    const softHands = (size: number) => {
      const KNUCKLES = [0.8, 0.27, -0.27, -0.78], LONG = [1.75, 1.95, 1.8, 1.4], JUST_OVER = 1.004, wrist = [[0, 0, 0, (WRIST_BALL * JUST_OVER) / size]], thickness = (i: number) => (i === 3 ? 0.27 : 0.31);
      const relaxed = oneSkin([
        { bones: KNUCKLES.map(z => [[0, -0.8, z * 0.45, 0.46], [0.05, -1.25, z * 0.85, 0.47], [0, -1.9, z * 1.04, 0.38]]), melt: 0.5, join: 1 },
        { bones: KNUCKLES.map((z, i) => [[0, -1.8, z * 1.08, thickness(i)], [-0.08, -1.95 - LONG[i] * 0.45, z * 1.17, thickness(i)], [-0.36, -1.95 - LONG[i] * 0.88, z * 1.16, thickness(i) * 0.8]]), melt: 0.1, join: 0.4 },
        { bones: [[[-0.08, -0.9, 0.62, 0.44], [-0.26, -1.35, 1.25, 0.37], [-0.42, -1.85, 1.6, 0.32], [-0.52, -2.4, 1.68, 0.25]]], melt: 0.1, join: 0.7 },
        { bones: [wrist], melt: 0.1, join: 0.6 },
      ]);
      const fist = oneSkin([
        { bones: [...KNUCKLES.map(z => [[0, -0.8, z * 0.5, 0.5], [0.1, -1.25, z * 0.95, 0.5], [0.14, -1.8, z * 1.05, 0.46]]), [[-0.4, -0.95, 0.4, 0.4], [-0.5, -1.5, 0.4, 0.55]], [[-0.4, -0.95, -0.4, 0.4], [-0.5, -1.5, -0.4, 0.55]]], melt: 0.5, join: 1 },
        // Out from the knuckles, down over the front, and back into the palm
        { bones: KNUCKLES.map((z, i) => [[0.2, -1.85, z * 1.08, 0.38], [-0.8, -2.08, z * 1.1, thickness(i) + 0.05], [-1.25, -1.5, z * 1.06, thickness(i) + 0.03], [-0.95, -0.8, z, thickness(i)]]), melt: 0.1, join: 0.3 },
        { bones: [[[-0.15, -0.85, 0.65, 0.42], [-0.9, -0.95, 1.2, 0.36], [-1.5, -1.4, 0.8, 0.31], [-1.65, -1.55, 0.1, 0.26]]], melt: 0.1, join: 0.35 },
        { bones: [wrist], melt: 0.1, join: 0.6 },
      ]);
      return [relaxed, fist];
    };
    /** The same shape for the other hand. */
    const mirrored = (g: InstanceType<typeof THREE.BufferGeometry>) => { const o = g.clone(), index = o.index!.array as Uint16Array; for (const k of ['position', 'normal']) { const a = o.attributes[k] as InstanceType<typeof THREE.BufferAttribute>; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; return o; };
    /** Hands, open and closed: one smooth skin on the ordinary page, and squared off on the PS2 page. In inches from the wrist, fingers pointing down, thumb forward. The palm faces his body, which is towards -x on his left hand and is flipped for his right. */
    const HAND_SIZE = PS2 ? 1.18 : 1.08, softLeft = PS2 ? [] : softHands(HAND_SIZE);
    const blockyHands = (s: number) => {
      const wideZ = V(0, 0, 1), flip = (points: number[][]) => points.map(([x, ...rest]) => [x * s, ...rest]);
      // Each finger: how far forward it sits, and its length
      const FINGERS = [[0.84, 1.75], [0.28, 1.95], [-0.28, 1.8], [-0.82, 1.4]], WIDE = 0.52;
      const relaxed = bars([
        { points: flip([[0, 0.1, 0, 1.45, 1.15], [0, -0.3, 0, 1.45, 1.1], [0.05, -0.9, 0.05, 2.1, 1], [0, -1.95, 0, 2.2, 0.75]]), across: wideZ },
        ...FINGERS.map(([z, long]) => ({ points: flip([[0, -1.8, z, WIDE, 0.62], [-0.08, -1.95 - long * 0.45, z * 1.02, WIDE, 0.56], [-0.42, -1.95 - long * 0.95, z * 0.96, WIDE * 0.7, 0.36]]), across: wideZ })),
        { points: flip([[-0.05, -0.45, 0.75, 0.8, 0.75], [-0.3, -1.35, 1.4, 0.62, 0.58], [-0.5, -2.35, 1.5, 0.4, 0.38]]), across: V(1, 0, 0) },
      ]).scale(1.12, 1, 1.12);
      const fist = bars([
        { points: flip([[0, 0.1, 0, 1.45, 1.2], [0, -0.3, 0, 1.5, 1.25], [0.12, -0.8, 0, 2.15, 1.15], [0.12, -1.95, 0, 2.35, 1.05]]), across: wideZ },
        // Out from the knuckles, down over the front, and back into the palm
        ...FINGERS.map(([z]) => ({ points: flip([[0.3, -1.85, z * 1.05, WIDE * 1.08, 0.75], [-0.85, -2.1, z * 1.05, WIDE * 1.08, 0.75], [-1.3, -1.45, z, WIDE * 1.04, 0.68], [-0.95, -0.75, z * 0.95, WIDE, 0.55]]), across: wideZ })),
        { points: flip([[-0.1, -0.35, 0.85, 0.85, 0.8], [-0.95, -0.85, 1.3, 0.68, 0.62], [-1.6, -1.45, 0.75, 0.6, 0.5], [-1.72, -1.6, 0.05, 0.45, 0.36]]), across: V(0, 1, 0.3) },
      ]);
      return [relaxed, fist];
    };
    const makeHand = (n: number) => {
      const s = n ? -1 : 1, TURNED_IN = 0.6, [relaxed, fist] = PS2 ? blockyHands(s) : n ? softLeft.map(mirrored) : softLeft.map(g => g.clone()); relaxed.rotateY(-s * TURNED_IN); // hanging hands turn in, showing some of the back
      return [relaxed, fist].map(g => { const o = new THREE.Mesh(g, skinMat); o.scale.setScalar(HAND_SIZE); o.castShadow = true; o.receiveShadow = !PS2; // lit like the arm it joins
        B['hand' + n].add(o); return o; });
    };
    const hands = [0, 1].map(makeHand);

    const NECK_SHORTEN = 0.9;
    const onHead = (g: InstanceType<typeof THREE.BufferGeometry>, m: Mat, p: number[], s: number[], r = [0, 0, 0]) => {
      const o = new THREE.Mesh(g, m); o.position.set(p[0], p[1] - NECK_SHORTEN, p[2]); o.scale.set(s[0], s[1], s[2]); o.rotation.set(r[0], r[1], r[2]); o.castShadow = true; B.head.add(o); return o;
    };
    const ball = PS2 ? new THREE.SphereGeometry(1, 12, 8) : new THREE.SphereGeometry(1, 32, 24);
    for (const s of [1, -1]) onHead(ball, skinMat, [s * 3.35, 5.4, 0.2], [0.45, 1, 0.75]);
    /** The ordinary face, made of balls. Returns the eyes, which blink by being squashed. */
    const roundFace = () => {
      onHead(ball, skinMat, [0, 5.7, 0.5], [3.35, 4.5, 3.75]);
      onHead(ball, skinMat, [0, 5.1, 4.2], [0.5, 0.7, 0.65]);
      for (const s of [1, -1]) onHead(ball, hairMat, [s * 1.35, 7.15, 3.85], [0.75, 0.17, 0.25], [0, 0, s * -0.12]);
      onHead(ball, eyeMat, [0.15, 3.55, 3.85], [0.75, 0.09, 0.15], [0, 0, 0.08]);
      return [1, -1].map(s => onHead(ball, eyeMat, [s * 1.3, 5.95, 3.92], [0.34, 0.5, 0.2]));
    };
    /** The PS2 face, after the role-playing games of the time: a narrow jaw and pointed chin in few polygons, with the eyes, brows and mouth painted on small patches that follow the surface. */
    const jrpgFace = () => {
      // From under the chin to the crown: [height at the front, height at the back, half width, front, back]. The jaw line rises towards the ears.
      const RINGS = [[2.15, 2.5, 1, 1.6, -1], [1.5, 2.75, 1.05, 3.45, -1.9], [1.8, 3.2, 1.75, 3.86, -2.7], [2.7, 3.9, 2.6, 3.9, -3], [3.7, 4.6, 2.98, 3.88, -3.1], [4.7, 5.2, 3.16, 3.92, -3.12], [5.6, 5.8, 3.24, 3.78, -3.15], [6.4, 6.4, 3.2, 3.74, -3.12], [7.1, 7.1, 3.12, 4, -3], [8.2, 8.2, 2.72, 3.5, -2.5], [9.3, 9.3, 1.95, 2.62, -1.7], [10, 10, 0.95, 1.5, -0.5], [10.2, 10.2, 0.01, 0.5, 0.49]];
      const SIDES = 20, MIDDLE = 0.4, FLAT = 0.8; // below 1, the front of the face is flatter and turns the corner at the cheekbones
      const bow = (v: number) => Math.sign(v) * Math.abs(v) ** FLAT;
      onHead(tube(RINGS.length - 1, SIDES, (i, a) => {
        const [low, high, wide, front, back] = RINGS[i], z = Math.sin(a), ahead = z > 0;
        return { x: wide * (ahead ? bow(Math.cos(a)) : Math.cos(a)), y: lerp(high, low, (1 + z) / 2), z: MIDDLE + (ahead ? (front - MIDDLE) * z ** FLAT : (MIDDLE - back) * z) };
      }, false, true, true), skinMat, [0, 0, 0], [1, 1, 1]);
      /** How far forward the face is at a point. */
      const surface = (x: number, y: number) => { const at = (k: number) => along(RINGS.slice(1).map(r => [r[0], r[k]]), y), c = Math.min(1, Math.abs(x) / at(2)) ** (1 / FLAT); return MIDDLE + (at(3) - MIDDLE) * Math.sqrt(1 - c * c) ** FLAT; };

      // Nose: a wedge with a sharp bridge, a small tip and an underside
      const bridge = [0, 6.1, surface(0, 6.1) - 0.05], tip = [0, 4.4, 4.5], under = [0, 4.2, surface(0, 4.2) - 0.05], wing = (s: number) => [s * 0.42, 4.32, surface(0.42, 4.32) - 0.05];
      const nose = new THREE.BufferGeometry(); nose.setAttribute('position', new THREE.Float32BufferAttribute([bridge, wing(-1), tip, bridge, tip, wing(1), wing(-1), under, tip, tip, under, wing(1)].flat(), 3)); nose.computeVertexNormals();
      onHead(nose, skinMat, [0, 0, 0], [1, 1, 1]);

      const HALF = 0.5; // an open eye stands at half its full height scale, the same as the round face
      const patch = (x: number, y: number, wide: number, tall: number, pixels: [number, number], draw: (g: CanvasRenderingContext2D) => void, side = 1) => {
        const c = document.createElement('canvas'); [c.width, c.height] = pixels; draw(c.getContext('2d')!);
        const m = mat('#ffffff', 1), t = new THREE.CanvasTexture(c), CLEAR = 0.05, CELLS = 6; t.encoding = THREE.sRGBEncoding; m.map = t; m.alphaTest = 0.5;
        const g = new THREE.PlaneGeometry(wide, tall, CELLS, CELLS), at = g.getAttribute('position'), uv = g.getAttribute('uv'), z0 = surface(x, y);
        for (let i = 0; i < at.count; i++) { at.setZ(i, surface(x + at.getX(i), y + at.getY(i)) - z0); if (side < 0) uv.setX(i, 1 - uv.getX(i)); }
        g.computeVertexNormals(); g.scale(1, 1 / HALF, 1);
        const o = onHead(g, m, [x, y, z0 + CLEAR], [1, HALF, 1]); o.castShadow = false; return o;
      };
      const INK = '#1d1114', IRIS = ['#123a5c', '#2f86b8', '#8fe0ea'], path = (g: CanvasRenderingContext2D, d: string, color: string, width = 0) => { const p = new Path2D(d); if (d.endsWith('Z')) { g.fillStyle = color; g.fill(p); } if (width) { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } };
      // Drawn with the outer corner on the right, then flipped for his other eye
      const eye = (side: number) => (g: CanvasRenderingContext2D) => {
        const white = 'M12 66Q34 32 78 32Q110 38 117 62Q104 98 66 101Q28 97 12 66Z', dot = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
        path(g, white, '#f4f1f3'); g.save(); g.clip(new Path2D(white));
        const shade = g.createLinearGradient(0, 30, 0, 102); IRIS.forEach((color, i) => shade.addColorStop(i / 2, color));
        dot(63, 66, 27, 37, INK); dot(63, 67, 23, 33, shade); dot(63, 64, 10, 16, '#0b1620'); path(g, 'M10 58Q40 30 80 32Q112 38 120 60', '#1d111455', 20);
        dot(63 - side * 11, 50, 8, 9, '#ffffff'); dot(63 + side * 9, 84, 4, 5, '#d8fbff'); g.restore();
        path(g, 'M8 68Q32 28 78 27Q110 32 122 54Q112 44 78 40Q38 40 8 68Z', INK, 3); path(g, 'M52 103Q92 102 112 76', INK, 4);
      };
      const HAIR = '#2b1a18';
      for (const s of [1, -1]) patch(s * 1.45, 7.12, 1.8, 0.55, [128, 40], g => path(g, 'M6 32Q50 12 124 12Q70 20 10 38Z', HAIR, 5), s);
      patch(0, 2.95, 1.5, 0.42, [128, 36], g => { path(g, 'M22 13Q64 20 106 13', '#6e342c', 5); path(g, 'M50 29Q64 32 78 29', '#a8694f', 4); });
      return [1, -1].map(s => patch(s * 1.42, 5.8, 2.1, 1.85, [128, 128], eye(s), s));
    };
    const eyes = PS2 ? jrpgFace() : roundFace();
    // Hair: one sculpted shell that follows the skull. Short at the sides and back, side-parted, with a swept-up front.
    const SKULL = { y: 5.7, z: 0.5, rx: 3.35, ry: 4.5, rz: 3.75 }, HAIR_ROWS = 56, HAIR_COLS = 200;
    /** Height of the hairline, moving round from the middle of the forehead (0) past the temple, sideburn and ear to the nape (half a turn). */
    const HAIRLINE = [[0, 8.35], [0.45, 8.5], [0.78, 8.2], [0.95, 7.1], [1.06, 5.5], [1.12, 5.15], [1.28, 5.15], [1.36, 6.3], [1.5, 6.75], [1.72, 6.6], [1.88, 5.1], [2.1, 3.8], [2.6, 2.9], [3.15, 2.7]];
    const PART_X = 1.7;
    const hairShell = (flat: boolean) => tube(HAIR_ROWS, HAIR_COLS, (i, a) => {
      const fromFront = Math.abs(Math.atan2(Math.cos(a), Math.sin(a))), low = Math.asin(clamp((along(HAIRLINE, fromFront) - SKULL.y) / SKULL.ry, -1, 1));
      const t = i / HAIR_ROWS, up = lerp(low, Math.PI / 2, t), x = SKULL.rx * Math.cos(up) * Math.cos(a), y = SKULL.ry * Math.sin(up), z = SKULL.rz * Math.cos(up) * Math.sin(a);
      const nx = x / SKULL.rx ** 2, ny = y / SKULL.ry ** 2, nz = z / SKULL.rz ** 2, len = Math.hypot(nx, ny, nz);
      const crown = smooth(2.2, 3.7, y), edge = 0.25 + 0.75 * smooth(0, 0.1, t);
      let thick = 0.2, sweep = 0;
      if (!flat) {
        const front = smooth(-1, 2.6, z), part = Math.exp(-(((x - PART_X) / 0.22) ** 2)) * smooth(-1.6, 0.4, z);
        // Locks run back from the forehead, leaning away from the part; at the sides they are finer and combed down
        const across = x + 0.32 * z + 0.25 * Math.sin(z * 1.1), locks = 0.1 * Math.abs(Math.sin(across * 2.3)) + 0.05 * Math.sin(across * 7.5 + z * 0.6), fine = 0.025 * Math.sin(a * 46 + y * 1.3);
        thick = lerp(0.24 + fine, 0.72 + 0.75 * front * (1 - smooth(PART_X - 1.6, PART_X + 0.4, x)) + locks * 1.5, crown) - 0.5 * part * crown;
        sweep = 0.45 * crown * front;
      }
      const d = (Math.max(0.1, thick) * edge) / len;
      return { x: x + nx * d - sweep * 0.8, y: SKULL.y + y + ny * d, z: SKULL.z + z + nz * d - sweep * 0.3 };
    });
    const [hair, hairUnderHat] = [false, true].map(flat => onHead(hairShell(flat), hairMat, [0, 0, 0], [1, 1, 1]));

    // ---------- Clothes, rebuilt when a choice changes ----------
    const TEX = 1024, TEX_TALL = 2048;
    const PALE: Record<FabricId, string> = { raw: '#a6c3e2', washed: '#e8f0f6', chino: '#ead9bb', wool: '#8f8b94', cargo: '#a5a68a', gym: '#8b8d98' };
    /** The chosen pants cloth in its chosen colour. Denim keeps its copper thread; other cloths have thread to match. */
    const pantsFabric = () => {
      const base = FABRICS[S.fabric], color = colorOf(S.fabric), to = shiftFrom(base.color, color), denim = S.fabric === 'raw' || S.fabric === 'washed';
      const slick = S.fabric === 'cargo' && materialOf('cargo') === 'nylon' ? { rough: 0.45, drape: 0.9, crinkle: 0.6, crease: 0.25, fade: 0.1, stiff: 0.07 } : {};
      return { ...base, ...slick, color, stitch: denim ? base.stitch : to(base.stitch), pale: to(PALE[S.fabric]) };
    };
    /** The artwork is laid out for full-length legs. On shorts, everything near the waist and hem keeps its real size. */
    const FULL_LEG = 40; // inches from hem to waist that the artwork is laid out for
    const shrunk = () => { if (!S.cut.short) return 1; const f = fit(S.cut, S.shoe); return Math.max(1, Math.round((FULL_LEG / (f.waistY - f.hemY)) * 10) / 10); };
    const onLeg = (v: number, by = shrunk()) => v < 0.1 ? v * by : Math.max(Math.min(v, 0.1 * by), 1 - (1 - v) * by);
    const grains = new Map<string, HTMLCanvasElement>(); // drawn once, then shared by every color
    const fabricTexture = (id: FabricId) => {
      const f = pantsFabric(), c = document.createElement('canvas'); c.width = TEX; c.height = TEX_TALL;
      const g = c.getContext('2d')!, X = (u: number) => u * TEX;
      // The texture wraps once round a leg: u=0 outer seam, .25 front, .5 inner seam, .75 back. v=0 is the hem.
      const by = shrunk(), Y = (v: number) => (1 - onLeg(v, by)) * TEX_TALL;
      g.fillStyle = f.color; g.fillRect(0, 0, TEX, TEX_TALL);
      const GRAIN = 60000; // enough flecks to break up flat colour without reading as noise
      const strength = id === 'chino' ? 0.035 : 0.055;
      const tallGrain = id === 'wool' ? 2 : 4, grainKey = `${strength} ${tallGrain}`; let grain = grains.get(grainKey);
      if (!grain) {
        grain = document.createElement('canvas'); grain.width = TEX; grain.height = TEX_TALL; grains.set(grainKey, grain); const d = grain.getContext('2d')!;
        for (let i = 0; i < GRAIN; i++) { d.fillStyle = i % 2 ? `rgba(255,255,255,${strength})` : `rgba(0,0,0,${strength})`; d.fillRect(Math.random() * TEX, Math.random() * TEX_TALL, 1, tallGrain); }
      }
      g.drawImage(grain, 0, 0);
      if (f.gym) {
        if (materialOf(id) === 'mesh') { const HOLE = 8; g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 0; y < TEX_TALL; y += HOLE) for (let x = (y / HOLE) % 2 ? HOLE / 2 : 0; x < TEX; x += HOLE) g.fillRect(x, y, 3, 3.5); }
        // A contrast stripe down each side, and a matching edge round the hem
        const [red, green, blue] = rgb(f.color), stripe = red + green + blue > 480 ? '#26262c' : '#efece4', WIDE = 0.034, inch = TEX_TALL / (fit(S.cut, S.shoe).waistY - fit(S.cut, S.shoe).hemY);
        g.fillStyle = stripe; g.fillRect(0, 0, X(WIDE), TEX_TALL); g.fillRect(X(1 - WIDE), 0, X(WIDE), TEX_TALL); g.fillRect(0, TEX_TALL - 0.55 * inch, TEX, 0.55 * inch);
        return c;
      }
      if (id === 'cargo') { const CHECK = 16; g.fillStyle = 'rgba(0,0,0,.1)'; for (let x = 0; x < TEX; x += CHECK) g.fillRect(x, 0, 1.5, TEX_TALL); for (let y = 0; y < TEX_TALL; y += CHECK) g.fillRect(0, y, TEX, 1.5); } // ripstop: a fine grid of stronger thread
      g.strokeStyle = f.stitch; g.lineWidth = 2.5;
      const line = (pts: number[][], dash: number[] = []) => { g.setLineDash(dash); g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))); g.stroke(); };
      const STITCH = [9, 4];
      line([[0.012, 0], [0.012, 1]], STITCH); line([[0.52, 0], [0.52, 0.7]], STITCH);
      if (id !== 'wool') line([[0, 0.022], [1, 0.022]], STITCH);
      line([[0.03, 0.83], [0.09, 0.87], [0.13, 0.96]], STITCH);
      if (id !== 'wool') line([[0.8, 0.9], [0.8, 0.79], [0.855, 0.765], [0.91, 0.79], [0.91, 0.9], [0.8, 0.9]], STITCH);
      if (id === 'raw' || id === 'washed') for (const [u, v] of [[0.128, 0.945], [0.036, 0.838]]) {
        const RIVET = 8; // pixels, about a third of an inch across
        for (const [size, color] of [[RIVET, '#6b3a1c'], [RIVET - 1.5, '#c98552'], [RIVET * 0.4, '#f0c096']] as const) { g.fillStyle = color; g.beginPath(); g.arc(X(u), Y(v), size, 0, Math.PI * 2); g.fill(); }
      }
      return c;
    };
    const textures = new Map<string, ReturnType<typeof fabricTexture>>();

    // ---------- Whiskers and honeycombs ----------
    // Sized from photos of worn-in raw denim: thin pale lines about a quarter inch wide, uneven in length, sweeping
    // from the outer hip in towards the crotch, with small branches between. Behind the knee they cross into a net.
    const sheet = (shrink = 1) => { const c = document.createElement('canvas'); c.width = TEX / shrink; c.height = TEX_TALL / shrink; return c; };
    // Lines are drawn small and enlarged, which blurs their edges the way real fades blur.
    const DRAW_SHRINK = 4, BLUR_SHRINK = 9;
    const paleLines = sheet(DRAW_SHRINK), darkLines = sheet(DRAW_SHRINK), raised = sheet(DRAW_SHRINK), areas = sheet(DRAW_SHRINK), blurred = sheet(BLUR_SHRINK), mix = sheet();
    /** Diagonal flecks cut out of the fades, so blue yarn shows through as it does in worn twill. */
    const twill = sheet(); {
      const t = twill.getContext('2d')!, FLECKS = 150000;
      t.strokeStyle = '#000'; t.lineWidth = 1.1; t.beginPath();
      for (let i = 0; i < FLECKS; i++) { const x = Math.random() * TEX, y = Math.random() * TEX_TALL; t.moveTo(x, y); t.lineTo(x + 2, y - 5); }
      t.globalAlpha = 0.5; t.stroke();
    }
    const soften = (from: HTMLCanvasElement, to: CanvasRenderingContext2D, grain: boolean) => {
      const b = blurred.getContext('2d')!, m = mix.getContext('2d')!;
      b.clearRect(0, 0, blurred.width, blurred.height); b.drawImage(from, 0, 0, blurred.width, blurred.height);
      m.clearRect(0, 0, TEX, TEX_TALL); m.imageSmoothingQuality = 'high'; m.drawImage(blurred, 0, 0, TEX, TEX_TALL);
      if (grain) { m.globalCompositeOperation = 'destination-out'; m.drawImage(twill, 0, 0); m.globalCompositeOperation = 'source-over'; }
      to.drawImage(mix, 0, 0);
    };
    // The legs share every fade, but the fly is only on the left and the coin pocket only on the right, so each has its own sheets.
    const sides = [0, 1].map(() => {
      const color = sheet(), relief = sheet(), colorMap = new THREE.CanvasTexture(color), reliefMap = new THREE.CanvasTexture(relief);
      colorMap.encoding = THREE.sRGBEncoding; colorMap.anisotropy = reliefMap.anisotropy = 8;
      return { color, relief, colorMap, reliefMap };
    });
    const [{ color: colorSheet, relief: reliefSheet }] = sides;
    /** One whisker. Heights are inches above the crotch; outer and inner are fractions of the way from centre seam to side seam. */
    type Whisker = [outer: number, outerH: number, inner: number, innerH: number, bow: number, width: number, strength: number];
    const WHISKERS: Whisker[] = [
      [0.95, 6.1, 0.42, 3.5, 0.25, 0.2, 0.5], [0.98, 5, 0.27, 2.5, 0.35, 0.28, 0.85], [0.97, 3.9, 0.36, 2.0, 0.3, 0.24, 0.7],
      [0.99, 2.9, 0.2, 1.1, 0.4, 0.32, 1], [0.96, 1.7, 0.3, 0.55, 0.3, 0.26, 0.8], [0.98, 0.6, 0.24, -0.1, 0.25, 0.3, 0.9],
      [0.9, -0.8, 0.34, -0.7, 0.15, 0.24, 0.6], [0.93, -2.1, 0.3, -1.3, 0, 0.26, 0.55], [0.82, -3.5, 0.38, -2.2, -0.1, 0.22, 0.35],
      // Short branches
      [0.9, 4.5, 0.6, 3.1, 0.1, 0.15, 0.55], [0.8, 2.9, 0.5, 2.1, 0.1, 0.14, 0.5], [0.95, 2.2, 0.66, 1.9, -0.1, 0.15, 0.6],
      [0.72, 0.95, 0.45, 0.25, 0.1, 0.14, 0.5], [0.94, -0.1, 0.62, 0.35, 0, 0.15, 0.5], [0.7, -1.5, 0.42, -0.95, 0, 0.14, 0.4],
    ];
    /** Faded yarn keeps a little of the fabric's own colour. */
    /** Where legs rub, sit and bend: [angle round the leg (.5 = front, 1.5 = back, in half turns), height, half-width, half-height, strength]. */
    const RUBBED: number[][] = [
      [0.5, 26.5, 0.8, 7.5, 0.62], [0.46, 28.5, 0.6, 4, 0.25], // front of thigh
      [0.5, 20, 0.85, 6, 0.42], [0.46, 20.6, 0.6, 3.6, 0.22], [0.55, 18, 0.55, 3.2, 0.24], // knee
      [0.5, 11.5, 0.5, 6, 0.3], // shin
      [0.3, 33, 0.75, 3.6, 0.42], // hip, underneath the whiskers
      [1.5, 33, 0.75, 3.4, 0.6], [1.5, 27, 0.6, 5, 0.25], // seat and back of thigh
      [1.5, 19, 0.85, 4, 0.34], [1.5, 11, 0.5, 5, 0.25], // behind the knee, calf
    ];
    const frontSpot = (f: ReturnType<typeof fit>, toY: (h: number) => number, x: number, h: number) => { const s = f.section(h); return [(Math.acos(clamp((x - s.cx) / s.rx, -1, 1)) / (Math.PI * 2)) * TEX, toY(h)]; };
    /** Two pleats a side, as inches from the centre seam: [at the waistband, where it ends, height it ends above the crotch]. The first runs into the pressed crease. */
    const CREASE_TOP = -4;
    const pleatsFor = (f: ReturnType<typeof fit>) => [[2.7, f.section(f.crotchY + CREASE_TOP).cx, CREASE_TOP], [4.35, 5.5, 3.5]];
    /** Where the thigh pockets sit: top and bottom height, middle and half-width as angles round the leg from the outer seam. */
    const cargoPocket = (c: Cut, f: ReturnType<typeof fit>) => { const inseam = f.crotchY - f.hemY, top = f.crotchY + (c.short ? Math.max(0, 6.8 - inseam) * 0.9 - 0.2 : -2.4); return { top, low: Math.max(top - (c.short ? 5.4 : 7.6), f.hemY + 0.9 + (f.cuffed ? TURN_UP : 0)), mid: -0.06, half: 0.66 }; };
    let fadesShown = '', fadesFresh = false;
    /** Paints the pants. In steps, it returns false while there is more to do, and leaves showing the result to showFades. */
    const paintFades = (id: FabricId, f: ReturnType<typeof fit>, inSteps = false) => {
      const fabric = pantsFabric(), wanted = JSON.stringify([id, fabric.color, materialOf(id), S.cut, S.shoe, S.wear]); if (wanted === fadesShown) return true; fadesShown = wanted;
      const textureKey = id + fabric.color + shrunk() + ((id === 'cargo' || id === 'gym') && materialOf(id)) + (id === 'gym' && (f.waistY - f.hemY).toFixed(1)), KEEP_TEXTURES = 6, g = colorSheet.getContext('2d')!, k = reliefSheet.getContext('2d')!;
      if (!textures.has(textureKey)) { if (textures.size >= KEEP_TEXTURES) textures.clear(); textures.set(textureKey, fabricTexture(id)); if (inSteps) { fadesShown = ''; return false; } }
      g.drawImage(textures.get(textureKey)!, 0, 0);
      k.fillStyle = '#808080'; k.fillRect(0, 0, TEX, TEX_TALL);
      const [pale, dark, lift, area] = [paleLines, darkLines, raised, areas].map(c => { const x = c.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(1 / DRAW_SHRINK, 1 / DRAW_SHRINK); return x; });
      const tall = f.waistY - f.hemY, toY = (h: number) => (1 - (h - f.hemY) / tall) * TEX_TALL;
      // Every kind of fade grows from the one wear setting: overall colour first, then rubbed areas, then sharp lines.
      const wash = fabric.fade * smooth(0, 1.1, S.wear), rub = fabric.fade * smooth(0.03, 1, S.wear), lines = fabric.fade * smooth(0.12, 0.85, S.wear);
      const WASH_STRENGTH = 0.13, RUB_STRENGTH = 1.45;
      g.globalAlpha = wash * WASH_STRENGTH; g.fillStyle = fabric.pale; g.fillRect(0, 0, TEX, TEX_TALL); g.globalAlpha = 1;
      bandMat.color.set(fabric.color).lerp(new THREE.Color(fabric.pale), wash * WASH_STRENGTH + rub * 0.12).multiplyScalar(0.86);
      const blob = (a: number, h: number, halfA: number, halfH: number, strength: number) => {
        const glow = area.createRadialGradient(0, 0, 0, 0, 0, 1);
        glow.addColorStop(0, fabric.pale); glow.addColorStop(0.5, fabric.pale + '90'); glow.addColorStop(1, fabric.pale + '00');
        area.save(); area.translate((a / 2) * TEX, toY(h)); area.scale((halfA / (Math.PI * 2)) * TEX * 1.25, (halfH / tall) * TEX_TALL);
        area.globalAlpha = clamp(strength); area.fillStyle = glow; area.fillRect(-1, -1, 2, 2); area.restore();
      };
      for (const [a, h, halfA, halfH, strength] of RUBBED) blob(a, h, halfA, halfH, strength * rub * RUB_STRENGTH);
      const HEM_WEAR = 7; // patches round the hem, strongest at the heel where it drags
      for (let i = 0; i <= HEM_WEAR; i++) blob((i / HEM_WEAR) * 2, f.hemY + 0.2, 0.6, 1, rub * (i === 5 ? 0.9 : 0.5));
      /** Fills a soft-edged sliver, pointed at both ends, along a path given as [angle round the leg, height]. */
      const SOFT_LAYERS = 5, POINTS_ALONG = 22;
      const sliver = (path: (t: number) => number[], width: number, light: number, relief: number) => {
        const PIXELS_PER_INCH = 44, spots = Array.from({ length: POINTS_ALONG + 1 }, (_, i) => {
          const t = i / POINTS_ALONG, at = (v: number) => { const [a, h] = path(v); return [(a / (Math.PI * 2)) * TEX, toY(h)]; }, [x, y] = at(t), [x1, y1] = at(t + 0.01), [x0, y0] = at(t - 0.01), run = Math.hypot(x1 - x0, y1 - y0) || 1;
          const w = width * Math.pow(Math.sin(Math.PI * clamp(t, 0.001, 0.999)), 0.7) * (1 + 0.18 * Math.sin(t * 11 + width * 40)) * PIXELS_PER_INCH;
          return [x, y, (-(y1 - y0) / run) * w, ((x1 - x0) / run) * w];
        });
        const draw = (ctx: CanvasRenderingContext2D, color: string, alpha: number, drop: number) => {
          const down = (drop / tall) * TEX_TALL; ctx.fillStyle = color; ctx.globalAlpha = alpha / SOFT_LAYERS;
          for (let l = 1; l <= SOFT_LAYERS; l++) {
            const k = l / SOFT_LAYERS; ctx.beginPath();
            spots.forEach(([x, y, nx, ny], i) => i ? ctx.lineTo(x + nx * k, y + down + ny * k) : ctx.moveTo(x + nx * k, y + down + ny * k));
            for (let i = POINTS_ALONG; i >= 0; i--) { const [x, y, nx, ny] = spots[i]; ctx.lineTo(x - nx * k, y + down - ny * k); }
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        };
        if (light > 0.02) { draw(dark, '#0c1230', light * 0.5, width * 1.9); draw(pale, fabric.pale, light, 0); }
        draw(lift, '#ffffff', relief, 0);
      };
      for (const [o, oh, i, ih, bow, width, strength] of WHISKERS) sliver(t => {
        const h = f.crotchY + lerp(oh, ih, t) - bow * Math.sin(Math.PI * t) + 0.07 * Math.sin(t * 9 + oh * 3), s = f.section(h);
        return [Math.acos(clamp((lerp(o, i * 0.6, t) * (s.cx + s.rx) - s.cx) / s.rx, -1, 1)), h];
      }, width * 0.62 + 0.06, 1.25 * lines * strength, fabric.crease * strength * lerp(0.15, 1, lines));
      const NET_ROWS = 4, NET_PITCH = 1.5, NET_SPREAD = 1.15;
      for (let row = -NET_ROWS; row <= NET_ROWS; row++) for (const dir of [1, -1]) {
        const strength = Math.exp(-(row * row) / 9) * (row % 2 ? 0.7 : 1), jitter = 0.25 * Math.sin(row * 5 + dir);
        sliver(t => [Math.PI * 1.5 + dir * lerp(-NET_SPREAD, NET_SPREAD, t), KNEE_Y - 0.5 + row * NET_PITCH + jitter + lerp(-1.5, 1.5, t) + 0.3 * Math.sin(t * 8 + row)], 0.17, 1.05 * lines * strength, fabric.crease * strength * lerp(0.1, 0.8, lines));
      }
      // Seams wear in dashes, because the thick layers underneath ripple: side seam, inner seam, hem edge and back pockets.
      const dashes = (from: number[], to: number[], count: number, width: number, strength: number) => {
        for (let i = 0; i < count; i++) {
          const a0 = (i + 0.1) / count, a1 = (i + 0.95) / count, wobble = 0.65 + 0.35 * Math.sin(i * 2.7);
          sliver(t => { const q = lerp(a0, a1, t); return [lerp(from[0], to[0], q), lerp(from[1], to[1], q)]; }, width, strength * wobble * lines, 0.35 * wobble * lines);
        }
      };
      const SEAM_DASHES = 46, ROPE_TWISTS = 26, turn2 = Math.PI * 2;
      for (const a of [0.16, turn2 - 0.12, Math.PI + 0.2]) dashes([a, f.hemY], [a, f.waistY - 2], SEAM_DASHES, 0.15, 0.4);
      for (let i = 0; i < ROPE_TWISTS; i++) { const a = ((i + 0.2) / ROPE_TWISTS) * turn2; sliver(t => [a + t * 0.2, f.hemY + 0.05 + t * 0.85], 0.16, 0.7 * lines, 0.8 * lines); }
      const POCKET = [[0.8, 0.9], [0.8, 0.79], [0.855, 0.765], [0.91, 0.79], [0.91, 0.9], [0.8, 0.9]].map(([u, v]) => [u * turn2, f.hemY + onLeg(v) * tall]); // matches the pocket stitching
      if (id !== 'wool' && !fabric.gym) for (let i = 1; i < POCKET.length; i++) dashes(POCKET[i - 1], POCKET[i], 4, 0.12, 0.6);
      soften(areas, g, true); soften(darkLines, g, false); soften(paleLines, g, true); soften(raised, k, false);
      const right = sides[1].color.getContext('2d')!;
      if (fabric.pleats) {
        const PLEAT_STEPS = 24;
        const fold = (path: (t: number) => number[], shade: (t: number) => number) => {
          for (let i = 0; i < PLEAT_STEPS; i++) {
            const [x0, y0] = path(i / PLEAT_STEPS), [x1, y1] = path((i + 1) / PLEAT_STEPS), depth = shade(i / PLEAT_STEPS);
            for (const [ctx, color, shift, width, alpha] of [[g, '#15131a', -3, 6, 0.36], [g, '#ffffff', 3, 4, 0.12], [k, '#000000', -4, 7, 0.8], [k, '#ffffff', 3, 7, 0.8]] as const) {
              ctx.globalAlpha = alpha * depth; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x0 + shift, y0); ctx.lineTo(x1 + shift, y1); ctx.stroke();
            }
          }
          g.globalAlpha = k.globalAlpha = 1;
        };
        for (const [from, to, end] of pleatsFor(f)) fold(t => frontSpot(f, toY, lerp(from, to, t), lerp(f.waistY - 1.3, f.crotchY + end, t)), t => end > 0 ? 1 - t : lerp(1, 0.4, smooth(0, 0.7, t)));
        const pressedLine = (u: number, top: number) => fold(t => [u * TEX, toY(lerp(top, f.hemY, t))], () => 0.4);
        pressedLine(0.25, f.crotchY + CREASE_TOP); pressedLine(0.75, f.crotchY + CREASE_TOP);
      }
      if (fabric.pockets) {
        const { top, low, mid, half } = cargoPocket(S.cut, f), dark2 = `rgba(${rgb(fabric.color).map(v => Math.round(v * 0.35))},.75)`, at = (a: number, h: number) => [((mid + a) / turn2) * TEX, toY(h)];
        for (const shift of [0, TEX]) {
          const shape = (ctx: CanvasRenderingContext2D, pts: number[][], stroke: string, width: number, fill = '', dash: number[] = []) => {
            ctx.setLineDash(dash); ctx.beginPath(); pts.forEach(([a, h], i) => { const [x, y] = at(a, h); if (i) ctx.lineTo(x + shift, y); else ctx.moveTo(x + shift, y); }); ctx.closePath();
            if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
          };
          const FLAP = Math.min(2.1, (top - low) * 0.42), inset = 0.045, bag = [[-half, top], [half, top], [half, low + 0.5], [half - 0.1, low], [-half + 0.1, low], [-half, low + 0.5]], flap = [[-half - 0.03, top + 0.25], [half + 0.03, top + 0.25], [half + 0.03, top - FLAP + 0.4], [half - 0.1, top - FLAP], [-half + 0.1, top - FLAP], [-half - 0.03, top - FLAP + 0.4]];
          const inner = (pts: number[][], by: number) => pts.map(([a, h]) => [a - Math.sign(a) * by, h + (h > (pts[0][1] + pts[3][1]) / 2 ? -by * 4 : by * 4)]);
          shape(g, bag, dark2, 9); shape(k, bag, '#000', 8, 'rgba(255,255,255,.25)'); shape(g, inner(bag, inset), fabric.stitch, 2.5, '', [9, 4]);
          for (const a of [-0.13, 0.13]) { shape(g, [[a, top - FLAP], [a, low + 0.2]], dark2, 5); shape(k, [[a, top - FLAP], [a, low + 0.2]], '#000', 7); } // box pleat, so the pocket can swell
          shape(g, flap, dark2, 10, fabric.color); shape(k, flap, '#000', 9, 'rgba(255,255,255,.55)'); shape(g, inner(flap, inset), fabric.stitch, 2.5, '', [9, 4]);
          for (const a of [-half + 0.2, half - 0.2]) { const [x, y] = at(a, top - FLAP + 0.65); for (const [ctx, color] of [[g, dark2], [k, '#fff']] as const) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x + shift, y, 10, 13, 0, 0, turn2); ctx.fill(); } }
        }
        // A second layer of cloth over the knee
        for (const h of [KNEE_Y + 4.2, KNEE_Y - 4]) if (h > f.hemY + 2) { g.strokeStyle = dark2; g.lineWidth = 3; k.strokeStyle = '#000'; k.lineWidth = 5; for (const ctx of [g, k]) { ctx.beginPath(); ctx.moveTo(0.02 * TEX, toY(h)); ctx.quadraticCurveTo(0.25 * TEX, toY(h + 0.5), 0.5 * TEX, toY(h)); ctx.stroke(); } }
      }
      if (f.cinched) { const GATHERS = 30; for (let i = 0; i < GATHERS; i++) { const x = ((i + 0.3 * Math.sin(i * 5)) / GATHERS) * TEX; for (const [ctx, color, width] of [[g, 'rgba(0,0,0,.25)', 7], [k, 'rgba(0,0,0,.8)', 9]] as const) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x, TEX_TALL); ctx.lineTo(x + 6, toY(f.hemY + 1.4 + 0.6 * Math.sin(i * 3))); ctx.stroke(); } } }
      if (f.cuffed) {
        // The cuff shows the inside of the cloth. Raw and washed denim are pale there, and raw denim has a red-lined woven edge at the side seam.
        const denim = id === 'raw' || id === 'washed', top = toY(f.hemY + TURN_UP), inch = TEX_TALL / tall, low = TEX_TALL - top;
        g.globalAlpha = denim ? 0.82 : 0.35; g.fillStyle = denim ? '#' + new THREE.Color(fabric.color).lerp(new THREE.Color(fabric.pale), 0.5).getHexString() : fabric.pale; g.fillRect(0, top, TEX, low);
        g.globalAlpha = 1; const shadow = g.createLinearGradient(0, top - 0.45 * inch, 0, top); shadow.addColorStop(0, 'rgba(8,10,24,0)'); shadow.addColorStop(1, 'rgba(8,10,24,.6)'); g.fillStyle = shadow; g.fillRect(0, top - 0.45 * inch, TEX, 0.45 * inch);
        k.fillStyle = 'rgba(255,255,255,.3)'; k.fillRect(0, top, TEX, low); k.fillStyle = 'rgba(0,0,0,.8)'; k.fillRect(0, top - 5, TEX, 5);
        if (id === 'raw') for (const [at, wide, color] of [[0, 0.32, '#e9e6de'], [0.16, 0.07, '#b3262b']] as const) for (const s of [0, 1]) { const w = (wide / 9) * TEX * 0.5, x = (at / 9) * TEX * 0.5; g.fillStyle = color; g.fillRect(s ? TEX - x - w : x, top, w, low); }
        g.strokeStyle = denim ? fabric.stitch : 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.setLineDash([9, 4]); g.beginPath(); g.moveTo(0, top + 0.4 * inch); g.lineTo(TEX, top + 0.4 * inch); g.stroke(); g.setLineDash([]);
      }
      right.drawImage(colorSheet, 0, 0); sides[1].relief.getContext('2d')!.drawImage(reliefSheet, 0, 0);

      /** Canvas position of a spot on the front, given inches from the centre seam and height. */
      const spot = (x: number, h: number) => frontSpot(f, toY, x, h);
      const trace = (ctx: CanvasRenderingContext2D, pts: number[][], color: string, width: number, dash: number[] = []) => {
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.beginPath();
        pts.forEach(([x, h], i) => { const [px, py] = spot(x, h); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        ctx.stroke(); ctx.setLineDash([]);
      };
      if (!fabric.gym) {
      // Fly: straight down from the waistband, then curving in to the centre seam like a J.
      const FLY_WIDTH = 1.65, FLY_BEND = f.crotchY + 3.9, FLY_END = f.crotchY + 2.1, FLY_STEPS = 16, STITCH = [9, 4];
      const flyLine = (inset: number) => {
        const w = FLY_WIDTH - inset, pts = [[w, f.waistY - 1.3]];
        for (let i = 0; i <= FLY_STEPS; i++) { const t = (i / FLY_STEPS) * (Math.PI / 2); pts.push([0.08 + (w - 0.08) * Math.cos(t), FLY_BEND - (FLY_BEND - FLY_END - inset) * Math.sin(t)]); }
        return pts;
      };
      const flap = (ctx: CanvasRenderingContext2D, fill: string) => {
        ctx.fillStyle = fill; ctx.beginPath();
        [...flyLine(-0.12), [0.02, FLY_END], [0.02, f.waistY - 1.3]].forEach(([x, h], i) => { const [px, py] = spot(x, h); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        ctx.fill();
      };
      flap(k, 'rgba(255,255,255,.28)'); // the fly is a second layer of cloth, so it stands slightly proud
      const edge = [[0.05, f.waistY - 1.3], [0.05, FLY_END]], seam = [[0.14, FLY_END], [0.14, f.crotchY + 0.2]];
      trace(g, edge, `rgba(${rgb(fabric.color).map(v => Math.round(v * 0.4))},.6)`, 7); // shadow under the flap
      for (const inset of [0, 0.22]) trace(g, flyLine(inset), fabric.stitch, 3, STITCH);
      trace(g, seam, fabric.stitch, 3, STITCH);
      trace(g, [[0.1, FLY_END + 0.1], [0.62, FLY_END + 0.32]], fabric.stitch, 7); // reinforcing bar where the fly ends
      if (id === 'raw' || id === 'washed') for (const drop of [0, 0.22]) {
        const y = f.waistY - 3.2 - drop, side = f.section(y), outer = side.cx + side.rx;
        trace(right, [[outer * 0.72, y], [outer * 0.985, y + 0.15]], fabric.stitch, 3, STITCH);
      }
      }
      fadesFresh = true; return !inSteps;
    };
    const showFades = () => { if (fadesFresh) for (const s of sides) s.colorMap.needsUpdate = s.reliefMap.needsUpdate = true; fadesFresh = false; };
    const RELIEF_INCHES = 0.1;
    const legMats = sides.map(side => { const m = mat('#ffffff'); m.vertexColors = true; m.map = side.colorMap; m.bumpMap = side.reliefMap; m.bumpScale = RELIEF_INCHES; return m; });
    const bandMat = mat('#ffffff');
    const ghostMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthTest: false, depthWrite: false,
      // Draw each pixel once, so overlapping parts of the pinned pair don't add up.
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });

    /** Height of the top of the shoe, moving forward from the ankle to the toe. */
    /** Outer rings of each shoe as the cloth meets it, measured the same way as the shoes themselves. */
    const RUNNER_UPPER: [number, number, number, number][] = [[1.4, 2.9, 2.2, 5.6], [1.9, 2.8, 2.26, 5.5], [2.4, 2.5, 2.2, 5.1], [2.9, 1.95, 2.08, 4.45], [3.4, 1.2, 1.96, 3.6], [3.9, 0.5, 1.84, 2.8], [4.4, 0.05, 1.74, 2.25], [5, -0.1, 1.72, 2.05]];
    const hulls: Partial<Record<ShoeId, ShoeHull>> = {};
    const shoeHull = (shoe: ShoeId): ShoeHull => {
      const known = hulls[shoe]; if (known) return known;
      const CLOTH = 0.16, LACES = 0.3, STEP = 0.15, ACROSS = 20, DEEP = 88, BACK = -3.4, [w, l] = isBoot(shoe) && shoe !== 'chelsea' ? [2.42, 5.92] : [2.27, 5.7];
      const upper: ShoeRing[] = shoe === 'runner' ? [[0, 2.92, 2.5, 5.92], [1.75, 2.92, 2.5, 5.92], ...RUNNER_UPPER.slice(1)] : shoe === 'sneaker' ? [[0, 2.9, 2.25, 5.75], [1.15, 2.9, 2.25, 5.75], [1.3, 2.9, 2.1, 5.5], [1.8, 2.75, 2.12, 5.35], [2.4, 2.3, 2, 4.8], [2.9, 1.5, 1.85, 3.9], [3.5, 0.6, 1.75, 2.9], [4.2, 0, 1.75, 2.25], [4.8, -0.15, 1.8, 2.1]] : [[0, 2.92, w, l], [1.08, 2.92, w, l], ...UPPER_RINGS.slice(1)];
      const rings = upper.map(([y, z, rx, rz]) => [y, z, rx + CLOTH, rz + CLOTH]), at = (k: number, y: number) => along(rings.map(q => [q[0], q[k]]), y), high = rings[rings.length - 1][0], top = new Float32Array(ACROSS * DEEP);
      for (let y = 0; y <= high; y += 0.04) { const mid = at(1, y), wide = at(2, y), long = at(3, y); for (let j = 0; j < DEEP; j++) for (let i = 0; i < ACROSS; i++) { const x = i * STEP, z = BACK + j * STEP; if ((x / wide) ** 2.5 + ((z - mid) / long) ** 2 < 1) top[j * ACROSS + i] = y + CLOTH + (shoe !== 'chelsea' && shoe !== 'loafer' && x < 1.4 && z > 2.3 && z < 5.2 ? LACES : 0); } }
      return hulls[shoe] = { rings: Float32Array.from(rings.flat()), top, step: STEP, across: ACROSS, back: BACK, high, lace: shoe === 'chelsea' || shoe === 'loafer' ? 0 : LACES, bone: 0, x: 0, firm: 0 };
    };
    const PANTS_ROWS = 104, PANTS_COLS = 64, FOLD_HEIGHT = 2.3, FOLD_DEEPEST = 0.8, FOLD_ZONE = 8; // folds above the shoe: how far apart, how deep and how high up the leg at most, in inches
    const PLEAT_DEPTH = 0.34, PLEAT_WIDTH = 1.15, CREASE_WIDTH = 0.13;
    const pantsLeg = (c: Cut, fabric: Fabric, shoe: ShoeId, n: number, folds = true) => {
      const f = fit(c, shoe), stackZone = Math.min(FOLD_ZONE, 2.5 + f.excess), pleats = pleatsFor(f), hull = f.tucked ? null : shoeHull(shoe);
      const shift = new Float32Array(PANTS_COLS * 3);
      if (hull) {
        const edge = new Float32Array(PANTS_COLS * 3), s = f.section(f.hemY), out = [0, 0, 0];
        for (let j = 0; j < PANTS_COLS; j++) { const a = (j / PANTS_COLS) * Math.PI * 2; edge.set([s.cx + Math.cos(a) * s.rx, f.hemY, Math.sin(a) * s.rz], j * 3); if (shoePush(hull, edge[j * 3] - HIP_X, f.hemY, edge[j * 3 + 2], out, true)) shift.set(out, j * 3); }
        hemArch(shift, edge, PANTS_COLS);
      }
      return tube(PANTS_ROWS, PANTS_COLS, (i, a) => {
        const h = lerp(f.hemY, f.waistY, i / PANTS_ROWS), s = f.section(h), side = n * 1.7;
        const ease = Math.max(0, f.radius(h) - along(LEG_RADIUS, h)), below = 1 - smooth(24, 34, h);
        // Spare length piles up in folds above the shoe.
        const pile = Math.min(FOLD_DEEPEST, 0.13 * f.excess * lerp(1, 1.8, smooth(2.5, 5, f.excess))) * (f.cinched ? 0.45 : 1) /* a few spare inches barely show; much more than that piles up */ * (1 - smooth(f.hemY, f.hemY + stackZone, h)), up = h - f.hemY;
        // Each fold slants and fades out part of the way round, deepest at the front where the cloth meets the shoe, so they never close into rings.
        const fades = 0.55 + 0.45 * Math.sin(a * 2 + up * 0.9 + side), front = 0.7 + 0.3 * Math.sin(a);
        let d = pile * Math.sin((up / (FOLD_HEIGHT + 0.12 * up)) * Math.PI * 2 + 1.5 * Math.cos(a + side) + 0.8 * Math.sin(a * 2 + side)) * fades * front;
        // Soft cloth with room in it hangs in long vertical ripples.
        d += ease * fabric.drape * 0.075 * below * Math.cos(a * 5 + side + h * 0.05);
        // Small creases behind the knee and at the hip, plus all-over crinkle for crisp cloth.
        const crease = Math.exp(-((h - KNEE_Y) ** 2) / 14) + 0.8 * Math.exp(-((h - f.crotchY) ** 2) / 9);
        d += 0.09 * crease * Math.sin(h * 2.6 + Math.cos(a) * 3 + side);
        d += 0.05 * fabric.crinkle * below * (Math.sin(h * 1.7 + a * 4 + side) + Math.sin(h * 2.9 - a * 3)) * 0.7;
        // Whiskers: creases that fan out from the crotch across the front of the hip.
        const wx = Math.max(0.2, s.cx + Math.cos(a) * s.rx), wy = h - (f.crotchY - 0.8), fan = Math.atan2(wy, wx), reach = Math.hypot(wx, wy);
        const WHISKERS_PER_RADIAN = 2.7;
        const ridge = Math.pow(0.5 + 0.5 * Math.cos(fan * WHISKERS_PER_RADIAN * Math.PI * 2 + 0.7 * Math.sin(reach * 0.8 + side)), 1.6) - 0.36;
        const whisker = ridge * smooth(0.1, 0.55, Math.sin(a)) * smooth(1.8, 3.4, reach) * (1 - smooth(6, 9, reach)) * smooth(-1.2, -0.8, fan) * (1 - smooth(0.7, 1.05, fan));
        // Honeycombs: crossing creases behind the knee.
        const back = a - Math.PI * 1.5, HONEYCOMB_PITCH = 2.7;
        const comb = Math.max(Math.cos(h * HONEYCOMB_PITCH + back * 2.4), Math.cos(h * HONEYCOMB_PITCH - back * 2.4)) - 0.4;
        const honeycomb = comb * smooth(0.15, 0.6, -Math.sin(a)) * Math.exp(-((h - KNEE_Y) ** 2) / 11);
        const snug = 1 / (1 + ease * 0.5); // close-fitting pants crease harder
        // The fine lines are painted on; these shallow ridges only tell the cloth where to start folding.
        d += fabric.crease * snug * (0.13 * whisker + 0.09 * honeycomb);
        if (fabric.gym) d += 0.4 * (1 - smooth(f.hemY, f.crotchY, h)) + 0.07 * Math.cos(a * 16) * smooth(f.waistY - 5, f.waistY - 1.6, h); // loose at the leg, gathered under the elastic
        let pressed = 0;
        if (fabric.pleats) {
          const ridge2 = (at: number) => Math.exp(-(((a - at) / CREASE_WIDTH) ** 2));
          pressed = 0.24 * (ridge2(Math.PI / 2) * (1 - smooth(26, 28, h)) + ridge2(Math.PI * 1.5) * (1 - smooth(28, 32, h)));
          const x0 = s.cx + Math.cos(a) * s.rx;
          if (Math.sin(a) > 0) for (const [from, to, end] of pleats) {
            const low = f.crotchY + end, t = clamp((h - low) / (f.waistY - 1.5 - low)), past = x0 - lerp(to, from, t);
            // Cloth steps up sharply at the fold, then slopes back down to the next one.
            if (past > 0 && past < PLEAT_WIDTH) pressed += PLEAT_DEPTH * smooth(0, 0.7, t) * (1 - past / PLEAT_WIDTH);
          }
        }
        // Tucked into a snow boot, the last few inches lie flat and move with the shin.
        const free = f.tucked ? smooth(CUFF_TOP_Y - 0.1, CUFF_TOP_Y + 2.5, h) : 1;
        d = (folds ? d + pressed : pressed) * free;
        if (fabric.pockets) { // the pockets stand out like flat boxes
          const { top, low, mid, half } = cargoPocket(c, f), away = Math.abs(Math.atan2(Math.sin(a - mid), Math.cos(a - mid))), DEEP = 0.5;
          d += DEEP * (1 - smooth(half - 0.02, half + 0.14, away)) * smooth(low - 0.3, low + 0.3, h) * (1 - smooth(top, top + 0.7, h));
        }
        // A rolled cuff is two more layers of cloth: it stands out from the leg and barely folds.
        const CUFF_THICK = 0.2, cuffTop = f.hemY + TURN_UP, onCuff = f.cuffed ? 1 - smooth(cuffTop - 0.1, cuffTop + 0.25, h) : 0;
        d = d * (1 - 0.7 * onCuff) + CUFF_THICK * onCuff;
        let x = s.cx + Math.cos(a) * (s.rx + d), y = h, z = Math.sin(a) * (s.rz + d);
        const GAP = 0.12 * (1 - smooth(f.crotchY - 4, f.crotchY - 1, h)); // keeps the two legs from passing through each other
        x = Math.max(GAP, x);
        if (hull) {
          // The dip: the edge rides over or around the shoe, and the cloth above eases back to its own line.
          const j = (Math.round((a / (Math.PI * 2)) * PANTS_COLS) % PANTS_COLS) * 3, [sx, sy, sz] = shift.subarray(j, j + 3), above = h - f.hemY - (f.cuffed ? TURN_UP : 0), EASE_OUT = 12, w = 1 - smooth(0, EASE_OUT, above);
          x += sx * w; y += sy * (1 - smooth(0, Math.max(4, Math.hypot(sx, sy, sz) * 3), above)); z += sz * w;
          const out = [0, 0, 0]; if (shoePush(hull, x - HIP_X, y, z, out)) { x += out[0]; y += out[1]; z += out[2]; }
        }
        const cloth = f.tucked ? 0 : 1 - smooth(9, KNEE_Y, h);
        // Cloth near the centre seam follows the pelvis, so the seam stays shut when one leg moves.
        const seam = smooth(f.crotchY - 3.5, f.crotchY - 0.5, h) * (1 - smooth(0.5, 3.2, x)), w = legWeights(h, n), shin = w[2][1];
        w[1][1] *= 1 - seam; w[0][1] = 1 - w[1][1] - shin;
        w[2][1] = shin * (1 - cloth); w.push(['cloth' + n, shin * cloth]); if (c.short) w[1][0] = 'shorts' + n;
        return { x, y, z, w };
      }, n === 1);
    };
    // Bare legs, torso and boot shafts are only built where clothes leave them showing, so nothing pokes through the cloth.
    const bareLegs = [0, 1].map(() => skin(new THREE.BufferGeometry(), skinMat)), sockMat = mat('#eeeae1', 1), instepMat = mat('#c98f6d', 0.75), socks = [0, 1].map(() => skin(new THREE.BufferGeometry(), sockMat));
    const torso = skin(new THREE.BufferGeometry(), skinMat);
    // ---------- Garments with live wrinkles ----------
    type Geo = InstanceType<typeof THREE.BufferGeometry>;
    type AnyMesh = InstanceType<typeof THREE.Mesh>;
    const FULL_PASSES = 5, LIGHT_PASSES = 3;
    interface PieceLook { cloth: Mat; lining?: Mat; trim?: Mat }
    interface Piece { smooth: Geo; job: ClothJob; trimLook?: { index: number[]; uv: number[] } }
    const solverUrl = (() => {
      try { return URL.createObjectURL(new Blob([`const shoePush=${shoePush.toString()};const hemArch=${hemArch.toString()};const run=(${clothWorker.toString()})((m,move)=>postMessage(m,move));onmessage=e=>run(e.data);`], { type: 'text/javascript' })); } catch { return ''; }
    })();
    /** One garment: its meshes, plus a background worker that wrinkles them. Without worker support it runs on the page itself. */
    const makeGarment = (looks: PieceLook[]) => {
      const add = (m: Mat) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; root.add(o); return o; };
      const meshes = looks.map(l => ({ cloth: add(l.cloth), lining: l.lining && add(l.lining), trim: l.trim && add(l.trim) }));
      let post: ((m: ToCloth, move?: ArrayBuffer[]) => void) | null = null, local = false;
      let version = 0, shownVersion = -1, pieces: Piece[] = [], busy = false, waited = 0, shown = false, spare: Float32Array[] = [], passes = FULL_PASSES, cost = 0, frames = 0;
      const receive = (m: FromCloth) => {
        busy = false;
        if (m.version !== version) return;
        cost = lerp(cost, m.ms, 0.06); frames++;
        pieces.forEach((piece, i) => {
          const data = m.out[i], mesh = meshes[i], n = piece.job.guide.length, extra = (data.length - n * 3) / 2;
          if (shownVersion !== version) {
            const g = new THREE.BufferGeometry();
            ['position', 'normal', 'color'].forEach((k, j) => g.setAttribute(k, new THREE.BufferAttribute(data.slice(n * j, n * (j + 1)), 3)));
            g.setAttribute('uv', piece.smooth.getAttribute('uv')); g.setIndex(piece.smooth.index);
            mesh.cloth.geometry.dispose(); mesh.cloth.geometry = g; if (mesh.lining) mesh.lining.geometry = g;
            if (mesh.trim && piece.trimLook) {
              const t = new THREE.BufferGeometry(), at = n * 3;
              t.setAttribute('position', new THREE.BufferAttribute(data.slice(at, at + extra), 3)); t.setAttribute('normal', new THREE.BufferAttribute(data.slice(at + extra), 3));
              t.setAttribute('uv', new THREE.Float32BufferAttribute(piece.trimLook.uv, 2)); t.setIndex(piece.trimLook.index);
              mesh.trim.geometry.dispose(); mesh.trim.geometry = t;
            }
          } else {
            const copy = (g: Geo, names: string[], from: number, size: number) => names.forEach((k, j) => { const a = g.getAttribute(k) as InstanceType<typeof THREE.BufferAttribute>; (a.array as Float32Array).set(data.subarray(from + size * j, from + size * (j + 1))); a.needsUpdate = true; });
            copy(mesh.cloth.geometry, ['position', 'normal', 'color'], 0, n);
            if (mesh.trim && piece.trimLook) copy(mesh.trim.geometry, ['position', 'normal'], n * 3, extra);
          }
        });
        shownVersion = version; spare = m.out; reveal();
      };
      const reveal = () => meshes.forEach((m, i) => {
        const on = shown && shownVersion >= 0 && i < pieces.length;
        m.cloth.visible = on; if (m.lining) m.lining.visible = on && !S.dark; if (m.trim) m.trim.visible = on && !!pieces[i]?.trimLook;
      });
      const connect = () => {
        if (solverUrl) try {
          const w = new Worker(solverUrl);
          w.onmessage = e => receive(e.data as FromCloth);
          w.onerror = () => { w.terminate(); connectLocal(); };
          post = (m, move = []) => w.postMessage(m, move); return;
        } catch { /* fall through to running here */ }
        connectLocal();
      };
      const connectLocal = () => { local = true; busy = false; const run = clothWorker(receive); post = m => run(m); if (pieces.length) post({ type: 'load', version, jobs: pieces.map(p => p.job) }); };
      return {
        load(next: Piece[]) { pieces = next; version++; frames = 0; if (!post) connect(); post!({ type: 'load', version, jobs: pieces.map(p => p.job) }); },
        materials: looks.flatMap(l => [l.cloth, l.lining, l.trim]).filter((m): m is Mat => !!m),
        show(on: boolean) { shown = on; reveal(); },
        refresh() { reveal(); },
        step(bones: Float32Array, dt: number) {
          waited += dt;
          if (!shown || busy || !post || !pieces.length) return;
          busy = true;
          const dtAll = waited, back = spare; waited = 0; spare = [];
          post({ type: 'step', version, bones, dt: dtAll, passes: S.live && !S.dark ? passes : 0, plain: S.dark, spare: back }, local ? [] : back.map(s => s.buffer as ArrayBuffer));
        },
        /** Slow device: try a rougher solve first. Returns true when even that is too slow. */
        tooSlow() {
          const SETTLE_FRAMES = 90, LIMIT_MS = local ? 9 : 15;
          if (!shown || !S.live || S.dark || frames < SETTLE_FRAMES || cost < LIMIT_MS) return false;
          frames = 0; cost = 0;
          if (passes > LIGHT_PASSES) { passes = LIGHT_PASSES; return false; }
          return true;
        },
        get ms() { return shown ? cost : 0; },
      };
    };
    /** Packs a garment's smooth shape and its set-in folds for the solver. */
    interface Feel { stiff: number; shade?: number; limit: (x: number, y: number, z: number) => { reach: number; inward: number; outward?: number } }
    const makePiece = (smoothG: Geo, setG: Geo, rows: number, cols: number, closed: boolean, feel: Feel, trim?: { trim: Trim; look: { index: number[]; uv: number[] } }): Piece => {
      const arr = (g: Geo, k: string) => (g.getAttribute(k) as InstanceType<typeof THREE.BufferAttribute>).array as Float32Array;
      const guide = arr(smoothG, 'position'), set = arr(setG, 'position'), points = guide.length / 3, F = () => new Float32Array(points);
      const reach = F(), inward = F(), outward = F();
      for (let i = 0; i < points; i++) {
        const l = feel.limit(guide[i * 3], guide[i * 3 + 1], guide[i * 3 + 2]);
        reach[i] = l.reach; inward[i] = l.inward; outward[i] = l.outward ?? 9;
      }
      setG.dispose();
      const FAR_LINK_BOOST = 1.6; // folding links are solved every other pass, so each push counts for more
      return { smooth: smoothG, trimLook: trim?.look, job: {
        rows, cols, closed, tris: Uint32Array.from((smoothG.userData.solved as Uint32Array | undefined) ?? smoothG.index!.array), guide, guideN: arr(smoothG, 'normal'), memory: set.map((v, i) => v - guide[i]),
        boneOf: Uint8Array.from(arr(smoothG, 'skinIndex')), weightOf: arr(smoothG, 'skinWeight'), reach, inward, outward,
        fold: feel.stiff * FAR_LINK_BOOST, recall: 0.8 + feel.stiff * 6, shade: feel.shade ?? 0.5, trim: trim?.trim ?? null,
      } };
    };
    const pants = makeGarment(legMats.map(cloth => ({ cloth })));
    const pantsPiece = (c: Cut, fabric: Fabric, shoe: ShoeId, n: number) => {
      const f = fit(c, shoe);
      const piece = makePiece(pantsLeg(c, fabric, shoe, n, false), pantsLeg(c, fabric, shoe, n), PANTS_ROWS, PANTS_COLS, true, { stiff: fabric.stiff, limit: (x, h) => {
        const ease = Math.max(0, f.radius(h) - along(LEG_RADIUS, h));
        // Sewn places stay put: the waistband, and the centre seam where the two legs join.
        const seam = h > f.crotchY - 3 ? smooth(0.15, 2.2, Math.abs(x)) : 1, waist = 1 - smooth(f.waistY - 3.5, f.waistY - 1.4, h), hem = f.tucked ? smooth(CUFF_TOP_Y, CUFF_TOP_Y + 3, h) : f.cuffed ? lerp(0.12, 1, smooth(f.hemY + TURN_UP, f.hemY + TURN_UP + 2, h)) : lerp(0.35, 1, smooth(f.hemY, f.hemY + 2, h));
        return { reach: Math.min(1.15, 0.38 + ease * 0.45) * seam * waist * hem, inward: Math.min(0.55, 0.16 + ease * 0.5) };
      } });
      if (!f.tucked) piece.job.shoe = { ...shoeHull(shoe), bone: names.indexOf('foot' + n), x: (n ? -1 : 1) * HIP_X, firm: f.cuffed ? TURN_UP : 0 };
      return piece;
    };
    const ghosts = [0, 1].map(() => { const m = skin(new THREE.BufferGeometry(), ghostMat); m.castShadow = m.receiveShadow = false; m.renderOrder = 5; return m; });
    const band = skin(new THREE.BufferGeometry(), bandMat);
    const drawstring = skin(new THREE.BufferGeometry(), mat('#efece4', 0.9));
    /** Two ends of cord hanging from the middle of an elastic waist. */
    const layDrawstring = (f: ReturnType<typeof fit>, show: boolean) => {
      drawstring.visible = show; if (!show) return;
      const N = 18, LENGTHS = [4.2, 3.6], CORD = 0.1, TIP = 0.14, g = tube((N + 3) * 2 - 1, 8, (i, t) => {
        const n = i < N + 3 ? 0 : 1, k = i % (N + 3), q = clamp((k - 1) / N), y = f.waistY - 0.7 - LENGTHS[n] * q, s = f.section(y), x = (n ? -1 : 1) * (0.16 + 0.75 * q ** 0.8), r = k === 0 || k === N + 2 ? 0 : q > 0.88 ? TIP : CORD;
        return { x: x + Math.cos(t) * r, y, z: Math.max(s.rz, f.section(f.waistY - 0.7).rz) + 0.34 + Math.sin(t) * r, w: [['pelvis', 1]] };
      });
      if (planning) return; drawstring.geometry.dispose(); drawstring.geometry = g;
    };
    // ---------- Garment artwork ----------
    // Tops are painted like the jeans: weave, seams, stitching and wear go on a flat sheet, one for colour and one for relief.
    // Positions are given as an angle round the body or arm (a quarter turn is the front) and a height in inches.
    type Ctx = CanvasRenderingContext2D;
    const FRONT = Math.PI / 2, TURN = Math.PI * 2, BACK = Math.PI * 1.5;
    const BODY_SHEET = { w: 2048, h: 1024, low: 30, high: 60 }, COAT_SHEET = { w: 2048, h: 1024, low: 20, high: 60 }, DUSTER_SHEET = { w: 2048, h: 1024, low: 8, high: 60 }, SCARF_SHEET = { w: 256, h: 768, low: 0, high: 1 }, ARM_SHEET = { w: 512, h: 1024, low: 33.5, high: 58.5 };
    type SheetSize = typeof BODY_SHEET;
    /** Repeatable random numbers, so a garment looks the same every time it is painted. */
    const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    type WeaveId = 'waffle' | 'fineknit' | 'jersey' | 'oxford' | 'twill' | 'knit' | 'rib' | 'nylon' | 'leather';
    /** One small repeat of a weave: a colour tile and a relief tile. */
    const weaveTiles = (kind: WeaveId, base: string) => {
      const [w, h] = { waffle: [12, 12], fineknit: [6, 5], jersey: [4, 5], oxford: [6, 6], twill: [8, 8], knit: [10, 9], rib: [14, 9], nylon: [3, 3], leather: [4, 4] }[kind];
      return [base, '#808080'].map((fill, relief) => {
        const c = board(w, h), g = c.getContext('2d')!, fine = kind === 'twill' || kind === 'oxford' ? 0.3 : 1, hi = (relief ? 0.6 : 0.13) * fine, lo = (relief ? 0.6 : 0.2) * fine; // fine weaves shimmer from a distance if they are drawn too strongly
        g.fillStyle = fill; g.fillRect(0, 0, w, h);
        const light = `rgba(255,255,255,${hi})`, dark = `rgba(0,0,0,${lo})`;
        if (kind === 'jersey') { g.fillStyle = `rgba(0,0,0,${lo * 0.3})`; g.fillRect(0, 0, 1, h); }
        if (kind === 'waffle') { g.fillStyle = dark; g.fillRect(3, 3, 9, 9); g.fillStyle = light; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }
        if (kind === 'fineknit') { g.lineWidth = 1.6; g.strokeStyle = `rgba(255,255,255,${hi * 0.5})`; for (const y of [-h, 0, h]) { g.beginPath(); g.moveTo(1, y); g.lineTo(3, y + 3); g.lineTo(5, y); g.stroke(); } }
        if (kind === 'oxford') { g.fillStyle = relief ? light : 'rgba(255,255,255,.16)'; g.fillRect(0, 0, 3, 3); g.fillRect(3, 3, 3, 3); }
        if (kind === 'twill') { g.lineWidth = 2; for (const [style, shift] of [[light, 0], [dark, 4]] as const) { g.strokeStyle = style; for (const x of [-w, 0, w]) { g.beginPath(); g.moveTo(x + shift, h); g.lineTo(x + w + shift, 0); g.stroke(); } } }
        if (kind === 'knit' || kind === 'rib') {
          g.lineWidth = 3.2; g.lineCap = 'round'; g.strokeStyle = light;
          for (const y of [-h, 0, h]) { g.beginPath(); g.moveTo(1.6, y); g.lineTo(5, y + 5.5); g.lineTo(8.4, y); g.stroke(); }
          g.fillStyle = dark; if (kind === 'rib') g.fillRect(10, 0, 4, h); else g.fillRect(9.4, 0, 1, h);
        }
        return c;
      });
    };
    interface Art { size: SheetSize; c: Ctx; k: Ctx; rnd: () => number; material: string; /** Whether the front is done up. */ shut: boolean; tint: (color: string) => string }
    const artX = (s: SheetSize, a: number) => (a / TURN) * s.w, artY = (s: SheetSize, y: number) => (1 - (y - s.low) / (s.high - s.low)) * s.h;
    /** Runs a drawing three times, one turn apart, so shapes that cross the sheet's edge join up. */
    const wrapped = (s: SheetSize, ctx: Ctx, draw: () => void) => { for (const shift of [-s.w, 0, s.w]) { ctx.save(); ctx.translate(shift, 0); draw(); ctx.restore(); } };
    const line = (art: Art, ctx: Ctx, pts: number[][], color: string, width: number, dash: number[] = [], shift = 0) => wrapped(art.size, ctx, () => {
      const px = pts.map(([a, y]) => [artX(art.size, a), artY(art.size, y)]);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.beginPath();
      px.forEach(([x, y], i) => {
        const p = px[Math.max(0, i - 1)], q = px[Math.min(px.length - 1, i + 1)], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const nx = x - ((q[1] - p[1]) / len) * shift, ny = y + ((q[0] - p[0]) / len) * shift;
        if (i) ctx.lineTo(nx, ny); else ctx.moveTo(nx, ny);
      });
      ctx.stroke(); ctx.setLineDash([]);
    });
    const area = (art: Art, ctx: Ctx, pts: number[][], fill: string | CanvasPattern) => wrapped(art.size, ctx, () => {
      ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([a, y], i) => { const x = artX(art.size, a), z = artY(art.size, y); if (i) ctx.lineTo(x, z); else ctx.moveTo(x, z); }); ctx.closePath(); ctx.fill();
    });
    /** A sewn seam: a groove, a row or two of stitches beside it, and the small puckers stitching pulls into cloth. */
    const seam = (art: Art, pts: number[][], thread: string, rows = 1, pucker = 0.3) => {
      thread = art.tint(thread);
      const STITCH = [6, 3], ROW_GAP = 7;
      line(art, art.c, pts, 'rgba(0,0,0,.34)', 2.5); line(art, art.c, pts, 'rgba(255,255,255,.13)', 2, [], 2.5); line(art, art.k, pts, 'rgba(0,0,0,.75)', 4);
      for (let r = 1; r <= rows; r++) { line(art, art.c, pts, thread, 1.7, STITCH, r * ROW_GAP); line(art, art.k, pts, 'rgba(0,0,0,.4)', 3, STITCH, r * ROW_GAP); }
      for (let i = 1; i < pts.length; i++) {
        const [a0, y0] = pts[i - 1], [a1, y1] = pts[i], x0 = artX(art.size, a0), z0 = artY(art.size, y0), dx = artX(art.size, a1) - x0, dz = artY(art.size, y1) - z0, len = Math.hypot(dx, dz) || 1;
        for (let d = 0; d < len; d += 9 + art.rnd() * 8) {
          const x = x0 + (dx * d) / len, z = z0 + (dz * d) / len, reach = 12 + art.rnd() * 16, side = art.rnd() < 0.5 ? -1 : 1, up = art.rnd() < 0.5;
          for (const [ctx, strength] of [[art.c, 0.12], [art.k, 0.4]] as const) wrapped(art.size, ctx, () => {
            ctx.strokeStyle = up ? `rgba(255,255,255,${pucker * strength})` : `rgba(0,0,0,${pucker * strength})`; ctx.lineWidth = 8; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x, z); ctx.lineTo(x - (dz / len) * reach * side + (dx / len) * 3, z + (dx / len) * reach * side + (dz / len) * 3); ctx.stroke();
          });
        }
      }
    };
    /** A soft patch of colour, for places that get rubbed or stained. */
    const rub = (art: Art, a: number, y: number, ra: number, ry: number, color: string, alpha: number, ctx = art.c) => wrapped(art.size, ctx, () => {
      const shade = art.tint(color);
      ctx.translate(artX(art.size, a), artY(art.size, y)); ctx.scale(artX(art.size, ra), (ry / (art.size.high - art.size.low)) * art.size.h);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); glow.addColorStop(0, shade); glow.addColorStop(0.45, shade + '99'); glow.addColorStop(1, shade + '00');
      ctx.globalAlpha = alpha; ctx.fillStyle = glow; ctx.fillRect(-1, -1, 2, 2);
    });
    /** Uneven, cloudy colour across the whole sheet. */
    const clouds = (art: Art, colors: string[], count: number, size: number, alpha: number) => {
      for (let i = 0; i < count; i++) rub(art, art.rnd() * TURN, lerp(art.size.low, art.size.high, art.rnd()), size * (0.4 + art.rnd()) * (art.size === ARM_SHEET ? 0.5 : 0.17), size * (0.4 + art.rnd()), colors[Math.floor(art.rnd() * colors.length)], alpha * (0.4 + art.rnd() * 0.6));
    };
    /** Broken, uneven paleness along an edge or seam. */
    const edgeWear = (art: Art, pts: number[][], color: string, alpha: number) => {
      color = art.tint(color); const c = art.c; c.globalAlpha = alpha * 0.3; line(art, c, pts, color, 15); c.globalAlpha = alpha * 0.4; line(art, c, pts, color, 8, [23, 5, 9, 7]); c.globalAlpha = alpha; line(art, c, pts, color, 3.5, [11, 4, 5, 6, 17, 5]); c.globalAlpha = 1;
    };
    /** Fine creases near one spot, drawn as thin curved lines: pale on the ridge, dark in the valley. */
    const crinkle = (art: Art, a: number, y: number, ra: number, ry: number, count: number, slope: number, pale: string, alpha: number) => {
      pale = art.tint(pale);
      const BODY_SLOPE = 4.5, steep = art.size === ARM_SHEET ? slope : slope * BODY_SLOPE; // one radian covers about 6 inches on the body but 2 on a sleeve
      for (let i = 0; i < count * 0.6; i++) {
        const cx = a + (art.rnd() - 0.5) * ra, cy = y + (art.rnd() - 0.5) * ry, half = Math.min(art.size === ARM_SHEET ? 1.1 : 0.42, ra * (0.12 + art.rnd() * 0.22)), sag = (art.rnd() - 0.5) * 1.3, tilt = half * steep * (0.3 + art.rnd() * 1.2), bold = 0.35 + art.rnd() * 0.65;
        const pts = Array.from({ length: 13 }, (_, j) => { const t = j / 6 - 1; return [cx + t * half, cy + t * tilt + sag * (1 - t * t)]; });
        // Built from stacked soft strokes, widest and longest first, so each crease fades out at its ends.
        for (const [from, width] of [[0, 3], [2, 6], [3, 9], [4, 5]] as const) {
          const part = pts.slice(from, 13 - from);
          art.c.globalAlpha = alpha * bold * 0.2; line(art, art.c, part, pale, width); art.c.globalAlpha = alpha * bold * 0.13; line(art, art.c, part, '#000000', width, [], 6);
          art.k.globalAlpha = alpha * bold * 0.4; line(art, art.k, part, '#ffffff', width); line(art, art.k, part, '#000000', width, [], 7);
        }
        art.c.globalAlpha = art.k.globalAlpha = 1;
      }
    };
    /** Fine flecks that break up flat color. Slow to draw, so every sheet of the same size shares one. */
    const fleckSheets = new Map<string, HTMLCanvasElement>();
    const fillWeave = (art: Art, kind: WeaveId, base: string, pts?: number[][]) => {
      const [color, relief] = weaveTiles(kind, art.tint(base)), { w, h, low, high } = art.size, all = [[0, low], [TURN, low], [TURN, high], [0, high]];
      area(art, art.c, pts ?? all, art.c.createPattern(color, 'repeat')!); area(art, art.k, pts ?? all, art.k.createPattern(relief, 'repeat')!);
      if (pts) return;
      const key = `${w}x${h}`; let flecks = fleckSheets.get(key);
      if (!flecks) {
        flecks = board(w, h); fleckSheets.set(key, flecks); const FLECKS = 26000, g = flecks.getContext('2d')!, rnd = dice(FLECKS);
        for (let i = 0; i < FLECKS; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.05)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      }
      art.c.drawImage(flecks, 0, 0);
    };
    type Stage = (art: Art) => void;
    /** A garment sheet with up to three stages, new, worn and beaten up. The wear slider fades between them. */
    /** Sheets on clothes he has on now. While the next outfit is being painted, these wait to show it until everything is ready. */
    let showing = new Set<unknown>();
    const paintedSheet = (size: SheetSize, stages: Stage[], relief: number, rough: number, wornRough = rough, sideFront = false, ref = '#808080', shiftWhole = false) => {
      const color = board(size.w, size.h), bump = board(size.w, size.h), m = mat('#ffffff', rough); m.vertexColors = true;
      if (sideFront) m.side = THREE.FrontSide;
      const [colorMap, reliefMap] = [color, bump].map(c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }); colorMap.encoding = THREE.sRGBEncoding;
      m.map = colorMap; m.bumpMap = reliefMap; m.bumpScale = relief;
      const SEED = 7; let layers: HTMLCanvasElement[][] = [], rnd = dice(SEED), shownWear = -1, look = { color: ref, material: '', shut: false }, finish = [rough, wornRough];
      /** Paints the next stage that is still missing. Returns false once all are done. */
      const paintNext = () => {
        const stage = stages[layers.length]; if (!stage) return false;
        const before = layers[layers.length - 1], pair = [0, 1].map(i => { const c = board(size.w, size.h); if (before) c.getContext('2d')!.drawImage(before[i], 0, 0); return c; });
        stage({ size, c: pair[0].getContext('2d')!, k: pair[1].getContext('2d')!, rnd, material: look.material, shut: look.shut, tint: shiftWhole ? c => c : shiftFrom(ref, look.color) }); layers.push(pair); return true;
      };
      let fresh = false;
      const aged = (wear: number) => shownWear === (stages.length === 1 ? 0 : wear);
      const age = (wear: number, ahead = false) => {
        if (stages.length === 1) wear = 0;
        if (wear === shownWear) { if (!ahead) reveal(wear); return; }
        shownWear = wear;
        while (paintNext());
        [color, bump].forEach((target, i) => {
          const g = target.getContext('2d')!; g.globalAlpha = 1; g.drawImage(layers[0][i], 0, 0);
          const mix = [0, clamp(wear / 0.6), clamp((wear - 0.45) / 0.55)];
          for (let s = 1; s < layers.length; s++) if (mix[s] > 0) { g.globalAlpha = mix[s]; g.drawImage(layers[s][i], 0, 0); }
        });
        if (shiftWhole && look.color !== ref) {
          // Leather is slow to paint, so a new colour shifts the finished picture rather than painting it again.
          const g = color.getContext('2d')!, img = g.getImageData(0, 0, size.w, size.h), d = img.data, a = rgb(ref), b = rgb(look.color);
          // Grey parts, such as elastic, are not dyed with the leather and keep their own colour.
          const DYED = 20; for (let i = 0; i < d.length; i += 4) { const dye = Math.min(1, (d[i] - d[i + 2]) / DYED); if (dye > 0) for (let q = 0; q < 3; q++) d[i + q] += (b[q] - a[q]) * dye; }
          g.putImageData(img, 0, 0);
        }
        fresh = true; if (!ahead) reveal(wear); else if (!showing.has(m)) { reveal(wear); renderer.initTexture(colorMap); renderer.initTexture(reliefMap); } // not on screen, so it can go to the graphics card early
      };
      const reveal = (wear: number) => { if (!fresh) return; fresh = false; m.roughness = lerp(finish[0], finish[1], stages.length === 1 ? 0 : wear); colorMap.needsUpdate = reliefMap.needsUpdate = true; };
      /** Works on the next stage until a given time. Returns true once it is ready to paint. Only leather, which is slow, needs more than one go. */
      let partly = (_until: number) => true;
      const setLook = (next: string, material: string, rough2 = rough, worn2 = wornRough, shut = false) => {
        if (next === look.color && material === look.material && shut === look.shut) return;
        look = { color: next, material, shut }; finish = [rough2, worn2]; shownWear = -1;
        if (!shiftWhole) { layers = []; rnd = dice(SEED); }
      };
      return { mat: m, age, aged, paintNext, setLook, /** How many stages are painted. */ painted: () => layers.length, stages: stages.length, partly: (until: number) => partly(until), inParts: (work: (stage: number, until: number) => boolean) => { partly = until => work(layers.length, until); } };
    };
    type Painted = ReturnType<typeof paintedSheet>;
    const ring = (y: number, wave = 0) => Array.from({ length: 33 }, (_, i) => [(i / 32) * TURN, y + wave * Math.sin((i / 32) * TURN)]);
    const box = (a0: number, a1: number, y0: number, y1: number) => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
    /** A curve that follows the open front edge of a garment, moved round the body by off. */
    const alongEdge = (gap: (y: number) => number, side: number, off: number, y0: number, y1: number) => Array.from({ length: 25 }, (_, i) => { const y = lerp(y0, y1, i / 24); return [FRONT + side * (gap(y) + off), y]; });
    const SEAM_SIDES = [0, Math.PI];

    const V_BOTTOM = 49.5, BUTTON_ANGLE = 0.09;
    // A blazer buttons once at the waist: a long V above, and fronts that curve away from each other below
    const LAPEL_LOW_Y = 44.2, BLAZER_HEM_Y = 30.8, cutaway = (y: number) => 1 - smooth(BLAZER_HEM_Y, 41, y);
    const blazerShut = (y: number) => -0.03 + 0.3 * cutaway(y), blazerOpen = (y: number) => 0.2 + 0.22 * cutaway(y);
    const NECK_SIDE = 0.95, NECK_JOIN_Y = 58.8, NECK_HALF = 3.3; // angle and height at which a front edge reaches the side of the neck, and half the neckline's width there
    /** Where to paint a front edge that runs in a straight line from `low` to the side of the neck. The cloth itself is cut by foldLine, which knows its exact size. */
    const straightEdge = (low: number, below: (y: number) => number) => {
      const wide = (y: number) => along(BODY_HALF_WIDTH, y) + lerp(0.7, 0.2, smooth(56, NECK_JOIN_Y, y)), from = Math.sin(below(low)) * wide(low), to = Math.sin(NECK_SIDE) * NECK_HALF;
      return (y: number) => y <= low ? below(y) : Math.asin(clamp(lerp(from, to, clamp((y - low) / (NECK_JOIN_Y - low))) / wide(y), -1, 1));
    };
    const knitFront = (shut: boolean) => (y: number) => shut ? -0.03 : lerp(0.4, 0.32, smooth(CARDIGAN_HEM_Y, V_BOTTOM, y)), knitGap = (shut: boolean) => straightEdge(V_BOTTOM, knitFront(shut));
    /** With buttons undone, the front falls open in a V down to the next button. */
    const RALPH_BUTTON = 0.95, undoneTo = (count: number, waistY: number) => Math.max(waistY + RALPH_BUTTON + 0.3, FIRST_BUTTON_Y - count * SHIRT_BUTTON_GAP + 0.4);
    /** How far round the neck the front falls open with one button undone, with two, and with all but one. */
    const undoneWide = (count: number) => count === ALL_BUT_ONE ? 0.62 : count > 1 ? 0.46 : 0.36;
    const FIRST_BUTTON_Y = 57.2, SHIRT_COLLAR_GAP = 0.42, shirtGap = (y: number) => lerp(0.36, 0.27, smooth(LONG_HEM_Y, 50, y)) + (SHIRT_COLLAR_GAP - 0.27) * smooth(53, 58.8, y);
    const choreGap = (y: number) => lerp(0.5, 0.3, smooth(CHORE_HEM_Y, 57, y)), bomberGap = (y: number) => lerp(0.46, 0.32, smooth(BOMBER_HEM_Y, 57, y));
    /** Done up, buttoned edges overlap a little and zipped ones just meet. Both open slightly at the neck. */
    const buttonedGap = (y: number) => -0.03 + 0.2 * smooth(55.8, 58.8, y), zippedGap = (y: number) => -0.012 + 0.17 * smooth(56.6, 58.8, y);
    /** Doing a jacket up pulls both front panels, pockets and all, towards the middle by this many radians, about an inch and a half. The artwork is drawn in the open position, so the front edge is drawn this far out. */
    const PANEL_PULL = 0.24, buttonedEdge = (y: number) => buttonedGap(y) + PANEL_PULL, zippedEdge = (y: number) => zippedGap(y) + PANEL_PULL;
    /** Where on the artwork a spot lies, going by its angle from the middle of the front. The pull fades out round the back. */
    const pulledIn = (away: number) => away + PANEL_PULL * (1 - smooth(1.05, 2.5, away));
    const VEST_V_BOTTOM = 48.5, FISHING_POCKETS = [[0.44, 1.1, 39.4, 44.2], [0.46, 0.76, 46.2, 49.6], [0.82, 1.12, 46.2, 49.6]]; // each: from and to round the body, then bottom and top
    /** Half-width of the vest's front opening. Buttoned, the edges overlap slightly up to a V neck. */
    /** Under a cardigan the vest's V is higher and narrower than the cardigan's, so a strip of it shows all the way round. */
    const INNER_V_BOTTOM = 51.6, INNER_OPEN = 0.1;
    const fishingGap = (shut: boolean) => straightEdge(VEST_V_BOTTOM, y => shut ? -0.03 : lerp(0.36, 0.3, smooth(VEST_HEM_Y, 48, y)));
    /** A quilted vest does up to the base of the neck. */
    const QUILTED_TOP = 56.2, quiltedGap = (shut: boolean) => (y: number) => shut ? -0.03 + 0.8 * smooth(QUILTED_TOP - 0.3, 58.8, y) : 0.32;
    const vestGap = (shut: boolean) => (y: number) => shut ? -0.03 + 0.8 * smooth(VEST_V_BOTTOM - 0.5, 58.8, y) : lerp(0.36, 0.3, smooth(VEST_HEM_Y, 48, y)) + 0.45 * smooth(50, 58.8, y);
    const coatGap = (y: number) => lerp(0.5, 0.44, smooth(COAT_HEM_Y, 50, y)); // the front edges fall almost straight down
    // Denim trucker: two pointed chest flaps under a yoke, with seams running from them down to the waistband in a V
    const COPPER = 'rgba(205,143,84,.95)', TRUCKER_BAND_Y = TRUCKER_HEM_Y + 1.6, TRUCKER_YOKE_Y = 52.2, TRUCKER_CUFF_Y = 37.9;
    const TRUCKER_FLAPS = [1, -1].map(s => { const mid = FRONT + s * 0.87, half = 0.25; return [[mid - half, TRUCKER_YOKE_Y], [mid + half, TRUCKER_YOKE_Y], [mid + half, 51.1], [mid, 50.4], [mid - half, 51.1]]; });
    const TRUCKER_SEAMS: number[][][] = [
      [[0, TRUCKER_BAND_Y], [TURN / 2, TRUCKER_BAND_Y], [TURN, TRUCKER_BAND_Y]], [[Math.PI + 0.15, 52.6], [BACK, 52.6], [TURN - 0.15, 52.6]],
      ...[1, -1].flatMap(s => [[[FRONT + s * 0.5, TRUCKER_YOKE_Y], [FRONT + s * 1.35, TRUCKER_YOKE_Y]], [[FRONT + s * 0.65, 51], [FRONT + s * 0.58, TRUCKER_BAND_Y]], [[FRONT + s * 1.09, 51], [FRONT + s * 0.78, TRUCKER_BAND_Y]],
        [[FRONT + s * 1.36, 45.4], [FRONT + s * 1.12, 41.4]], [[BACK + s * 0.8, 52.6], [BACK + s * 0.4, TRUCKER_BAND_Y]]]),
    ];
    const RIB_HEIGHT = 2.2, BOMBER_END_Y = BOMBER_HEM_Y - 1.7;

    // Shared bits of the artwork
    /** The colour each garment's artwork is drawn in. */
    const REF: Record<string, string> = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.colors[0].color]));
    REF.chore = OUTERS.chore.color; // drawn in a lighter blue than the one it is shown in
    const SHIRT_BUTTON_GAP = 3.3;
    const CHORE_POCKETS = [box(FRONT - 0.64, FRONT - 1.34, 33.4, 40), box(FRONT + 0.64, FRONT + 1.34, 33.4, 40), box(0.62, 1.1, 47.8, 52.4)];
    /** Each flap pocket is a bag plus a pointed flap over its top. */
    const FLAP_POCKETS = [1, -1].map(s => { const a = FRONT + s * 0.62, b = FRONT + s * 1.22, m = (a + b) / 2; return [box(a, b, 40.6, 45.4), [[a, 46], [b, 46], [b, 44.4], [m, 43.7], [a, 44.4]]]; });
    /** Shetland wool: knit in one green, flecked with the other colours spun into the yarn. */
    const shetland = (art: Art) => {
      fillWeave(art, art.material === 'merino' ? 'fineknit' : 'knit', MIDS.cardigan.color); if (art.material !== 'shetland') return; // only Shetland is flecked
      clouds(art, ['#5b7a5c', '#38513f'], 60, 4, 0.16);
      const FLECKS = 9000, colors = ['#8c9a5a', '#2c4a4a', '#a88a4a', '#6f8f86', '#33402c', '#7c5a3c'];
      art.c.globalAlpha = 0.4; for (let i = 0; i < FLECKS; i++) { art.c.fillStyle = art.tint(colors[i % colors.length]); art.c.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 2); } art.c.globalAlpha = 1;
    };
    const FIELD_WAIST_Y = 42.6; // drawcord
    /** A sewn-on patch of the same cloth, such as a pocket or its flap: shadow, slight thickness and a double row of stitches. */
    const patch = (art: Art, pts: number[][], thread: string, shadow: string) => { const loop = [...pts, pts[0]]; line(art, art.c, loop, shadow, 7); area(art, art.k, pts, 'rgba(255,255,255,.35)'); seam(art, loop, thread, 2, 0.3); };
    /** A knitted cable: two strands that twist round each other, always over in the same direction, standing proud of the cloth. */
    const cable = (art: Art, a: number, halfA: number, pitch: number, thick = 0.62) => {
      const { w, low, high } = art.size, wide = (halfA / TURN) * w * 2 * thick, STEPS = 10, base = MIDS.fisherman.color;
      for (let k = 0; low + k * pitch < high; k++) for (const over of [-1, 1]) {
        const side = over * (k % 2 ? -1 : 1), overlap = 0.12, pts = Array.from({ length: STEPS + 1 }, (_, i) => { const t = lerp(-overlap, 1 + overlap, i / STEPS); return [a + side * halfA * Math.cos(Math.PI * clamp(t)), low + (k + t) * pitch]; });
        for (const [size, tone] of [[1.5, 'rgba(0,0,0,.6)'], [1.15, '#8c8c8c'], [0.75, '#bcbcbc'], [0.35, '#eeeeee']] as const) line(art, art.k, pts, tone, wide * size);
        for (const [size, tone] of [[1.45, 'rgba(60,42,20,.3)'], [1.1, art.tint(base)], [0.4, 'rgba(255,255,255,.12)']] as const) line(art, art.c, pts, tone, wide * size);
      }
    };
    /** Aran-style wool: panels of cables, divided by narrow ribs, over a bumpy ground. */
    const aran = (art: Art, cables: [at: number, half: number, pitch: number, thick?: number][], ribs: number[]) => {
      fillWeave(art, 'knit', MIDS.fisherman.color); const { low, high } = art.size;
      for (const a of ribs) for (const off of [-1, 1]) { const x = a + (off * 5 * TURN) / art.size.w; line(art, art.c, [[x, low], [x, high]], 'rgba(60,42,20,.32)', 4); line(art, art.k, [[x, low], [x, high]], '#1c1c1c', 6); }
      for (const c of cables) cable(art, ...c);
      art.c.globalAlpha = 0.45; art.k.globalAlpha = 0.3; fillWeave(art, 'knit', MIDS.fisherman.color); art.c.globalAlpha = art.k.globalAlpha = 1; // the stitches show on the cables too
    };
    /** The vest's diamonds: how many fit round it, how many fit up its artwork, and how far each one puffs out in inches. */
    const QUILT = { count: 16, tall: 9, puff: 0.36 };
    /** How far the padding stands out at a point: full in the middle of a diamond, nothing along the stitching. */
    const padding = (a: number, y: number) => { const across = (a / TURN) * QUILT.count, up = ((y - BODY_SHEET.low) / (BODY_SHEET.high - BODY_SHEET.low)) * QUILT.tall, side = (at: number) => Math.abs(Math.sin(Math.PI * at)); return QUILT.puff * Math.sqrt(side(across + up) * side(across - up)); };
    /** Diamond quilting: the stitched lines between the pads. Count is how many diamonds fit round the piece. */
    const quilt = (art: Art, count: number, lean: number) => {
      const step = TURN / count, { low, high } = art.size, cell = art.size.w / count;
      for (let i = 0; i < count; i++) for (const way of [1, -1]) {
        const path = [[i * step, low], [(i + way * lean) * step, high]];
        for (const wide of [0.2, 0.08]) line(art, art.k, path, 'rgba(0,0,0,.3)', cell * wide);
        line(art, art.c, path, 'rgba(0,0,0,.1)', cell * 0.12); line(art, art.c, path, 'rgba(0,0,0,.42)', 2, [6, 3]);
      }
    };
    /** Brushed coat wool: soft and almost weaveless, or with woven zigzags. */
    /** Tailoring cloth: smooth wool, flecked herringbone tweed, or ribbed corduroy. */
    const suiting = (art: Art) => {
      const { w, h } = art.size, { c, k } = art; fillWeave(art, art.material === 'wool' ? 'twill' : 'jersey', REF.blazer);
      if (art.material === 'tweed') {
        const WIDE = 22, RISE = 7, FLECKS = 5200, SPECKS = ['#c9a36a', '#a8553c', '#d8d2c4', '#5f7a5a']; c.lineWidth = 2.6; c.strokeStyle = 'rgba(255,255,255,.17)'; c.beginPath();
        for (let x = 0; x < w; x += WIDE) for (let y = -WIDE; y < h + WIDE; y += RISE) { c.moveTo(x, y); c.lineTo(x + WIDE / 2, y + WIDE / 2); c.lineTo(x + WIDE, y); }
        c.stroke(); for (let i = 0; i < FLECKS * (w * h) / (2048 * 1024); i++) { c.fillStyle = SPECKS[i % SPECKS.length]; c.globalAlpha = 0.5; c.fillRect(art.rnd() * w, art.rnd() * h, 3, 2); } c.globalAlpha = 1;
      }
      if (art.material === 'corduroy') { const WALE = 9; for (let x = 0; x < w; x += WALE) { c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 5, 0, 2, h); k.fillStyle = '#000'; k.fillRect(x, 0, 3, h); } }
    };
    const melton = (art: Art) => {
      fillWeave(art, 'jersey', REF.overcoat); clouds(art, ['#b38a5c', '#946c42'], 60, 4, 0.12); const { w, h } = art.size;
      if (art.material === 'herringbone') {
        const WIDE = 32, RISE = 8; art.c.lineWidth = 3; art.c.strokeStyle = 'rgba(0,0,0,.2)'; art.c.beginPath();
        for (let x = 0; x < w; x += WIDE) for (let y = -WIDE; y < h + WIDE; y += RISE) { art.c.moveTo(x, y); art.c.lineTo(x + WIDE / 2, y + WIDE / 2); art.c.lineTo(x + WIDE, y); }
        art.c.stroke();
      }
      const FUZZ = 26000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; art.c.fillRect(art.rnd() * w, art.rnd() * h, 4, 1.5); }
    };
    /** Dried paint, which stays white whatever colour the cloth is. */
    const splash = (art: Art, a: number, y: number, ra: number, ry: number) => rub({ ...art, tint: c => c }, a, y, ra, ry, '#f3f1ea', 1);
    /** Shirt cloth in the chosen material. */
    /** How many inches of cloth a sheet covers, round and up. */
    const inchesOf = (size: SheetSize) => size.w === ARM_SHEET.w ? [13, size.high - size.low] : size.h < BODY_SHEET.h ? SHIRT_COLLAR_INCHES : [40, size.high - size.low];
    /** Repeats a motif in staggered rows, a whole number of times round so it meets at the seam. The motif is drawn in inches. */
    const scatter = (art: Art, spacing: number, draw: (c: Ctx, n: number) => void, [right, up]: number[] = [0, 0], [round, tall] = inchesOf(art.size), /** Stands every motif up, facing left and right by turns, instead of tumbling them. */ upright = false) => {
      const { w, h } = art.size, across = Math.max(1, Math.round(round / spacing)), down = Math.max(1, Math.round(tall / (spacing * 0.8))), JITTER = upright ? 0.05 : 0.16, reach = (spacing * w) / round; let n = 0;
      for (let row = -1; row <= down; row++) for (let i = 0; i < across; i++, n++) {
        const x = ((i + (row & 1) / 2 + right + (art.rnd() - 0.5) * JITTER) / across) * w, y = ((row + 0.5 + up + (art.rnd() - 0.5) * JITTER) / down) * h, tilt = upright ? (art.rnd() - 0.5) * 0.35 : art.rnd() * TURN;
        for (const dx of [-w, 0, w]) if (x + dx > -reach && x + dx < w + reach) { art.c.save(); art.c.translate(x + dx, y); art.c.scale((w / round) * (upright && row & 1 ? -1 : 1), h / tall); art.c.rotate(tilt); draw(art.c, n); art.c.restore(); }
      }
    };
    const blob = (c: Ctx, x: number, y: number, rx: number, ry: number, turn: number, color: string) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TURN); c.fill(); };
    /** The paisley teardrop, about 2 across and 2.4 tall: a fat round base that rises, narrows and hooks over at the tip. Asks for the outline a set distance in from the edge. */
    const teardrop = (() => {
      const STEPS = 44, LONG = 2.75, HOOK = 3.7, WIDE = 0.62, FATTEST = 0.27; let x = -0.22, y = 1.12;
      const spine = Array.from({ length: STEPS + 1 }, (_, i) => {
        const t = i / STEPS, way = -Math.PI / 2 - 0.35 + HOOK * t ** 2.3, half = t < FATTEST ? WIDE * Math.sqrt(1 - ((FATTEST - t) / FATTEST) ** 2) : WIDE * (1 - (t - FATTEST) / (1 - FATTEST)) ** 0.9;
        const at = { x, y, way, half }; x += (Math.cos(way) * LONG) / STEPS; y += (Math.sin(way) * LONG) / STEPS; return at;
      });
      return (inset: number) => {
        const kept = spine.filter(q => q.half > inset), side = (s: number) => kept.map(q => [q.x + Math.cos(q.way + (s * Math.PI) / 2) * (q.half - inset), q.y + Math.sin(q.way + (s * Math.PI) / 2) * (q.half - inset)]);
        return [...side(-1), ...side(1).reverse()];
      };
    })();
    /** Every few hundredths of an inch along an outline, for beading its edge. */
    const beads = (loop: number[][], every: number) => { const out: number[][] = []; let left = 0; loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]); for (; left < long; left += every) out.push([lerp(p[0], q[0], left / long), lerp(p[1], q[1], left / long)]); left -= long; }); return out; };
    const EDGE = teardrop(-0.07), EDGE_BEADS = beads(EDGE, 0.15), BORDER = beads(teardrop(0.13), 0.17), LAYERS = [0, 0.06, 0.2, 0.25].map(teardrop), HEART = teardrop(0.4);
    /** Hooked teardrops standing in rows, each with a beaded edge, a patterned border and a flower inside, with sprigs and small teardrops filling the ground between. */
    const paisley = (art: Art, dyed: string, spacing = 3.5, inches?: number[]) => {
      const { hue, strong, light } = hueOf(dyed), PALE_CLOTH = 0.72, onPale = light > PALE_CLOTH, reddish = strong > 0.12 && (hue < 45 || hue > 320), SIZE = 2.05;
      const [main, second, third, deep] = onPale ? ['#2f4478', '#b34a36', '#d39a3c', '#f4eee2'] : reddish ? ['#f0e4cc', '#223660', '#dda448', '#3f1420'] : ['#f0e4cc', '#b8452f', '#dda448', '#1b2338'];
      const fill = (c: Ctx, loop: number[][], color: string) => { c.fillStyle = color; c.beginPath(); loop.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
      const flower = (c: Ctx, x: number, y: number, r: number, petals: string, eye: string, count = 6) => { for (let i = 0; i < count; i++) { const a = (i / count) * TURN; blob(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.27, a, petals); } blob(c, x, y, r * 0.28, r * 0.28, 0, eye); };
      const unit = spacing / SIZE;
      // Sprigs first, so the teardrops lie over them
      for (const right of [0.25, 0.75]) scatter(art, spacing, (c, n) => {
        c.scale(unit, unit); c.strokeStyle = third; c.lineWidth = 0.045; for (const s of [1, -1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.12, -0.3, s * 0.42, -0.28, s * 0.36, -0.05); c.stroke(); blob(c, s * 0.36, -0.03, 0.06, 0.06, 0, main); blob(c, s * 0.24, -0.29, 0.09, 0.045, s * 0.5, second); }
        flower(c, 0, 0.03, 0.2, n % 2 ? main : second, third, 5);
      }, [right, 0.5], inches);
      scatter(art, spacing, (c, n) => {
        c.scale(unit, unit); const [field, border, heart] = n % 2 ? [second, main, third] : [deep, third, second];
        for (const [x, y] of EDGE_BEADS) blob(c, x, y, 0.045, 0.045, 0, main);
        fill(c, LAYERS[0], main); fill(c, LAYERS[1], border === main ? deep : border); for (const [x, y] of BORDER) blob(c, x, y, 0.042, 0.042, 0, border === main ? third : deep); fill(c, LAYERS[2], main); fill(c, LAYERS[3], field); fill(c, HEART, heart);
        flower(c, -0.37, 0.42, 0.29, main, heart, 8);
        // Leaves climbing from the flower towards the tip
        for (const [x, y, turn2] of [[-0.42, -0.02, -1.45], [-0.3, -0.27, -1.1], [-0.12, -0.46, -0.6]]) blob(c, x, y, 0.11, 0.04, turn2, main);
      }, [0, 0], inches, true);
    };
    /** Palm fronds with hibiscus flowers over them. */
    const hawaiian = (art: Art, dyed: string) => {
      const { hue, strong, light } = hueOf(dyed), colorful = strong > 0.12, greenish = colorful && hue > 80 && hue < 200, reddish = colorful && (hue < 30 || hue > 320) && light < 0.6;
      const leaves = greenish ? ['#1d4034', '#a8c290'] : ['#2d6a4a', '#6ba068'], blooms = reddish ? ['#f6ead2', '#efb443'] : ['#e5604a', '#f8eedb', '#efb443'];
      scatter(art, 3.3, (c, n) => {
        const LEAFLETS = 9, color = leaves[n % 2]; c.strokeStyle = color; c.lineWidth = 0.09; c.beginPath(); c.moveTo(0, 1.9); c.quadraticCurveTo(0.35, 0, 0, -1.9); c.stroke();
        for (let i = 0; i < LEAFLETS; i++) { const t = i / (LEAFLETS - 1), y = lerp(1.4, -1.7, t), len = 0.35 + 0.75 * Math.sin(Math.PI * (0.15 + t * 0.75)); for (const s of [1, -1]) blob(c, 0.14 + s * len * 0.5, y - len * 0.32, len * 0.62, 0.13, -s * 0.6, color); }
      });
      scatter(art, 4.4, (c, n) => {
        const color = blooms[n % blooms.length], heart = color === '#e5604a' ? '#8f2433' : '#d2483f';
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TURN; blob(c, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.72, 0.52, a, 'rgba(20,20,30,.22)'); blob(c, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.68, 0.48, a, color); }
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TURN; blob(c, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.32, 0.09, a, heart); }
        c.strokeStyle = '#f4d35e'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.62, 0.35); c.stroke(); blob(c, 0.66, 0.37, 0.12, 0.12, 0, '#f4d35e');
      }, [0.3, 0.3]);
    };
    const SHORT_SLEEVE_Y = 46.4, CUFFED_SLEEVE_Y = 41.6 /* rolled to just below the elbow */, ROLL_HIGH = 2.3, TEE_CUFF_Y = 35.6, SHIRT_COLLAR_INCHES = [24, 4.4]; // the cloth painted for a button-down's collar, across and up
    const shirting = (art: Art) => {
      const base = '#8fb0d8', [material] = art.material.split('|'), { w, h } = art.size;
      if (material === 'oxford') { fillWeave(art, 'oxford', base); return; }
      if (material === 'chambray') { fillWeave(art, 'twill', base); const FLECKS = 9000; art.c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < FLECKS; i++) art.c.fillRect(art.rnd() * w, art.rnd() * h, 2, 5); return; }
      if (material === 'stripe' || material === 'wide') {
        // The chosen color on pale cloth. A white shirt gets blue stripes, or there would be nothing to see.
        const WHITE = 0.85, dyed = art.tint(base), [every, thick] = material === 'wide' ? [1.35, 0.6] : [0.56, 0.2], count = Math.round(inchesOf(art.size)[0] / every), step = w / count;
        fillWeave(art, 'oxford', base); art.c.globalAlpha = 0.94; art.c.fillStyle = '#f3f0e9'; art.c.fillRect(0, 0, w, h); art.c.globalAlpha = 1;
        art.c.fillStyle = hueOf(dyed).light > WHITE ? '#4a6ba3' : dyed; for (let i = 0; i < count; i++) art.c.fillRect(i * step, 0, step * (thick / every), h);
        return;
      }
      fillWeave(art, 'jersey', base);
      if (material === 'paisley') { paisley(art, art.tint(base)); return; }
      if (material === 'hawaiian') { hawaiian(art, art.tint(base)); return; }
      if (material === 'linen') {
        // Uneven yarn: long thin threads, some thicker and some paler than the rest
        const THREADS = 1500; for (let i = 0; i < THREADS; i++) { const across = art.rnd() < 0.5, x = art.rnd() * w, y = art.rnd() * h, len = 20 + art.rnd() * 110, light = art.rnd() < 0.55; for (const [ctx, a] of [[art.c, 0.13], [art.k, 0.3]] as const) { ctx.fillStyle = light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 0.7})`; ctx.fillRect(x, y, across ? len : 1.6, across ? 1.6 : len); } }
        return;
      }
      // Flannel check: wide dark bands both ways that double up where they cross, with a thin pale line between them
      const CHECKS = w / 128, SIZE = 128, band = (x: number, wide: number, color: string) => { art.c.fillStyle = color; for (let i = 0; i < CHECKS; i++) art.c.fillRect(i * SIZE + x, 0, wide, h); for (let y = 0; y < h; y += SIZE) art.c.fillRect(0, y + x, w, wide); };
      band(8, 46, 'rgba(12,14,24,.42)'); band(20, 5, 'rgba(255,255,255,.2)'); band(88, 7, 'rgba(255,255,255,.4)');
      const FUZZ = 24000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.08)'; art.c.fillRect(art.rnd() * w, art.rnd() * h, 3, 1.5); }
    };
    /** Brushed suede: cloudy, with the nap lying this way and that. */
    const suede = (art: Art, base: string) => {
      const { w, h } = art.size, collar = h < BODY_SHEET.h, NAP = Math.round((w * h) / 80), HAIR = collar ? 2 : 5; fillWeave(art, 'jersey', base); clouds(art, ['#3d528a', '#22315a'], 110, 3.2, 0.2);
      for (let i = 0; i < NAP; i++) { const x = art.rnd() * w, y = art.rnd() * h, pale = i % 2; art.c.fillStyle = pale ? 'rgba(255,255,255,.075)' : 'rgba(0,0,0,.085)'; art.c.fillRect(x, y, 2, HAIR); art.k.fillStyle = pale ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; art.k.fillRect(x, y, 2, HAIR); }
    };
    /** Suede darkens and goes smooth where hands and edges rub it. */
    const suedeWear = (art: Art, edges: number[][][], alpha: number) => { clouds(art, ['#1d2a50', '#4a609a'], 60, 3.5, alpha * 0.5); for (const e of edges) edgeWear(art, e, '#18233f', alpha); };
    const truckerThread = (art: Art) => art.material === 'suede' ? art.tint('#1f2c52') : COPPER;
    const hide = (art: Art) => {
      fillWeave(art, 'leather', OUTERS.leather.color); clouds(art, ['#5c301d', '#2f170f'], 80, 4, 0.2);
      const PEBBLES = 30000; for (let i = 0; i < PEBBLES; i++) { art.k.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.28)'; art.k.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 3); }
    };
    const scuffs = (art: Art, count: number, color: string) => {
      for (let i = 0; i < count; i++) { const a = art.rnd() * TURN, y = lerp(art.size.low, art.size.high, art.rnd()), len = 0.02 + art.rnd() * 0.08; art.c.globalAlpha = 0.2 + art.rnd() * 0.4; line(art, art.c, [[a, y], [a + len, y + (art.rnd() - 0.5) * 1.2]], art.tint(color), 0.8 + art.rnd() * 1.4); } art.c.globalAlpha = 1;
    };
    /** Little balls of fluff on worn ribbing. */
    const pilling = (art: Art, pts: number[][], count: number) => {
      const y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
      for (let i = 0; i < count; i++) rub(art, art.rnd() * TURN, lerp(y0, y1, art.rnd()), art.size === ARM_SHEET ? 0.03 : 0.01, 0.07, '#a39d97', 0.35);
    };
    /** Bobbles that rub up on worn knitwear: hardly any on merino, more on softer yarns. */
    const fluff = (art: Art, most: number) => {
      const count = most * (art.material === 'cashmere' ? 0.35 : art.material === 'shetland' ? 0.25 : 0.04);
      for (let i = 0; i < count; i++) { const a = art.rnd() * TURN, y = lerp(art.size.low, art.size.high, art.rnd()), wide = art.size === ARM_SHEET ? 0.035 : 0.012; rub(art, a, y, wide, 0.08, '#93a893', 0.6); rub(art, a, y, wide, 0.08, '#ffffff', 0.7, art.k); }
    };
    const armRib = (art: Art, color: string) => { fillWeave(art, 'rib', color, box(0, TURN, 33, 38)); line(art, art.c, ring(38), 'rgba(0,0,0,.6)', 4); line(art, art.k, ring(38), '#000', 6); };
    const ribAndZip = (art: Art, color: string) => {
      const edge = art.shut ? zippedEdge : bomberGap;
      fillWeave(art, 'rib', color, box(0, TURN, 36, BOMBER_HEM_Y)); line(art, art.c, ring(BOMBER_HEM_Y), 'rgba(0,0,0,.6)', 4); line(art, art.k, ring(BOMBER_HEM_Y), '#000', 6);
      for (const s of [1, -1]) {
        line(art, art.c, alongEdge(edge, s, 0.02, 37, 59), '#17151a', 15); line(art, art.c, alongEdge(edge, s, 0.012, 37, 59), '#c99b52', 8, [3, 2.5]); line(art, art.k, alongEdge(edge, s, 0.012, 37, 59), '#fff', 8, [3, 2.5]);
        seam(art, alongEdge(edge, s, 0.075, 37, 59), '#5a5048', 1, 0.6);
      }
      // The zip pull, hanging at the top
      if (art.shut) for (const s of [1, -1]) { const pull = alongEdge(edge, s, 0.012, 55.5, 56.5); line(art, art.c, pull, '#17151a', 17); line(art, art.c, pull, '#d9ae66', 11); line(art, art.k, pull, '#fff', 13); }
    };
    /** Slanted welt pockets with a zip, either side of the front of the shell. */
    const SHELL_SHUT = -0.012; // unlike the other jackets, it does up right to the top
    const SHELL_ZIPS = [1, -1].map(s => [[FRONT + s * 0.78, 40.8], [FRONT + s * 1.08, 45.6]]);
    const sweatCloth = (art: Art) => { fillWeave(art, 'fineknit', REF.hoodie); clouds(art, ['#9c9ba1', '#7c7b82'], 60, 4, 0.12); const FUZZ = 16000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.08)'; art.c.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 1.5); } };
    const drape = (art: Art) => { fillWeave(art, 'jersey', REF.duster); clouds(art, ['#38373d', '#1f1e22'], 50, 5, 0.12); };
    let lettering = false; // the page's heavy typeface arrives a moment after the page
    /** How far a point on his chest or back is inside a tank top's edge, in inches. Below zero is bare skin: the scooped neck and the armholes. */
    const insideTank = (a: number, y: number) => {
      const STRAP_IN = 3.3, STRAP_OUT = 5, FRONT_LOW = 53.6, BACK_LOW = 55.8, NECK_TOP = 60, SQUARE = 2.5, ARMHOLE_TOP = 57.4, ARMHOLE_HIGH = 5.4, SPREAD = 2.3;
      const x = Math.abs(Math.cos(a)) * along(BODY_HALF_WIDTH, y), low = lerp(BACK_LOW, FRONT_LOW, smooth(-0.5, 0.5, Math.sin(a)));
      const neck = (((x / STRAP_IN) ** SQUARE + (Math.max(0, NECK_TOP - y) / (NECK_TOP - low)) ** SQUARE) ** (1 / SQUARE) - 1) * STRAP_IN;
      return Math.min(neck, STRAP_OUT + SPREAD * (Math.max(0, ARMHOLE_TOP - y) / ARMHOLE_HIGH) ** 2.2 - x);
    };
    /** Cuts the neck and armholes out of a tank top's cloth, and binds the edges. */
    const cutTank = (art: Art) => {
      const { w, h, low, high } = art.size, BOUND = 0.34, STITCH = 0.05, SOFT = 0.03, rows = Math.ceil(artY(art.size, 50));
      const [color, relief] = [art.c, art.k].map(g => g.getImageData(0, 0, w, rows));
      for (let row = 0; row < rows; row++) for (let col = 0; col < w; col++) {
        const inside = insideTank((col / w) * TURN, high - ((row + 0.5) / h) * (high - low)); if (inside > BOUND + STITCH) continue;
        const i = (row * w + col) * 4, stitched = inside > BOUND - STITCH; color.data[i + 3] = 255 * smooth(-SOFT, SOFT, inside);
        for (let q = 0; q < 3; q++) { if (stitched) color.data[i + q] *= 0.82; relief.data[i + q] = stitched ? 40 : 190; }
      }
      art.c.putImageData(color, 0, 0); art.k.putImageData(relief, 0, 0);
    };
    /** T-shirt graphics, drawn across the chest in units of a twentieth of an inch. */
    /** Shirts that are colored all over rather than printed on the chest. The body and the sleeves both use this. */
    const dyeTee = (art: Art, print: PrintId) => {
      const { w, h } = art.size, c = art.c, onArm = w === ARM_SHEET.w, dyed = art.tint(REF.tee), dark = hueOf(dyed).light < 0.45, contrast = dark ? '#eee6d8' : '#2c3a63', perInch = h / (art.size.high - art.size.low);
      if (print === 'stripe') { const EVERY = 1.35, THICK = 0.5, TOP = onArm ? 58.5 : 55.6; for (let y = 30; y < TOP; y += EVERY) { c.globalAlpha = 0.92; c.fillStyle = contrast; c.fillRect(0, artY(art.size, y + THICK), w, THICK * perInch); } c.globalAlpha = 1; }
      if (print === 'ringer') { const ink = dark ? '#e8ddc8' : '#a83a32', band = onArm ? art.material.endsWith('|long') ? box(0, TURN, 34, TEE_CUFF_Y + 1.3) : box(0, TURN, 45, 48.4) : box(0, TURN, 58.2, 60); fillWeave(art, 'rib', '#ffffff', band); c.globalAlpha = 0.88; area(art, c, band, ink); c.globalAlpha = 1; }
      if (print === 'pocket' && !onArm) { const [a, b, low, top] = [FRONT - 0.78, FRONT - 0.34, 47.8, 52.2], pts = [[a, top], [a, low + 0.5], [(a + b) / 2, low], [b, low + 0.5], [b, top]], ink = dark ? 'rgba(255,255,255,.55)' : 'rgba(60,45,35,.6)'; area(art, art.k, pts, 'rgba(255,255,255,.3)'); area(art, c, pts, dark ? 'rgba(255,255,255,.07)' : 'rgba(70,50,35,.09)'); seam(art, [...pts, pts[0]], ink, 1, 0.3); line(art, c, [[a, top - 0.7], [b, top - 0.7]], ink, 1.6, [6, 3]); }
    };
    const WHOLE_TEE: PrintId[] = ['none', 'stripe', 'ringer', 'pocket'];
    const printOn = (art: Art, print: PrintId) => {
      if (WHOLE_TEE.includes(print)) { dyeTee(art, print); return; }
      const c = art.c, UNIT = 1 / 20, CHEST_RADIUS = 7.2, CHEST_Y = 50.6, dark = hueOf(art.tint(REF.tee)).light < 0.45, ink = dark ? '#f1e9dc' : '#26242a';
      c.save(); c.translate(artX(art.size, FRONT), artY(art.size, CHEST_Y)); c.scale((-art.size.w / TURN / CHEST_RADIUS) * UNIT, (art.size.h / (art.size.high - art.size.low)) * UNIT); // angles run right to left as you face him
      c.textAlign = 'center'; c.textBaseline = 'middle'; const words = (text: string, y: number, size: number, width: number) => { c.font = `${size}px "Dela Gothic One","Arial Black",sans-serif`; c.fillText(text, 0, y, width); };
      if (print === 'sun') {
        const glow = c.createLinearGradient(0, -62, 0, 40); glow.addColorStop(0, '#f2b13c'); glow.addColorStop(0.55, '#e2602a'); glow.addColorStop(1, '#a92f4a'); c.fillStyle = glow;
        c.save(); c.beginPath(); for (let y = -62, gap = 0; y < 44; gap += 1.5) { const tall = y < -10 ? 52 : Math.max(3, 14 - gap); c.rect(-60, y, 120, tall); y += tall + (y < -10 ? 0 : 2) + gap; } c.clip(); c.beginPath(); c.arc(0, -10, 52, 0, TURN); c.fill(); c.restore();
        c.fillStyle = ink; words('SLOW FADE', 62, 24, 150);
      } else if (print === 'words') { c.fillStyle = dark ? '#f08a3c' : '#c8332f'; words('PUNK', -27, 54, 160); words('BAND', 27, 54, 160); }
      else if (print === 'varsity') { c.fillStyle = dark ? '#e9b949' : '#2c4a86'; const ARCH = 9, text = 'SARTO'; c.font = '30px "Dela Gothic One","Arial Black",sans-serif'; [...text].forEach((l, i) => { const off = i - (text.length - 1) / 2; c.save(); c.translate(off * 29, -48 + (off * off * ARCH) / 4); c.rotate(off * 0.1); c.fillText(l, 0, 0); c.restore(); }); words('84', 26, 84, 130); }
      else if (print === 'mushroom') {
        for (const [x, y, size, cap] of [[-36, 16, 0.72, '#d9983a'], [36, 20, 0.62, '#8a5a9c'], [0, 0, 1.15, '#c8402f']] as const) {
          c.save(); c.translate(x, y); c.scale(size, size); c.fillStyle = '#efe0c4'; c.strokeStyle = '#3a2a26'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-8, 25, -15, 44); c.quadraticCurveTo(0, 52, 15, 44); c.quadraticCurveTo(8, 25, 10, -4); c.fill(); c.stroke();
          c.fillStyle = cap; c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-42, -58, 42, -58, 44, 0); c.quadraticCurveTo(0, 14, -44, 0); c.fill(); c.stroke(); for (const [dx, dy, r] of [[-20, -16, 7], [4, -30, 8], [24, -13, 6], [1, -8, 4.5]]) blob(c, dx, dy, r, r * 0.85, 0, '#f7ecd8'); c.restore();
        }
        c.fillStyle = dark ? '#8fae6d' : '#5f8a4f'; for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(i * 9 - 4, 56); c.lineTo(i * 9 + (i % 2) * 5, 40 - (i % 3) * 3); c.lineTo(i * 9 + 4, 56); c.fill(); }
      } else if (print === 'wave') {
        blob(c, 24, -24, 24, 24, 0, '#e2603a'); c.save(); c.beginPath(); c.rect(-66, -70, 132, 120); c.clip();
        for (const [lift, color] of [[0, '#23406e'], [12, '#3f78a8'], [23, '#8fbfd0']] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(-66, 52); c.lineTo(-66, 4 + lift); c.bezierCurveTo(-50, -52 + lift, -6, -62 + lift, 14, -26 + lift); c.bezierCurveTo(2, -32 + lift, -16, -24 + lift, -12, -2 + lift); c.bezierCurveTo(-8, 22 + lift, 34, 24 + lift, 66, 8 + lift); c.lineTo(66, 52); c.fill(); }
        c.restore(); for (const [x, y, r] of [[14, -26, 7], [6, -34, 6], [-5, -40, 6.5], [-18, -42, 5], [20, -17, 4.5], [27, -30, 2.6], [22, -39, 2.2]]) blob(c, x, y, r, r, 0, '#f6f0e2'); c.fillStyle = ink; words('HIGH TIDE', 66, 21, 140);
      }
      else {
        const PETALS = 9; c.fillStyle = dark ? '#f6efe2' : '#e7a4bd'; for (let i = 0; i < PETALS; i++) { const a = (i / PETALS) * TURN; c.beginPath(); c.ellipse(Math.cos(a) * 40, Math.sin(a) * 40, 24, 16, a, 0, TURN); c.fill(); }
        c.fillStyle = '#f0b429'; c.beginPath(); c.arc(0, 0, 33, 0, TURN); c.fill();
        c.fillStyle = c.strokeStyle = '#2a2226'; for (const x of [-11, 11]) { c.beginPath(); c.ellipse(x, -7, 3.6, 6.5, 0, 0, TURN); c.fill(); } c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 3, 15, 0.25, Math.PI - 0.25); c.stroke();
      }
      c.restore();
      const CRACKS = 5000; if (print !== 'daisy' && print !== 'mushroom') for (let i = 0; i < CRACKS; i++) { c.fillStyle = art.tint(REF.tee) + '66'; c.fillRect(artX(art.size, FRONT - 0.62 + art.rnd() * 1.24), artY(art.size, 46.8 + art.rnd() * 7.2), 2, 1.2); } // ink breaks up a little on the weave
    };
    // Puffer: rows of down held by stitched lines. The rows line up across body and sleeves.
    const BAFFLE = 2.75, baffleY = (n: number) => BOMBER_HEM_Y + n * BAFFLE, plump = (y: number) => Math.abs(Math.sin((Math.PI * (y - BOMBER_HEM_Y)) / BAFFLE)) ** 0.6;
    const quiltRows = (art: Art) => {
      fillWeave(art, 'nylon', REF.puffer);
      for (let n = -2; n < 8; n++) {
        const y = baffleY(n); line(art, art.c, ring(y), 'rgba(0,0,0,.5)', 5); line(art, art.k, ring(y), '#000', 7);
        for (let i = 0; i < 150; i++) { const a = art.rnd() * TURN, up = art.rnd() < 0.5 ? 1 : -1, reach = 0.2 + art.rnd() ** 2 * 0.9, lean = (art.rnd() - 0.5) * 0.07;
          // Each pucker is drawn as three overlapping strokes, so it fades out as it leaves the seam
          for (const part of [0.35, 0.65, 1]) for (const [ctx, alpha] of [[art.c, 0.05], [art.k, 0.13]] as const) { line(art, ctx, [[a, y], [a + lean * part, y + up * reach * part]], `rgba(0,0,0,${alpha})`, 7); line(art, ctx, [[a + 0.014, y], [a + 0.014 + lean * part, y + up * reach * part]], `rgba(255,255,255,${alpha * 0.6})`, 6); } }
      }
    };
    /** A zip up each front edge, done up or not. */
    const frontZip = (art: Art, edge: (y: number) => number, low: number, tape: string) => { for (const s of [1, -1]) { line(art, art.c, alongEdge(edge, s, 0.02, low, 59), tape, 16); line(art, art.c, alongEdge(edge, s, 0.012, low, 59), 'rgba(255,255,255,.4)', 6, [3, 2.5]); line(art, art.k, alongEdge(edge, s, 0.012, low, 59), '#fff', 7, [3, 2.5]); } };
    const slitPocket = (art: Art, a0: number, y0: number, a1: number, y1: number, color: string) => { const path = [[a0, y0], [a1, y1]]; line(art, art.c, path, color, 13); line(art, art.c, path, 'rgba(0,0,0,.55)', 4); line(art, art.k, path, '#fff', 14); line(art, art.k, path, '#000', 4); };
    /** What goes with each fleece color: three pattern colors, one pale color, and the nylon used for the zip, pocket and edges. */
    const FLEECE_COLORS: Record<string, string[]> = {
      Oatmeal: ['#1f6f73', '#c9582f', '#dfa136', '#f6f0e2', '#27365c'], Navy: ['#c8432f', '#2f8f91', '#e3a93c', '#efe6d2', '#c8432f'], Forest: ['#d9772f', '#7fb0a4', '#e6bd55', '#efe6d2', '#4b2f63'],
      Purple: ['#1fa39a', '#e0568c', '#f0b83f', '#f1e9dc', '#1f8f93'], Brick: ['#27365c', '#e2a640', '#4f8f86', '#f3e8d3', '#27365c'], Black: ['#e0457b', '#23a5a0', '#f1c232', '#efece4', '#4a4ab0'],
    };
    const fleeceColors = (art: Art) => { const own = rgb(art.tint(REF.fleece)), far = (c: string) => rgb(c).reduce((sum, v, i) => sum + (v - own[i]) ** 2, 0); return FLEECE_COLORS[[...ITEMS.fleece.colors].sort((a, b) => far(a.color) - far(b.color))[0].name]; };
    /** Curly pile, as a see-through repeat of tiny loops: one tile that shades the color, and one for the relief. */
    const pileTiles = (() => {
      const SIDE = 256, LOOPS = 2600, rnd = dice(LOOPS);
      const tiles = [board(SIDE, SIDE), board(SIDE, SIDE)], [c, k] = tiles.map(t => t.getContext('2d')!);
      for (let i = 0; i < LOOPS; i++) { const x = rnd() * SIDE, y = rnd() * SIDE, size = 2.2 + rnd() * 2.4, from = rnd() * TURN; for (const dx of [-SIDE, 0, SIDE]) for (const dy of [-SIDE, 0, SIDE]) { if (x + dx < -8 || x + dx > SIDE + 8 || y + dy < -8 || y + dy > SIDE + 8) continue; for (const [g, dark, pale] of [[c, 0.15, 0.075], [k, 0.5, 0.6]] as const) for (const [shift, style] of [[1.3, `rgba(0,0,0,${dark})`], [0, `rgba(255,255,255,${pale})`]] as const) { g.strokeStyle = style; g.lineWidth = 1.8; g.beginPath(); g.arc(x + dx + shift, y + dy + shift, size, from, from + 3.8); g.stroke(); } } }
      return tiles;
    })();
    /** Patterned pile fleece, drawn at the same heights on the body and the sleeves, so the pattern carries on across his arms. */
    const pileFleece = (art: Art, pattern: string) => {
      const { size, c, k } = art, onArm = size.w === ARM_SHEET.w, INCHES_ROUND = onArm ? 13 : 40, INCH = TURN / INCHES_ROUND, [one, two, three, pale] = fleeceColors(art), RAGGED = 0.035;
      fillWeave(art, 'jersey', REF.fleece);
      /** Fills a shape, with its edges broken up a little the way long pile blurs them. */
      const fuzzy = (pts: number[][], color: string) => area(art, c, pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], steps = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) / INCH, q[1] - p[1]) / 0.14)); return Array.from({ length: steps }, (_, n) => [lerp(p[0], q[0], n / steps) + (art.rnd() - 0.5) * 2 * RAGGED * INCH, lerp(p[1], q[1], n / steps) + (art.rnd() - 0.5) * 2 * RAGGED]); }), color);
      const disc = (a: number, y: number, r: number, color: string) => fuzzy(Array.from({ length: 24 }, (_, i) => [a + Math.cos((i / 24) * TURN) * r * INCH, y + Math.sin((i / 24) * TURN) * r]), color);
      if (pattern === 'mountains') {
        const LOW = 30, rays = 12, sun = (a: number, y: number) => { for (let i = 0; i < rays; i++) { const t = (i / rays) * TURN, at = (r: number, off: number) => [a + Math.cos(t + off) * r * INCH, y + Math.sin(t + off) * r]; fuzzy([at(1.75, -0.1), at(2.4, 0), at(1.75, 0.1)], three); } disc(a, y, 1.45, three); };
        for (const a of onArm ? [FRONT + Math.PI] : [BACK, FRONT + 0.98]) sun(a, onArm ? 52.6 : a === BACK ? 53 : 53.6);
        // Three ranges, each in front of the one before: how many peaks go round, how high they reach and dip, and their color
        const ranges: [number, number, number, string, boolean][] = onArm ? [[3, 50.4, 46.6, two, true], [4, 46.2, 43.6, one, false], [3, 42.6, 40.6, pale, false]] : [[8, 51, 46.4, two, true], [11, 46.4, 43.4, one, false], [9, 42.6, 40.6, pale, false]];
        for (const [count, top, dip, color, snowy] of ranges) {
          const wide = TURN / count, peaks = Array.from({ length: count }, (_, i) => ({ a: (i + 0.5) * wide, y: top - (i % 3 === 1 ? 1.3 : i % 3 === 2 ? 0.5 : 0) }));
          fuzzy([[0, LOW], [0, dip], ...peaks.flatMap(q => [[q.a, q.y], [q.a + wide / 2, dip]]), [TURN, LOW]], color);
          if (snowy) for (const { a, y } of peaks) { const CAP = 1.5, half = (wide / 2) * (CAP / (y - dip)); fuzzy([[a, y], [a + half, y - CAP], [a + half * 0.4, y - CAP * 0.72], [a, y - CAP * 1.15], [a - half * 0.4, y - CAP * 0.72], [a - half, y - CAP]], pale); }
        }
      }
      if (pattern === 'zigzag') {
        const count = onArm ? 6 : 18, wide = TURN / count, REPEAT = 7.4, stripe = (y: number, tall: number, color: string) => fuzzy(box(0, TURN, y, y + tall), color);
        const zigzag = (y: number, tall: number, thick: number, color: string) => { const edge = Array.from({ length: count * 2 + 1 }, (_, i) => [(i * wide) / 2, y + (i % 2 ? tall : 0)]); fuzzy([...edge, ...edge.map(([a, h]) => [a, h + thick]).reverse()], color); };
        const diamond = (a: number, y: number, r: number, color: string) => fuzzy([[a, y - r], [a + r * 0.42 * wide, y], [a, y + r], [a - r * 0.42 * wide, y]], color);
        for (let y = 31.4; y < 60; y += REPEAT) {
          stripe(y, 0.55, one); stripe(y + 0.8, 0.22, pale); zigzag(y + 1.45, 0.95, 0.42, two); zigzag(y + 5.0, -0.95, 0.42, two); stripe(y + 6.3, 0.22, pale); stripe(y + 6.75, 0.3, one);
          for (let i = 0; i < count; i++) { const a = i * wide; diamond(a, y + 3.42, 1.05, three); diamond(a, y + 3.42, 0.55, one); diamond(a + wide / 2, y + 3.42, 0.3, pale); }
        }
      }
      if (pattern === 'nineties') {
        const across = onArm ? 4 : 12, STEP = 3.1, colors = [one, two, three, pale]; let n = 0;
        for (let row = 0, y = 32; y < 60; y += STEP, row++) for (let i = 0; i < across; i++, n++) {
          const a = ((i + (row % 2 ? 0.5 : 0) + (art.rnd() - 0.5) * 0.3) * TURN) / across, h = y + (art.rnd() - 0.5) * 0.7, tilt = art.rnd() * TURN, color = colors[(n * 3 + row) % 4], other = colors[(n * 3 + row + 1) % 4], at = (x: number, z: number) => [a + (Math.cos(tilt) * x - Math.sin(tilt) * z) * INCH, h + Math.sin(tilt) * x + Math.cos(tilt) * z], kind = (n + row * 2) % 5;
          if (kind === 0) fuzzy([at(-1, -0.8), at(1, -0.8), at(0, 1)], color);
          if (kind === 1) { const wave = Array.from({ length: 29 }, (_, j) => { const t = j / 14 - 1; return [t * 1.35, Math.sin(t * 7.5) * 0.42]; }), HALF = 0.17; fuzzy([...wave.map(([x, z]) => at(x, z + HALF)), ...wave.map(([x, z]) => at(x, z - HALF)).reverse()], color); }
          if (kind === 2) { disc(a, h, 0.85, color); disc(a, h, 0.4, other); }
          if (kind === 3) for (const x of [-0.6, 0, 0.6]) fuzzy([at(x - 0.14, -0.7), at(x + 0.14, -0.7), at(x + 0.14, 0.7), at(x - 0.14, 0.7)], color);
          if (kind === 4) { fuzzy([at(-0.9, -0.2), at(0.9, -0.2), at(0.9, 0.2), at(-0.9, 0.2)], color); fuzzy([at(-0.2, -0.9), at(0.2, -0.9), at(0.2, 0.9), at(-0.2, 0.9)], color); }
        }
      }
      const all = box(0, TURN, size.low, size.high); area(art, c, all, c.createPattern(pileTiles[0], 'repeat')!); k.fillStyle = '#808080'; k.fillRect(0, 0, size.w, size.h); area(art, k, all, k.createPattern(pileTiles[1], 'repeat')!);
    };
    /** Smooth nylon sewn over the pile. */
    const nylonOn = (art: Art, pts: number[][], color: string) => { const loop = [...pts, pts[0]]; line(art, art.c, loop, 'rgba(0,0,0,.4)', 9); area(art, art.c, pts, color); area(art, art.k, pts, '#b0b0b0'); line(art, art.c, loop, 'rgba(255,255,255,.35)', 1.6, [5, 3], 4); };
    const ART: Record<string, { body: Stage[]; arm: Stage[] }> = {
      fleece: { body: [art => {
          pileFleece(art, art.material); const [, , , pale, nylon] = fleeceColors(art), edge = art.shut ? () => PANEL_PULL + SHELL_SHUT : bomberGap, BINDING = 0.8, ZIP_BAND = 0.075;
          for (const s of [1, -1]) nylonOn(art, [...alongEdge(edge, s, -0.02, 34, 60), ...alongEdge(edge, s, ZIP_BAND, 34, 60).reverse()], nylon); frontZip(art, edge, 34, '#17171b');
          nylonOn(art, box(0, TURN, 30, BOMBER_END_Y + BINDING), nylon);
          for (const z of SHELL_ZIPS) { line(art, art.c, z, nylon, 30); line(art, art.k, z, '#b0b0b0', 30); line(art, art.c, z, '#15161b', 13); line(art, art.c, z, 'rgba(255,255,255,.45)', 3, [3, 3]); }
          // Chest pocket on his left: a nylon patch with a zip along the top, a pull and a blank label
          const [from, to] = [FRONT - 1.2, FRONT - 0.72], pocket = box(from, to, 47.6, 52); nylonOn(art, pocket, nylon); line(art, art.c, [[from + 0.03, 51.3], [to - 0.03, 51.3]], '#15161b', 10); line(art, art.c, [[from + 0.03, 51.3], [to - 0.03, 51.3]], 'rgba(255,255,255,.5)', 3, [3, 3]);
          line(art, art.c, [[to - 0.06, 51.2], [to - 0.06, 50.2]], pale, 5); area(art, art.c, box(from + 0.06, from + 0.24, 48.3, 49.1), pale);
        }, art => { pilling(art, box(0, TURN, 38, 58), 700); edgeWear(art, ring(BOMBER_END_Y + 0.8), '#e6dcc8', 0.3); }],
        arm: [art => { pileFleece(art, art.material); nylonOn(art, box(0, TURN, 33, 36.5), fleeceColors(art)[4]); }, art => pilling(art, box(0, TURN, 36, 50), 260)] },
      puffer: { body: [art => {
          quiltRows(art); frontZip(art, art.shut ? () => PANEL_PULL + SHELL_SHUT : bomberGap, 36, '#17171b');
          for (const s of [1, -1]) slitPocket(art, FRONT + s * 0.92, 41, FRONT + s * 1.05, 45.4, '#17171b');
        }, art => crinkle(art, FRONT, 46, 6, 14, 60, 0.4, '#5a5a62', 0.3)],
        arm: [quiltRows, art => crinkle(art, FRONT, 45, 5, 10, 30, 0.4, '#5a5a62', 0.3)] },
      rain: { body: [art => {
          const edge = art.shut ? () => PANEL_PULL + SHELL_SHUT : choreGap;
          fillWeave(art, 'nylon', REF.rain); clouds(art, ['#e27a45', '#c9551f'], 30, 5, 0.08);
          const yoke = [[0, 51.8], [0.8, 50.2], [FRONT, 49.6], [Math.PI - 0.8, 50.2], [Math.PI, 51.8], [BACK, 52.4], [TURN, 51.8]]; area(art, art.c, [...yoke, [TURN, 60], [0, 60]], 'rgba(20,16,30,.32)');
          for (const path of [yoke, ...SEAM_SIDES.map(a => [[a, 32], [a, 51.8]])]) { line(art, art.c, path, 'rgba(0,0,0,.38)', 3); line(art, art.k, path, '#000', 5); }
          frontZip(art, edge, 33, '#1c1c21'); slitPocket(art, 1.02, 52.2, 0.86, 47.4, '#1c1c21'); // his left chest
          for (const s of [1, -1]) slitPocket(art, FRONT + s * 0.98, 36.6, FRONT + s * 1.16, 42, '#1c1c21');
          for (const up of [0.9]) { line(art, art.c, ring(RAIN_HEM_Y + up), 'rgba(0,0,0,.3)', 2.5); line(art, art.k, ring(RAIN_HEM_Y + up), '#000', 4); }
          area(art, art.c, box(BACK - 0.12, BACK + 0.12, 54.4, 54.9), '#eef0f2');
        }, art => { crinkle(art, FRONT, 44, 6, 12, 50, 0.5, '#eda27c', 0.3); clouds(art, ['#b4491a'], 30, 4, 0.12); }],
        arm: [art => { fillWeave(art, 'nylon', REF.rain); clouds(art, ['#e27a45', '#c9551f'], 14, 5, 0.08); line(art, art.c, ring(52.6, 0.6), 'rgba(0,0,0,.38)', 3); line(art, art.k, ring(52.6, 0.6), '#000', 5);
          const tab = box(0.3, 1.5, 36.6, 37.7); area(art, art.c, tab, 'rgba(20,16,30,.5)'); area(art, art.k, tab, 'rgba(255,255,255,.6)'); line(art, art.c, ring(36.3), 'rgba(0,0,0,.35)', 3); }, art => crinkle(art, FRONT, 45, 4, 9, 36, 0.5, '#eda27c', 0.3)] },
      hoodie: { body: [art => {
          const thread = '#6c6b71'; sweatCloth(art);
          for (const a of SEAM_SIDES) seam(art, [[a, 34], [a, 52]], thread, 2, 0.2);
          // Kangaroo pocket: one wide pouch with slanted openings for the hands
          const pouch = [[0.62, 39.8], [-0.62, 39.8], [-0.62, 42], [-0.36, 46.4], [0.36, 46.4], [0.62, 42]].map(([a, y]) => [FRONT + a, y]); patch(art, pouch, thread, 'rgba(0,0,0,.4)');
          for (const s of [1, -1]) line(art, art.c, [[FRONT + s * 0.63, 42], [FRONT + s * 0.37, 46.4]], 'rgba(0,0,0,.45)', 7);
          fillWeave(art, 'rib', '#838287', box(0, TURN, 34, FISHERMAN_HEM_Y + 2.4)); seam(art, ring(FISHERMAN_HEM_Y + 2.4), thread, 1, 0.5);
        }, art => { pilling(art, box(0, TURN, 36, 52), 700); clouds(art, ['#a9a8ad', '#9a999f'], 60, 5, 0.2); edgeWear(art, ring(FISHERMAN_HEM_Y + 2.4), '#b5b4b9', 0.5); }],
        arm: [art => { sweatCloth(art); seam(art, ring(54.2, 0.5), '#6c6b71', 2, 0.3); fillWeave(art, 'rib', '#838287', box(0, TURN, 33, 38.2)); seam(art, ring(38.2), '#6c6b71', 1, 0.5); }, art => { pilling(art, box(0, TURN, 34, 50), 240); clouds(art, ['#a9a8ad'], 24, 4, 0.2); }] },
      shell: { body: [art => {
          const { shut } = art, edge = shut ? () => PANEL_PULL + SHELL_SHUT : bomberGap, tape = '#8a919d';
          fillWeave(art, 'nylon', REF.shell); clouds(art, ['#bcc2cb', '#979eaa'], 40, 5, 0.12);
          // Darker panels over the shoulders and down the sides, joined with smooth taped seams
          for (const p of [[[0, 51.4], [FRONT, 53], [Math.PI, 51.4], [BACK, 53.4], [TURN, 51.4], [TURN, 60], [0, 60]]]) area(art, art.c, p, 'rgba(12,14,22,.3)');
          for (const path of [[[0, 51.4], [FRONT, 53], [Math.PI, 51.4], [BACK, 53.4], [TURN, 51.4]], ...[1, -1].map(s => [[FRONT + s * 1.32, 37], [FRONT + s * 1.18, 46], [FRONT + s * 1.42, 51.8]])]) { line(art, art.c, path, tape, 9); line(art, art.k, path, 'rgba(255,255,255,.5)', 10); line(art, art.c, path, 'rgba(0,0,0,.35)', 1.6, [], 5); }
          for (const z of SHELL_ZIPS) { line(art, art.c, z, '#15161b', 15); line(art, art.k, z, '#fff', 17); line(art, art.c, z, 'rgba(255,255,255,.45)', 3, [3, 3]); }
          for (const s of [1, -1]) { line(art, art.c, alongEdge(edge, s, 0.02, 36, 59), '#15161b', 16); line(art, art.c, alongEdge(edge, s, 0.012, 36, 59), 'rgba(255,255,255,.55)', 7, [3, 2.5]); line(art, art.k, alongEdge(edge, s, 0.012, 36, 59), '#fff', 8, [3, 2.5]); }
          area(art, art.c, box(BACK - 0.5, BACK + 0.5, 51.6, 52), '#f3f5f7'); // reflective strip
          line(art, art.c, ring(BOMBER_HEM_Y), 'rgba(0,0,0,.4)', 4); line(art, art.k, ring(BOMBER_HEM_Y), '#000', 6);
        }, art => crinkle(art, FRONT, 46, 5, 12, 60, 0.6, '#d9dee6', 0.35)],
        arm: [art => { fillWeave(art, 'nylon', REF.shell); clouds(art, ['#bcc2cb', '#979eaa'], 20, 5, 0.12); for (const y of [54, 45.2]) { line(art, art.c, ring(y, 0.4), '#8a919d', 9); line(art, art.k, ring(y, 0.4), 'rgba(255,255,255,.5)', 10); } line(art, art.c, ring(38), 'rgba(0,0,0,.45)', 4); line(art, art.k, ring(38), '#000', 6); }, art => crinkle(art, FRONT, 45, 4, 9, 40, 0.5, '#d9dee6', 0.35)] },
      duster: { body: [art => {
          drape(art); for (const a of SEAM_SIDES) seam(art, [[a, 10], [a, 52]], '#1b1a1e', 0, 0.1); seam(art, [[BACK, 10], [BACK, 58]], '#1b1a1e', 0, 0.1);
          for (const s of [1, -1]) line(art, art.c, [[FRONT + s * 1.2, 35], [FRONT + s * 1.28, 41.5]], 'rgba(0,0,0,.5)', 6); // pockets hidden in the side panels
        }, art => { edgeWear(art, ring(DUSTER_HEM_Y + 3), '#4c4a50', 0.3); clouds(art, ['#4a484f'], 40, 5, 0.16); }],
        arm: [art => { drape(art); seam(art, ring(54, 0.5), '#1b1a1e', 0, 0.1); }, art => clouds(art, ['#4a484f'], 20, 4, 0.16)] },
      tank: {
        body: [art => {
          fillWeave(art, 'rib', REF.tank); for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], '#cfc9c0', 0, 0.12);
          for (const up of [0.75, 0.95]) line(art, art.c, ring(LONG_HEM_Y + up), 'rgba(120,105,90,.4)', 1.5, [5, 3]);
          cutTank(art);
        }],
        arm: [art => fillWeave(art, 'rib', REF.tank)], // never seen, since a tank has no sleeves
      },
      tee: {
        body: [art => {
          fillWeave(art, 'jersey', SHIRTS.tee.color); fillWeave(art, 'rib', '#d8cfc4', box(0, TURN, 58.2, 60)); seam(art, ring(58.2), '#c9c0b4', 1, 0.2);
          for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], '#cfc6ba', 0, 0.12);
          for (const up of [0.75, 0.95]) line(art, art.c, ring(LONG_HEM_Y + up), 'rgba(120,105,90,.4)', 1.5, [5, 3]);
          printOn(art, art.material.split('|')[1] as PrintId);
        }],
        arm: [art => { fillWeave(art, 'jersey', SHIRTS.tee.color); for (const y of art.material.endsWith('|long') ? [TEE_CUFF_Y + 0.8, TEE_CUFF_Y + 1] : [48.2, 48.4]) line(art, art.c, ring(y), 'rgba(120,105,90,.4)', 1.5, [5, 3]); dyeTee(art, art.material.split('|')[1] as PrintId); }],
      },
      oxford: {
        body: [art => {
          const thread = 'rgba(235,243,252,.9)';
          shirting(art); clouds(art, ['#ffffff', '#7e9fca'], 40, 6, 0.08);
          for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 1, 0.45);
          // Button strip, chest pocket, back yoke and box pleat
          area(art, art.k, box(FRONT - 0.12, FRONT + 0.12, 30, 59), 'rgba(255,255,255,.35)');
          for (const s of [1, -1]) seam(art, [[FRONT + s * 0.125, 30], [FRONT + s * 0.125, 44], [FRONT + s * 0.125, 59]], thread, 1, 0.35);
          const pocket = [[0.72, 52.6], [0.72, 48.9], [0.95, 48.3], [1.18, 48.9], [1.18, 52.6]];
          area(art, art.k, pocket, 'rgba(255,255,255,.3)'); seam(art, pocket, thread, 1, 0.3); seam(art, [[0.72, 52.6], [1.18, 52.6]], thread, 0, 0.1); line(art, art.c, [[0.72, 51.9], [1.18, 51.9]], thread, 1.6, [6, 3]);
          seam(art, [[Math.PI + 0.25, 55], [TURN - 0.25, 55]], thread, 1, 0.4);
          for (const s of [1, -1]) { line(art, art.c, [[BACK + s * 0.09, 55], [BACK + s * 0.13, 30]], 'rgba(30,50,90,.22)', 4); line(art, art.k, [[BACK + s * 0.09, 55], [BACK + s * 0.13, 30]], 'rgba(0,0,0,.6)', 5); }
          for (let y = 57.2; y > 30; y -= SHIRT_BUTTON_GAP) line(art, art.c, [[FRONT, y - 0.32], [FRONT, y + 0.32]], 'rgba(50,75,115,.5)', 2.5);
          line(art, art.c, Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * TURN; return [a, LONG_HEM_Y + 0.35 + 2 * Math.cos(a) ** 2]; }), thread, 1.6, [6, 3]);
        }, art => {
          // Faint creases once it has been worn a few times
          crinkle(art, FRONT, 43.5, 2.4, 6, 26, 0.5, '#ffffff', 0.1); crinkle(art, BACK, 43, 2.6, 7, 30, -0.4, '#ffffff', 0.1);
          for (const [a, s] of [[0.5, -1], [Math.PI - 0.5, 1], [Math.PI + 0.5, -1], [TURN - 0.5, 1]]) crinkle(art, a, 49.5, 0.8, 5, 12, s * 1.6, '#ffffff', 0.1);
        }, art => {
          // The creases that show it has been sat in and not ironed since
          crinkle(art, FRONT, 43.5, 2.4, 6, 26, 0.5, '#ffffff', 0.32); crinkle(art, BACK, 43, 2.6, 7, 30, -0.4, '#ffffff', 0.32);
          for (const [a, s] of [[0.5, -1], [Math.PI - 0.5, 1], [Math.PI + 0.5, -1], [TURN - 0.5, 1]]) crinkle(art, a, 49.5, 0.8, 5, 12, s * 1.6, '#ffffff', 0.35);
        }],
        arm: [art => {
          const thread = 'rgba(235,243,252,.9)';
          shirting(art); clouds(art, ['#ffffff', '#7e9fca'], 20, 5, 0.08);
          seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 1, 0.35);
          if (art.material.endsWith('|cuffed')) { for (const up of [ROLL_HIGH / 2, ROLL_HIGH]) { const at = CUFFED_SLEEVE_Y + up; line(art, art.c, ring(at + 0.06), 'rgba(12,14,24,.3)', 7); line(art, art.k, ring(at), 'rgba(0,0,0,.8)', 6); } line(art, art.c, ring(CUFFED_SLEEVE_Y + 0.25), thread, 1.6, [6, 3]); return; }
          if (art.material.endsWith('|short')) { line(art, art.c, ring(SHORT_SLEEVE_Y + 0.9), thread, 1.6, [6, 3]); return; }
          area(art, art.k, box(0, TURN, 33.5, 37.2), 'rgba(255,255,255,.3)'); seam(art, ring(37.2), thread, 1, 0.7); line(art, art.c, ring(35.6), thread, 1.6, [6, 3]);
          for (const s of [-0.18, 0.18]) seam(art, [[BACK + 0.6 + s, 37.2], [BACK + 0.6 + s, 41.5]], thread, 0, 0.2);
        }, art => {
          crinkle(art, FRONT, 45, 3, 5, 26, 0.5, '#ffffff', 0.12); crinkle(art, BACK, 45, 2.6, 6, 14, 0.8, '#ffffff', 0.07); crinkle(art, 0, 39.5, 6, 3.5, 24, 0.4, '#ffffff', 0.09);
        }, art => {
          crinkle(art, FRONT, 45, 3, 5, 26, 0.5, '#ffffff', 0.4); crinkle(art, BACK, 45, 2.6, 6, 14, 0.8, '#ffffff', 0.25); crinkle(art, 0, 39.5, 6, 3.5, 24, 0.4, '#ffffff', 0.3);
        }],
      },
      cardigan: {
        body: [art => {
          shetland(art);
          for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], 'rgba(0,0,0,0)', 0, 0.1);
          for (const s of [1, -1]) {
            const pocket = box(FRONT + s * 0.42, FRONT + s * 1.05, 40.6, 45.2);
            area(art, art.k, pocket, 'rgba(255,255,255,.22)'); line(art, art.c, [...pocket, pocket[0]], 'rgba(10,20,12,.5)', 4); line(art, art.k, [...pocket, pocket[0]], 'rgba(0,0,0,.8)', 6);
            fillWeave(art, 'rib', '#3c5643', box(FRONT + s * 0.42, FRONT + s * 1.05, 44.4, 45.2));
          }
          fillWeave(art, 'rib', '#3c5643', box(0, TURN, 36, CARDIGAN_HEM_Y + RIB_HEIGHT)); line(art, art.c, ring(CARDIGAN_HEM_Y + RIB_HEIGHT), 'rgba(0,0,0,.3)', 3); line(art, art.k, ring(CARDIGAN_HEM_Y + RIB_HEIGHT), '#000', 4);
          // Ribbed button band: ridges that run up the front edge and round the neck
          const BAND_WIDTH = 0.17, RIDGES = 5;
          for (const s of [1, -1]) {
            const inner = alongEdge(knitGap(art.shut), s, -0.06, 36, 60), outerEdge = alongEdge(knitGap(art.shut), s, BAND_WIDTH, 36, 60).reverse();
            area(art, art.c, [...inner, ...outerEdge], art.tint('#415d49')); area(art, art.k, [...inner, ...outerEdge], '#a8a8a8');
            for (let r = 0; r <= RIDGES; r++) { const pts = alongEdge(knitGap(art.shut), s, (r / RIDGES) * BAND_WIDTH, 36, 60); line(art, art.c, pts, 'rgba(8,18,10,.5)', r === RIDGES ? 4 : 3); line(art, art.k, pts, '#000', r === RIDGES ? 6 : 4); }
          }
        }, art => fluff(art, 2600)],
        arm: [art => { shetland(art); fillWeave(art, 'rib', '#3c5643', box(0, TURN, 33, 39)); line(art, art.c, ring(39), 'rgba(0,0,0,.3)', 3); seam(art, ring(54.2, 0.5), 'rgba(0,0,0,0)', 0, 0.15); }, art => fluff(art, 900)],
      },
      crewneck: { body: [art => {
          fillWeave(art, art.material === 'merino' ? 'fineknit' : 'knit', MIDS.crewneck.color); for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], 'rgba(0,0,0,0)', 0, 0.1);
          fillWeave(art, 'rib', '#2b354f', box(0, TURN, 34, FISHERMAN_HEM_Y + RIB_HEIGHT)); line(art, art.c, ring(FISHERMAN_HEM_Y + RIB_HEIGHT), 'rgba(0,0,0,.28)', 2);
        }, art => fluff(art, 1800)],
        arm: [art => { fillWeave(art, art.material === 'merino' ? 'fineknit' : 'knit', MIDS.crewneck.color); fillWeave(art, 'rib', '#2b354f', box(0, TURN, 33, 38.2)); line(art, art.c, ring(38.2), 'rgba(0,0,0,.28)', 2); }, art => fluff(art, 700)],
      },
      fisherman: { body: [art => {
          const cables: [number, number, number, number?][] = [], ribs: number[] = [];
          for (const mid2 of [FRONT, BACK]) {
            cables.push([mid2, 0.24, 3.4, 0.3], [mid2, 0.1, 1.7, 0.6]); // open diamonds with a small rope down the middle
            for (const s of [1, -1]) { cables.push([mid2 + s * 0.52, 0.095, 1.9], [mid2 + s * 0.98, 0.095, 1.9]); ribs.push(mid2 + s * 0.35, mid2 + s * 0.69, mid2 + s * 0.81, mid2 + s * 1.15); }
          }
          aran(art, cables, ribs);
          fillWeave(art, 'rib', '#d3c6ac', box(0, TURN, 34, FISHERMAN_HEM_Y + 2.6)); line(art, art.c, ring(FISHERMAN_HEM_Y + 2.6), 'rgba(60,42,20,.35)', 4); line(art, art.k, ring(FISHERMAN_HEM_Y + 2.6), '#000', 5);
        }, art => { pilling(art, box(0, TURN, 36, 52), 900); clouds(art, ['#d2c4a6', '#e8dec9'], 40, 4, 0.14); }],
        arm: [art => {
          aran(art, [[0, 0.32, 1.9], [1.35, 0.22, 1.9], [TURN - 1.35, 0.22, 1.9]], [0.68, TURN - 0.68, 2.05, TURN - 2.05]);
          fillWeave(art, 'rib', '#d3c6ac', box(0, TURN, 33, 38.6)); line(art, art.c, ring(38.6), 'rgba(60,42,20,.35)', 3); line(art, art.k, ring(38.6), '#000', 5);
        }, art => pilling(art, box(0, TURN, 35, 50), 260)],
      },
      turtleneck: { body: [art => {
          fillWeave(art, 'fineknit', MIDS.turtleneck.color); fillWeave(art, 'rib', '#36353a', box(0, TURN, 34, TURTLENECK_HEM_Y + 1.8)); line(art, art.c, ring(TURTLENECK_HEM_Y + 1.8), 'rgba(0,0,0,.25)', 2);
        }, art => fluff(art, 2600)],
        arm: [art => { fillWeave(art, 'fineknit', MIDS.turtleneck.color); fillWeave(art, 'rib', '#36353a', box(0, TURN, 33, 37.6)); line(art, art.c, ring(37.6), 'rgba(0,0,0,.25)', 2); seam(art, ring(54.2, 0.5), 'rgba(0,0,0,0)', 0, 0.12); }, art => fluff(art, 900)],
      },
      trucker: { body: [
        art => {
          const isSuede = art.material === 'suede', COPPER = truckerThread(art);
          if (isSuede) suede(art, OUTERS.trucker.color); else { fillWeave(art, 'twill', OUTERS.trucker.color); clouds(art, ['#26365f', '#3c5085'], 50, 5, 0.14); }
          for (const path of TRUCKER_SEAMS) seam(art, path, COPPER, 2, 0.45);
          for (const a of SEAM_SIDES) seam(art, [[a, 38], [a, 52]], COPPER, 2, 0.4);
          for (const s of [1, -1]) for (const off of [0.03, 0.17]) seam(art, alongEdge(art.shut ? buttonedEdge : bomberGap, s, off, 38, 58), COPPER, 1, 0.35);
          line(art, art.c, ring(TRUCKER_HEM_Y + 0.22), COPPER, 1.7, [6, 3]);
          for (const p of TRUCKER_FLAPS) {
            line(art, art.c, [...p, p[0]], 'rgba(8,12,30,.55)', 8); if (!isSuede) area(art, art.c, p, art.c.createPattern(weaveTiles('twill', art.tint('#34477a'))[0], 'repeat')!); area(art, art.k, p, 'rgba(255,255,255,.4)');
            seam(art, [...p, p[0]], COPPER, 2, 0.3);
            const [a, y] = p[3], DOT = 0.2, dot = Array.from({ length: 14 }, (_, i) => [a + Math.cos((i / 14) * TURN) * DOT / 6.6, y + 0.55 + Math.sin((i / 14) * TURN) * DOT]);
            area(art, art.c, dot, 'rgb(196,128,74)'); area(art, art.k, dot, '#fff');
          }
        },
        art => {
          if (art.material === 'suede') { suedeWear(art, [ring(TRUCKER_HEM_Y + 0.1), ...[1, -1].map(s => alongEdge(art.shut ? buttonedEdge : bomberGap, s, 0.03, 38, 58)), ...TRUCKER_FLAPS.map(p => [...p, p[0]])], 0.4); return; }
          // Fades like jeans: a light wash all over, pale ridges on every seam, creases inside the waist
          const pale = '#9db8da', c = art.c;
          c.globalAlpha = 0.18; c.fillStyle = art.tint('#6f8fc0'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
          clouds(art, ['#7f9dcb', '#2b3c6c', '#6484b8'], 90, 5, 0.18);
          rub(art, FRONT, 55, 2.4, 3, pale, 0.45); rub(art, BACK, 54.5, 2, 3.4, pale, 0.5); rub(art, BACK, 46, 1, 6, pale, 0.3);
          for (const path of TRUCKER_SEAMS) edgeWear(art, path, pale, 0.38);
          for (const a of SEAM_SIDES) edgeWear(art, [[a, 38], [a, 52]], pale, 0.55);
          for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : bomberGap, s, 0.012, 38, 58), '#c5d6ec', 0.7); edgeWear(art, alongEdge(art.shut ? buttonedEdge : bomberGap, s, 0.17, 38, 58), pale, 0.45); }
          edgeWear(art, ring(TRUCKER_HEM_Y + 0.1), '#cfdef0', 0.9);
          // The copper thread outlasts the dye around it
          for (const path of [...TRUCKER_SEAMS, ...TRUCKER_FLAPS.map(p => [...p, p[0]])]) line(art, c, path, COPPER, 1.7, [6, 3], 4);
          for (const p of TRUCKER_FLAPS) { edgeWear(art, [...p, p[0]], '#cfdef0', 0.4); rub(art, p[3][0], 51.4, 0.2, 0.7, pale, 0.5); rub(art, p[3][0], 48, 0.22, 2, pale, 0.4); }
          crinkle(art, FRONT - 0.9, 44, 1.1, 8, 26, 0.6, '#c5d6ec', 0.4); crinkle(art, FRONT + 0.9, 44, 1.1, 8, 26, -0.6, '#c5d6ec', 0.4); crinkle(art, BACK, 43.5, 2.2, 8, 40, 0.4, '#c5d6ec', 0.4);
        },
        art => {
          if (art.material === 'suede') { suedeWear(art, [ring(TRUCKER_HEM_Y + 0.1)], 0.6); scuffs(art, 160, '#6f86bb'); return; }
          const c = art.c; c.globalAlpha = 0.24; c.fillStyle = art.tint('#a5bddb'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
          for (const path of TRUCKER_SEAMS) edgeWear(art, path, '#dfe9f5', 0.4);
          for (const p of TRUCKER_FLAPS) edgeWear(art, [...p, p[0]], '#f3f7fb', 0.6);
          edgeWear(art, ring(TRUCKER_HEM_Y + 0.1), '#ffffff', 1); crinkle(art, FRONT, 45, 4.4, 10, 50, 0.5, '#dfe9f5', 0.4);
        },
      ], arm: [
        art => { const COPPER = truckerThread(art); if (art.material === 'suede') suede(art, OUTERS.trucker.color); else { fillWeave(art, 'twill', OUTERS.trucker.color); clouds(art, ['#26365f', '#3c5085'], 24, 5, 0.14); } seam(art, ring(54, 0.5), COPPER, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], COPPER, 2, 0.4); seam(art, ring(TRUCKER_CUFF_Y), COPPER, 2, 0.45); line(art, art.c, ring(36), COPPER, 1.7, [6, 3]); },
        art => {
          if (art.material === 'suede') { suedeWear(art, [ring(35.95)], 0.5); return; }
          const pale = '#9db8da', c = art.c; c.globalAlpha = 0.18; c.fillStyle = art.tint('#6f8fc0'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; clouds(art, ['#7f9dcb', '#2b3c6c', '#6484b8'], 50, 4, 0.18);
          rub(art, BACK, 45, 1.4, 4, pale, 0.6); rub(art, FRONT, 53, 3, 3.5, pale, 0.35); edgeWear(art, ring(35.95), '#dfe9f5', 1); for (const path of [ring(TRUCKER_CUFF_Y), [[Math.PI, 33], [Math.PI, 55]], ring(54, 0.5)]) { edgeWear(art, path, pale, 0.4); line(art, c, path, COPPER, 1.7, [6, 3], 4); }
          crinkle(art, FRONT, 45.2, 3, 6, 40, 0.5, '#cfdef0', 0.6); crinkle(art, 0, 40.5, 6, 4, 28, 0.3, '#cfdef0', 0.4);
        },
        art => { if (art.material === 'suede') { suedeWear(art, [ring(35.95)], 0.7); scuffs(art, 60, '#6f86bb'); return; } const c = art.c; c.globalAlpha = 0.24; c.fillStyle = art.tint('#a5bddb'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; rub(art, BACK, 45, 0.9, 2.6, '#eef4fa', 0.7); edgeWear(art, ring(35.95), '#ffffff', 1); crinkle(art, FRONT, 45.2, 3.6, 7, 36, 0.5, '#eef4fa', 0.5); },
      ] },
      chore: { body: [
        art => {
          const thread = '#5d82c4';
          fillWeave(art, 'twill', OUTERS.chore.color); clouds(art, ['#2c4b8c', '#4a70b8'], 40, 6, 0.12);
          for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 2, 0.4);
          seam(art, [[BACK, 30], [BACK, 44], [BACK, 58]], thread, 1, 0.3); seam(art, ring(CHORE_HEM_Y + 0.8), thread, 1, 0.4);
          for (const s of [1, -1]) { seam(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.2, 30, 58), thread, 1, 0.35); line(art, art.c, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.03, 30, 58), thread, 1.6, [6, 3]); }
          for (const p of CHORE_POCKETS) {
            // A dark line under and beside each pocket reads as its thickness
            line(art, art.c, [...p, p[0]], 'rgba(8,16,45,.45)', 7); area(art, art.c, p, art.c.createPattern(weaveTiles('twill', art.tint('#4166b0'))[0], 'repeat')!); area(art, art.k, p, 'rgba(255,255,255,.4)');
            seam(art, [...p, p[0]], thread, 2, 0.35); const top = Math.max(...p.map(q => q[1])), as = p.map(q => q[0]);
            line(art, art.c, [[Math.min(...as), top - 1], [Math.max(...as), top - 1]], thread, 1.7, [6, 3]);
          }
        },
        art => {
          const pale = '#a9bfdd', c = art.c;
          c.globalAlpha = 0.2; c.fillStyle = art.tint('#7397d6'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
          clouds(art, ['#8fb0e6', '#3a5a9a', '#7d9fdc'], 90, 5, 0.16);
          rub(art, FRONT, 55, 2.2, 4, pale, 0.5); rub(art, BACK, 55, 2, 4, pale, 0.55); rub(art, BACK, 45, 1.2, 7, pale, 0.3);
          for (const a of SEAM_SIDES) edgeWear(art, [[a, 30], [a, 52]], pale, 0.55);
          edgeWear(art, [[BACK, 30], [BACK, 58]], pale, 0.5); edgeWear(art, ring(CHORE_HEM_Y + 0.15), '#dbe6f4', 0.9); edgeWear(art, ring(CHORE_HEM_Y + 0.8), pale, 0.5);
          for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.01, 30, 58), '#c3d2e8', 0.55); edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.2, 30, 58), pale, 0.45); }
          for (const p of CHORE_POCKETS) { edgeWear(art, [...p, p[0]], '#d3e0f1', 0.75); const top = Math.max(...p.map(q => q[1])), as = p.map(q => q[0]), mid2 = (Math.min(...as) + Math.max(...as)) / 2; rub(art, mid2, top - 0.6, 0.4, 1.6, '#c6d6ec', 0.7); }
          crinkle(art, FRONT - 0.8, 43, 1.2, 9, 26, 0.7, '#cddaf0', 0.4); crinkle(art, FRONT + 0.8, 43, 1.2, 9, 26, -0.7, '#cddaf0', 0.4); crinkle(art, BACK, 42, 2.4, 10, 46, 0.4, '#cddaf0', 0.4);
        },
        art => {
          const c = art.c; c.globalAlpha = 0.2; c.fillStyle = art.tint('#b9c8dd'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
          clouds(art, ['#c9d6e8', '#54719f', '#8a94a0'], 70, 4, 0.25);
          for (const p of CHORE_POCKETS) edgeWear(art, [...p, p[0]], '#f1f5fa', 0.9);
          // A visible repair by the hip: darker unfaded cloth held on with rows of running stitch
          const x0 = Math.PI + 0.45, x1 = x0 + 0.42; area(art, c, box(x0, x1, 38.5, 42.2), c.createPattern(weaveTiles('twill', art.tint('#2f4d8c'))[0], 'repeat')!); area(art, art.k, box(x0, x1, 38.5, 42.2), 'rgba(255,255,255,.35)');
          for (let y = 38.8; y < 42.2; y += 0.42) line(art, c, [[x0 + 0.03, y], [x1 - 0.03, y]], '#eef1ee', 1.8, [7, 6]);
          // Old paint and oil
          const SPLASHES = 70; for (let i = 0; i < SPLASHES; i++) { const near = art.rnd() < 0.6 ? 1.05 : 2.3; splash(art, near + (art.rnd() - 0.5) * 0.9, 33 + art.rnd() * 12, 0.006 + art.rnd() * 0.012, 0.05 + art.rnd() * 0.14); }
          rub(art, 2.3, 36.5, 0.2, 1.5, '#2b3346', 0.35); rub(art, 0.95, 38, 0.12, 1, '#2b3346', 0.3);
        }], arm: [
        art => { const thread = '#5d82c4'; fillWeave(art, 'twill', OUTERS.chore.color); clouds(art, ['#2c4b8c', '#4a70b8'], 20, 5, 0.12); seam(art, ring(54, 0.5), thread, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 2, 0.3); seam(art, ring(37.3), thread, 1, 0.45); },
        art => {
          const pale = '#a9bfdd', c = art.c; c.globalAlpha = 0.2; c.fillStyle = art.tint('#7397d6'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; clouds(art, ['#8fb0e6', '#3a5a9a', '#7d9fdc'], 50, 4, 0.16);
          rub(art, BACK, 45, 1.5, 4.5, '#a9bfdd', 0.4); rub(art, FRONT, 53, 3, 4, pale, 0.4); edgeWear(art, ring(36.15), '#e4ecf7', 1); edgeWear(art, ring(37.3), pale, 0.6); edgeWear(art, [[Math.PI, 33], [Math.PI, 55]], pale, 0.6); edgeWear(art, ring(54, 0.5), pale, 0.55);
          crinkle(art, FRONT, 45.2, 3, 6, 34, 0.5, '#d5e1f3', 0.55); crinkle(art, 0, 40, 6, 4, 26, 0.3, '#d5e1f3', 0.35);
        },
        art => { const c = art.c; c.globalAlpha = 0.2; c.fillStyle = art.tint('#b9c8dd'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; rub(art, BACK, 45, 1, 2.8, '#d3dfee', 0.5); edgeWear(art, ring(36.2), '#ffffff', 1); const SPLASHES = 26; for (let i = 0; i < SPLASHES; i++) splash(art, art.rnd() * TURN, 36 + art.rnd() * 9, 0.03 + art.rnd() * 0.05, 0.05 + art.rnd() * 0.12); },
      ] },
      barn: { body: [
        art => {
          const thread = '#c9a878', dark = 'rgba(35,22,10,.45)'; fillWeave(art, 'twill', OUTERS.barn.color); clouds(art, ['#9d7a4f', '#7a5a36'], 50, 5, 0.14);
          for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 2, 0.4);
          seam(art, [[Math.PI + 0.25, 53.5], [TURN - 0.25, 53.5]], thread, 2, 0.4); seam(art, ring(CHORE_HEM_Y + 0.8), thread, 1, 0.4);
          for (const s of [1, -1]) {
            seam(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.2, 30, 58), thread, 2, 0.35); line(art, art.c, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.03, 30, 58), thread, 1.6, [6, 3]);
            // Deep hand pockets with a flap, and a slanted hand-warmer opening above
            const a = FRONT + s * 0.62, b = FRONT + s * 1.36; patch(art, box(a, b, 32.8, 39.6), thread, dark); patch(art, box(a - s * 0.02, b + s * 0.02, 38, 40.6), thread, dark);
            line(art, art.c, [[FRONT + s * 0.78, 43], [FRONT + s * 1.02, 48]], dark, 8); for (const off of [0.05, -0.05]) line(art, art.c, [[FRONT + s * (0.78 + off), 43], [FRONT + s * (1.02 + off), 48]], thread, 1.7, [6, 3]);
          }
        },
        art => {
          const pale = '#c4a578'; clouds(art, ['#b08e60', '#7d5e3a', '#c0a075'], 90, 5, 0.24); for (const a of SEAM_SIDES) edgeWear(art, [[a, 30], [a, 52]], pale, 0.6);
          for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.01, 30, 58), pale, 0.8); edgeWear(art, box(FRONT + s * 0.6, FRONT + s * 1.38, 38, 40.6), pale, 0.9); rub(art, FRONT + s * 0.95, 38, 0.4, 1.8, pale, 0.6); }
          edgeWear(art, ring(CHORE_HEM_Y + 0.15), '#d8bf96', 0.9); crinkle(art, FRONT - 0.8, 44, 1.2, 9, 30, 0.7, pale, 0.45); crinkle(art, FRONT + 0.8, 44, 1.2, 9, 30, -0.7, pale, 0.45); crinkle(art, BACK, 43, 2.4, 10, 50, 0.4, pale, 0.45);
        },
        art => { clouds(art, ['#cdb288', '#5f4527'], 70, 4, 0.26); rub(art, 2.35, 36, 0.25, 1.8, '#3f2d1b', 0.5); rub(art, 0.9, 34.5, 0.2, 1.4, '#3f2d1b', 0.4); scuffs(art, 160, '#dcc7a2'); },
      ], arm: [
        art => { const thread = '#c9a878'; fillWeave(art, 'twill', OUTERS.barn.color); clouds(art, ['#9d7a4f', '#7a5a36'], 20, 5, 0.14); seam(art, ring(54, 0.5), thread, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 2, 0.3); seam(art, ring(38.6), thread, 2, 0.4); },
        art => { const pale = '#c4a578'; clouds(art, ['#b08e60', '#7d5e3a'], 50, 4, 0.24); rub(art, BACK, 45, 1.4, 4, pale, 0.6); edgeWear(art, ring(36.15), '#d8bf96', 1); edgeWear(art, ring(38.6), pale, 0.6); crinkle(art, FRONT, 45.2, 3, 6, 40, 0.5, pale, 0.55); },
        art => { rub(art, BACK, 45, 1, 2.6, '#d8bf96', 0.6); scuffs(art, 60, '#dcc7a2'); },
      ] },
      field: { body: [
        art => {
          const thread = '#767852', dark = 'rgba(16,18,8,.5)'; fillWeave(art, 'twill', OUTERS.field.color); clouds(art, ['#666846', '#4c4e32'], 50, 5, 0.14);
          for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 2, 0.4);
          seam(art, ring(FIELD_WAIST_Y + 0.5), thread, 1, 1); seam(art, ring(FIELD_WAIST_Y - 0.5), thread, 1, 1); seam(art, ring(CHORE_HEM_Y + 0.8), thread, 1, 0.5); seam(art, [[Math.PI + 0.25, 54], [TURN - 0.25, 54]], thread, 2, 0.4);
          for (const s of [1, -1]) {
            line(art, art.c, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.03, 30, 58), thread, 1.6, [6, 3]); seam(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.26, 30, 58), thread, 1, 0.35);
            // Four roomy pockets, each with a pointed flap
            for (const [a0, a1, low, top] of [[0.66, 1.18, 47.2, 51.6], [0.68, 1.36, 33.4, 40.4]]) {
              const a = FRONT + s * a0, b = FRONT + s * a1, m = (a + b) / 2, pad = s * 0.02;
              patch(art, box(a, b, low, top), thread, dark); patch(art, [[a - pad, top + 0.7], [b + pad, top + 0.7], [b + pad, top - 1.1], [m, top - 1.8], [a - pad, top - 1.1]], thread, dark);
            }
          }
        },
        art => {
          const pale = '#9a9b78'; clouds(art, ['#7d7f5c', '#8a8b68', '#4d4f34'], 90, 5, 0.26); for (const a of SEAM_SIDES) edgeWear(art, [[a, 30], [a, 52]], pale, 0.6);
          rub(art, BACK, 55, 2, 4, pale, 0.5); rub(art, FRONT, 55, 2.2, 4, pale, 0.4); edgeWear(art, ring(FIELD_WAIST_Y), pale, 0.5); edgeWear(art, ring(CHORE_HEM_Y + 0.15), '#b3b493', 0.9);
          for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.01, 30, 58), pale, 0.7); edgeWear(art, box(FRONT + s * 0.64, FRONT + s * 1.2, 50, 52.3), pale, 0.8); edgeWear(art, box(FRONT + s * 0.66, FRONT + s * 1.38, 39, 41.1), pale, 0.9); }
          crinkle(art, FRONT - 0.8, 44, 1.2, 9, 30, 0.7, pale, 0.45); crinkle(art, FRONT + 0.8, 44, 1.2, 9, 30, -0.7, pale, 0.45); crinkle(art, BACK, 43, 2.4, 10, 50, 0.4, pale, 0.45);
        },
        art => { clouds(art, ['#a6a785', '#6f7050'], 70, 4, 0.28); scuffs(art, 120, '#bdbd9d'); },
      ], arm: [
        art => { const thread = '#767852'; fillWeave(art, 'twill', OUTERS.field.color); clouds(art, ['#666846', '#4c4e32'], 20, 5, 0.14); seam(art, ring(54, 0.5), thread, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 2, 0.3); seam(art, ring(38), thread, 1, 0.5); },
        art => { const pale = '#9a9b78'; clouds(art, ['#7d7f5c', '#8a8b68'], 50, 4, 0.26); rub(art, BACK, 45, 1.4, 4, pale, 0.55); edgeWear(art, ring(36.15), '#b3b493', 1); edgeWear(art, ring(54, 0.5), pale, 0.5); crinkle(art, FRONT, 45.2, 3, 6, 40, 0.5, pale, 0.55); },
        art => { rub(art, BACK, 45, 1, 2.6, '#b3b493', 0.5); },
      ] },
      bomber: { body: [
        art => {
          const thread = '#46444e';
          fillWeave(art, 'nylon', OUTERS.bomber.color); clouds(art, ['#3a3942', '#1f1e23'], 40, 5, 0.16);
          for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], thread, 1, 0.45);
          for (const s of [1, -1]) { seam(art, [[FRONT + s * 0.75, 40.5], [FRONT + s * 1.02, 45.6]], thread, 1, 0.25); line(art, art.c, [[FRONT + s * 0.78, 41], [FRONT + s * 1.0, 45.2]], '#0f0e12', 5); }
          seam(art, [[Math.PI + 0.3, 54.5], [TURN - 0.3, 54.5]], thread, 1, 0.8); ribAndZip(art, '#1d1c21');
        },
        art => {
          clouds(art, ['#55514f', '#3f3d45', '#5c5650'], 90, 4, 0.2);
          for (const a of SEAM_SIDES) edgeWear(art, [[a, 39], [a, 52]], '#75706c', 0.5);
          for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.09, 38, 58), '#807a74', 0.6); edgeWear(art, [[FRONT + s * 0.75, 40.5], [FRONT + s * 1.02, 45.6]], '#8a837b', 0.3); }
          crinkle(art, FRONT - 0.85, 45, 1.2, 11, 30, 0.8, '#8b8680', 0.4); crinkle(art, FRONT + 0.85, 45, 1.2, 11, 30, -0.8, '#8b8680', 0.4); crinkle(art, BACK, 46, 2.6, 12, 50, 0.4, '#8b8680', 0.4);
          pilling(art, box(0, TURN, 37, BOMBER_HEM_Y + 0.4), 700);
        },
        art => { clouds(art, ['#7a7067', '#5d564f'], 60, 4, 0.24); edgeWear(art, ring(BOMBER_END_Y + 0.15), '#8f8983', 0.8); pilling(art, box(0, TURN, 37, BOMBER_HEM_Y + 0.4), 900); },
      ], arm: [
        art => { fillWeave(art, 'nylon', OUTERS.bomber.color); clouds(art, ['#3a3942', '#1f1e23'], 20, 5, 0.16); seam(art, ring(54, 0.5), '#46444e', 1, 0.45); seam(art, [[Math.PI, 38], [Math.PI, 55]], '#46444e', 1, 0.45); armRib(art, '#1d1c21'); },
        art => { clouds(art, ['#55514f', '#3f3d45', '#5c5650'], 50, 4, 0.22); rub(art, BACK, 45, 1.2, 3.5, '#6d6762', 0.6); edgeWear(art, ring(54, 0.5), '#75706c', 0.55); crinkle(art, FRONT, 45.2, 3.2, 8, 40, 0.5, '#8b8680', 0.5); pilling(art, box(0, TURN, 33.5, 38), 500); },
        art => { clouds(art, ['#7a7067', '#5d564f'], 30, 4, 0.24); edgeWear(art, ring(35.9), '#8f8983', 0.8); rub(art, BACK, 45, 0.8, 2.4, '#8a8178', 0.6); },
      ] },
      leather: { body: [
        art => {
          hide(art); const thread = '#6b4a31';
          for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], thread, 1, 0.5);
          seam(art, [[Math.PI + 0.2, 54.8], [TURN - 0.2, 54.8]], thread, 1, 0.4); for (const s of [1, -1]) seam(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.17, 39, 58), thread, 1, 0.35);
          for (const p of FLAP_POCKETS) for (const shape of p) { line(art, art.c, [...shape, shape[0]], 'rgba(10,4,2,.5)', 8); area(art, art.k, shape, 'rgba(255,255,255,.4)'); seam(art, [...shape, shape[0]], thread, 1, 0.3); }
          ribAndZip(art, '#2e1b14');
        },
        art => {
          // Rubbed places lose their dark top coat and show the tan underneath
          const tan = '#a8683a', c = art.c;
          clouds(art, ['#7d4526', '#8c5230', '#3a1c11'], 120, 4, 0.26);
          for (const a of SEAM_SIDES) edgeWear(art, [[a, 39], [a, 52]], tan, 0.7);
          edgeWear(art, [[Math.PI + 0.2, 54.8], [TURN - 0.2, 54.8]], tan, 0.7); rub(art, BACK, 53, 1.6, 4, '#8f532f', 0.6); rub(art, FRONT, 55, 2, 3, '#8f532f', 0.5);
          for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.08, 39, 58), '#c08350', 0.9); edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.17, 39, 58), tan, 0.6); }
          for (const p of FLAP_POCKETS) for (const shape of p) { edgeWear(art, [...shape, shape[0]], '#c08350', 0.85); rub(art, (shape[0][0] + shape[1][0]) / 2, (shape[0][1] + shape[2][1]) / 2, 0.35, 1.8, '#9a5c34', 0.55); }
          crinkle(art, FRONT - 0.85, 45, 1.3, 13, 50, 0.7, '#bd8252', 0.55); crinkle(art, FRONT + 0.85, 45, 1.3, 13, 50, -0.7, '#bd8252', 0.55); crinkle(art, BACK, 45, 2.8, 13, 90, 0.35, '#bd8252', 0.5);
          c.globalAlpha = 1;
        },
        art => {
          clouds(art, ['#b3764a', '#5a2f1c', '#c48b5c'], 90, 3, 0.26); scuffs(art, 260, '#d3a273');
          for (const s of [1, -1]) edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.08, 39, 58), '#e0b98c', 1);
          for (const p of FLAP_POCKETS) for (const shape of p) edgeWear(art, [...shape, shape[0]], '#dcb184', 1);
          crinkle(art, FRONT, 46, 4.5, 14, 90, 0.5, '#d9a878', 0.5); crinkle(art, BACK, 46, 2.8, 14, 70, 0.5, '#d9a878', 0.5); pilling(art, box(0, TURN, 37, BOMBER_HEM_Y + 0.4), 700);
        },
      ], arm: [
        art => { hide(art); seam(art, ring(54, 0.5), '#6b4a31', 1, 0.5); seam(art, [[Math.PI, 38], [Math.PI, 55]], '#6b4a31', 1, 0.4); armRib(art, '#2e1b14'); },
        art => { clouds(art, ['#7d4526', '#8c5230', '#3a1c11'], 60, 3.5, 0.28); rub(art, BACK, 45, 1.3, 4, '#a8683a', 0.8); rub(art, FRONT, 54, 3, 3, '#8f532f', 0.55); edgeWear(art, ring(54, 0.5), '#b3764a', 0.8); edgeWear(art, ring(38.4), '#b3764a', 0.6); crinkle(art, FRONT, 45.2, 3.4, 7, 60, 0.5, '#c58b5a', 0.65); crinkle(art, 0, 41, 6, 5, 40, 0.3, '#bd8252', 0.45); },
        art => { rub(art, BACK, 45, 0.9, 2.6, '#d3a273', 0.85); scuffs(art, 90, '#d9a878'); crinkle(art, FRONT, 45.2, 4, 9, 50, 0.5, '#e0b98c', 0.55); pilling(art, box(0, TURN, 33.5, 38), 400); },
      ] },
      quilted: { body: [
        art => {
          fillWeave(art, 'nylon', REF.quilted); clouds(art, ['#646b4c', '#474d34'], 40, 5, 0.14); quilt(art, QUILT.count, QUILT.tall);
          for (const a of SEAM_SIDES) seam(art, [[a, 35], [a, 53]], '#434930', 1, 0.3);
          for (const s of [1, -1]) line(art, art.c, alongEdge(quiltedGap(art.shut), s, 0.02, 35, 59), art.tint('#2f3424'), 14); line(art, art.c, ring(VEST_HEM_Y + 0.15), art.tint('#2f3424'), 13);
        },
        art => { clouds(art, ['#7d8162', '#6b6f52'], 80, 4, 0.18); for (const s of [1, -1]) edgeWear(art, alongEdge(quiltedGap(art.shut), s, 0.05, 36, 58), '#8f9272', 0.5); edgeWear(art, ring(VEST_HEM_Y + 0.3), '#8f9272', 0.6); },
      ], arm: [art => fillWeave(art, 'nylon', '#2f3424')] }, // the binding round each armhole
      suit: { body: [
        art => {
          suiting(art); const shade = 'rgba(8,8,14,.4)';
          area(art, art.c, box(Math.PI + 0.12, TURN - 0.12, 30, 60), 'rgba(12,12,20,.45)'); // the back is lining cloth, with a strap to pull it in
          const strap = box(BACK - 0.62, BACK + 0.62, 42, 43); line(art, art.c, [...strap, strap[0]], shade, 5); area(art, art.k, strap, 'rgba(255,255,255,.4)'); const clasp = box(BACK - 0.07, BACK + 0.07, 41.8, 43.2); line(art, art.c, [...clasp, clasp[0]], '#b9b4a6', 5);
          for (const a of [Math.PI + 0.12, TURN - 0.12]) seam(art, [[a, 34], [a, 53]], shade, 0, 0.08); seam(art, [[BACK, 34], [BACK, 58]], shade, 0, 0.08);
          for (const s of [1, -1]) {
            line(art, art.c, alongEdge(vestGap(art.shut), s, 0.012, 35, 59), shade, 4); line(art, art.c, [[FRONT + s * 0.66, 38], [FRONT + s * 0.6, 48]], 'rgba(8,8,14,.28)', 2);
            const welt = [[FRONT + s * 0.42, 41.2], [FRONT + s * 0.98, 41.9], [FRONT + s * 0.98, 42.7], [FRONT + s * 0.42, 42]]; line(art, art.c, [...welt, welt[0]], 'rgba(8,8,14,.36)', 3); area(art, art.k, welt, 'rgba(255,255,255,.4)');
          }
        },
      ], arm: [art => suiting(art)] },
      fishing: { body: [
        art => {
          const thread = '#c9b78d', dark = 'rgba(24,18,8,.5)', tape = art.tint('#6f5f40'); fillWeave(art, 'twill', REF.fishing); clouds(art, ['#b9a57a', '#96825a'], 40, 5, 0.12);
          for (const a of SEAM_SIDES) seam(art, [[a, 35], [a, 53]], thread, 1, 0.3); seam(art, ring(FISHING_HEM_Y + 0.7), thread, 1, 0.4); seam(art, [[Math.PI + 0.25, 54], [TURN - 0.25, 54]], thread, 2, 0.3);
          const back = box(BACK - 0.75, BACK + 0.75, 40, 49); patch(art, back, thread, dark); line(art, art.c, [[BACK - 0.7, 48.4], [BACK + 0.7, 48.4]], tape, 12); line(art, art.k, [[BACK - 0.7, 48.4], [BACK + 0.7, 48.4]], '#fff', 9, [3, 2.5]);
          for (const s of [1, -1]) {
            line(art, art.c, alongEdge(fishingGap(art.shut), s, 0.03, 35, 59), tape, 15); line(art, art.c, alongEdge(fishingGap(art.shut), s, 0.012, 35, 59), 'rgba(255,255,255,.4)', 5, [3, 2.5]);
            for (const [a0, a1, low, top] of FISHING_POCKETS) {
              const a = FRONT + s * a0, b = FRONT + s * a1, pad = s * 0.015; patch(art, box(a, b, low, top), thread, dark); patch(art, box(a - pad, b + pad, top - 1.2, top + 0.35), thread, dark);
              line(art, art.c, [[(a + b) / 2, top - 1.15], [(a + b) / 2, top - 0.75]], tape, 12);
            }
          }
          const fleece = box(FRONT - 1.02, FRONT - 0.74, 52.6, 54.2); area(art, art.c, fleece, '#efe6d2'); line(art, art.c, [...fleece, fleece[0]], dark, 3); // somewhere to stick spare flies
        },
        art => { clouds(art, ['#c3b189', '#8c7850'], 70, 4, 0.2); edgeWear(art, ring(FISHING_HEM_Y + 0.15), '#d6c69f', 0.8); for (const s of [1, -1]) for (const [a0, a1, , top] of FISHING_POCKETS) edgeWear(art, box(FRONT + s * a0, FRONT + s * a1, top - 1.2, top + 0.35), '#d6c69f', 0.7); },
      ], arm: [art => { fillWeave(art, 'twill', REF.fishing); art.c.fillStyle = 'rgba(30,20,5,.4)'; art.c.fillRect(0, 0, art.size.w, art.size.h); }] },
      blazer: { body: [
        art => {
          suiting(art); const shade = 'rgba(8,8,14,.45)';
          for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], shade, 1, 0.08);
          seam(art, [[BACK, 30], [BACK, 58]], shade, 1, 0.08); for (const s of [1, -1]) { line(art, art.c, [[BACK + s * 0.62, 30], [BACK + s * 0.62, 36.5]], shade, 6); line(art, art.c, [[FRONT + s * 0.72, 39.5], [FRONT + s * 0.7, 48]], 'rgba(8,8,14,.28)', 2); } // two back vents, and a dart down each front
          for (const s of [1, -1]) { const flap = [[FRONT + s * 0.62, 38.2], [FRONT + s * 1.22, 38.7], [FRONT + s * 1.22, 36.7], [FRONT + s * 0.62, 36.2]]; line(art, art.c, [flap[1], flap[2], flap[3], flap[0]], 'rgba(8,8,14,.32)', 5); line(art, art.c, [flap[0], flap[1]], 'rgba(8,8,14,.4)', 2.5); area(art, art.k, flap, 'rgba(255,255,255,.45)'); }
          const welt = [[FRONT - 1.02, 50.7], [FRONT - 0.72, 50.3], [FRONT - 0.72, 49.4], [FRONT - 1.02, 49.8]]; line(art, art.c, [...welt, welt[0]], 'rgba(8,8,14,.34)', 3); area(art, art.k, welt, 'rgba(255,255,255,.4)');
        },
      ], arm: [
        art => { suiting(art); seam(art, [[Math.PI, 33], [Math.PI, 55]], 'rgba(8,8,14,.45)', 1, 0.08); if (art.material !== 'wool') { const patchOn = Array.from({ length: 25 }, (_, i) => [BACK + 0.62 * Math.cos((i / 24) * TURN), 45 + 2.5 * Math.sin((i / 24) * TURN)]); area(art, art.c, patchOn, '#5b3a24'); line(art, art.c, patchOn, 'rgba(0,0,0,.4)', 5); } }, // elbow patches on tweed and corduroy
        art => { edgeWear(art, ring(36.2), '#b9b4ab', 0.08); },
      ] },
      overcoat: { body: [
        art => {
          melton(art); const thread = '#8a6338';
          for (const a of SEAM_SIDES) seam(art, [[a, 20], [a, 52]], thread, 1, 0.12);
          seam(art, [[BACK, 20], [BACK, 58]], thread, 1, 0.12); line(art, art.c, [[BACK + 0.02, 21], [BACK + 0.02, 33]], 'rgba(20,12,6,.5)', 5); // back vent
          for (const s of [1, -1]) {
            const a = FRONT + s * 0.95, b = FRONT + s * 1.45; // slanted flap pocket
            const flap = [[a, 37.6], [b, 38.2], [b, 36.2], [a, 35.6]]; line(art, art.c, [...flap, flap[0]], 'rgba(20,12,6,.35)', 6); area(art, art.k, flap, 'rgba(255,255,255,.4)');
          }
          const chest = [[1.0, 50.2], [0.66, 49.8], [0.66, 49], [1.0, 49.4]]; line(art, art.c, [...chest, chest[0]], 'rgba(20,12,6,.35)', 5); area(art, art.k, chest, 'rgba(255,255,255,.35)');
        },
        art => { for (const s of [1, -1]) edgeWear(art, alongEdge(coatGap, s, 0.02, 22, 58), '#c4a075', 0.3); edgeWear(art, ring(COAT_HEM_Y + 0.15), '#c4a075', 0.4); pilling(art, box(0, TURN, 34, 50), 500); },
      ], arm: [
        art => { melton(art); seam(art, [[Math.PI, 33], [Math.PI, 55]], '#8a6338', 1, 0.12); },
        art => { rub(art, BACK, 45, 1, 2.6, '#bd976b', 0.35); edgeWear(art, ring(36), '#c4a075', 0.5); pilling(art, box(0, TURN, 35, 46), 260); },
      ] },
    };
    // ---------- Tops: shapes and folds ----------
    /** Half-width and half-depth of a garment at height y. Each layer is measured from the one beneath it. */
    type Size = (y: number) => { rx: number; rz: number };
    const WRAPPED_OVER: Partial<Record<OuterId, true>> = { chore: true, barn: true, field: true, trucker: true, bomber: true, leather: true }; // jackets whose collar a scarf goes round the outside of
    const SCARF_NUDGE = 0.65, SCARF_NUDGE_OVER = 1.1; // where the PS2 page sorts a scarf, in inches: under jacket collars, or over them
    const SCARF_ROOM = 0.75; // how much further out a collar or hood sits when there is a scarf inside it
    const COLLAR_BASE_Y = 58.9, SHIRT_TOP_Y = 59.1, BODY_ROWS = 72, BODY_COLS = 108, ARM_ROWS = 60, ARM_COLS = 34;
    /** A sharp-topped fold profile: narrow ridges with wide valleys between them. */
    const ridge = (v: number) => { const c = 1 - Math.abs(Math.sin(v)); return c * c - 0.3; };
    /** Folds that pull from each armpit towards the waist, front and back. */
    const armpitFan = (a: number, y: number) => {
      let d = 0; const PULL_Y = 51, INCHES_PER_TURN = 6;
      for (const [at, way] of [[0.4, 1], [Math.PI - 0.4, -1], [Math.PI + 0.4, 1], [TURN - 0.4, -1]]) {
        let da = a - at; da -= Math.round(da / TURN) * TURN;
        const x = da * way * INCHES_PER_TURN, reach = Math.hypot(x, y - PULL_Y), fan = Math.atan2(PULL_Y - y, x);
        d += ridge(fan * 4.6 + 0.5 * Math.sin(reach * 0.9)) * smooth(0.6, 2.4, reach) * (1 - smooth(4, 9, reach)) * smooth(-0.25, 0.25, fan) * (1 - smooth(1.2, 1.6, fan));
      }
      return d;
    };
    /** How strongly each kind of fold is set into a garment. */
    interface BodyFolds { fan: number; drape: number; crumple: number; gather: number; gatherY: number; /** Long upright folds rising from a loose tuck. */ billow?: number }
    const bodyFolds = (f: BodyFolds) => (a: number, y: number) => {
      const chest = 1 - smooth(52, 57, y);
      return f.fan * armpitFan(a, y) + chest * (f.drape * (0.6 * Math.sin(a * 6 + y * 0.3) + 0.6 * Math.sin(a * 3 - y * 0.25)) * (1 - smooth(44, 54, y))
        + f.crumple * 0.5 * (ridge(a * 3.5 + y * 0.42 + 0.8 * Math.sin(a * 2 + y * 0.35)) + ridge(-a * 4.5 + y * 0.6 + 0.9 * Math.sin(a * 3 - y * 0.3) + 1)))
        + (f.billow ?? 0) * Math.cos(a * 11 + 1.3 * Math.sin(a * 3) + y * 0.1) * smooth(f.gatherY, f.gatherY + 3, y) * (1 - smooth(49, 56, y))
        + f.gather * Math.cos(a * 23 + 2 * Math.sin(a * 5)) * Math.exp(-(((y - f.gatherY) / 1.7) ** 2));
    };
    interface ArmFolds { elbow: number; stack: number; roll: number; hang: number }
    const armFolds = (f: ArmFolds, end: number, cuff: number) => (a: number, y: number, n: number) => {
      const elbow = Math.exp(-((y - ELBOW_Y) ** 2) / 15), wrist = 1 - smooth(end + cuff + 1, end + cuff + 6.5, y);
      return smooth(end + cuff, end + cuff + 0.9, y) * (1 - smooth(53, 56, y)) * (f.elbow * elbow * ridge(y * 1.05 + 0.9 * Math.sin(a + n) + 0.35 * Math.sin(a * 2 + 1)) + f.stack * wrist * ridge(y * 1.35 + 0.9 * Math.cos(a + 1 + n))
        + f.roll * ridge(y * 0.72 + 0.6 * Math.sin(a * 2 + n * 2) + 0.4 * Math.sin(a)) + f.hang * smooth(47, 51, y) * ridge(a * 1.5 + y * 0.55 + n));
    };
    /** Small discs laid flat on the cloth, each tied to the grid square beneath it. */
    const buttonTrim = (spots: { row: number; col: number }[], radius: number, cols: number, lift: number, mirrored = false) => {
      const RINGS = [[0, 0.09], [0.62, 0.09], [0.84, 0.14], [1, 0.08], [1, 0]], SIDES = 16, corner: number[] = [], within: number[] = [], local: number[] = [], facing: number[] = [], index: number[] = [], uv: number[] = [];
      for (const { row, col } of spots) {
        const start = corner.length, i = Math.floor(row), j = Math.floor(col);
        RINGS.forEach(([r, up], ringNo) => { for (let s = 0; s <= SIDES; s++) {
          const t = (s / SIDES) * TURN, slope = ringNo === 4 ? 1 : ringNo === 3 ? 0.7 : ringNo === 1 ? -0.3 : 0;
          corner.push(i * (cols + 1) + j); within.push(col - j, row - i); local.push(Math.cos(t) * r * radius, Math.sin(t) * r * radius, up * (radius / 0.24) + lift);
          facing.push(Math.cos(t) * slope, Math.sin(t) * slope, ringNo === 4 ? 0 : 1); uv.push(0.5 + (Math.cos(t) * r) / 2, 0.5 + (Math.sin(t) * r) / 2);
          if (ringNo && s) { const b = start + ringNo * (SIDES + 1) + s, c = b - SIDES - 1; index.push(...(mirrored ? [c - 1, b - 1, b, c - 1, b, c] : [c - 1, b, b - 1, c - 1, c, b])); }
        } });
      }
      return { trim: { corner: Uint32Array.from(corner), within: Float32Array.from(within), local: Float32Array.from(local), facing: Float32Array.from(facing) }, look: { index, uv } };
    };
    interface Room { reach: number; inward: number; outward: number }
    interface BodyPlan { /** Rows and columns of points, when a piece needs finer detail than usual. */ grid?: [number, number]; /** Height of the neckline, where it stops short of the usual one. */ top?: number; /** Front edges stiffened from inside, as on a tailored coat, so they hang flat instead of rippling. */ faced?: boolean; size: Size; hem: (a: number) => number; folds: (a: number, y: number) => number; gap?: (y: number) => number;
      /** Fits the whole sheet between the open edges, so each edge keeps its half of the button strip. */
      wholeSheet?: boolean; /** Where the front edge is painted on the sheet, when the garment is worn with a different opening. */ drawnGap?: (y: number) => number; /** Done up: the two front edges barely move, so they never part. */ shut?: boolean; /** Worn open: how far the loose front edges swing out, in inches. */ swing?: number; room: Room; /** How still the cloth is held, by height and by angle round the body. */ still?: (y: number, a: number) => number; stiff: number; shade?: number; buttons?: number[][]; buttonSize?: number; lift?: number; depth?: number; sheet?: SheetSize;
      /** Below 1, squares off the oval cross-section so the sides reach round the arms. */
      square?: (y: number) => number; weights?: (x: number, y: number) => Weights }
    /** Bags on one strap. The strap lies in a slanted plane: over his left shoulder, down to its lowest point on the right. */
    const SLUNG = {
      crossbody: { slope: 1.72, lowest: 2.6, at: 0.72, below: 1.2, size: [8.2, 5.4, 2.5], tilt: 0.2, strap: 1.2 },
      sling: { slope: 1.72, lowest: 2.6, at: 0.06, below: 0, size: [10.5, 5.2, 2.5], tilt: 0, strap: 1.4 },
      messenger: { slope: 1.85, lowest: 3.2, at: 1.66, below: 0.4, size: [13, 9.2, 2.8], tilt: 0, strap: 1.7 },
    };
    const slungBag = () => S.bag === 'crossbody' || S.bag === 'sling' || S.bag === 'messenger' ? S.bag : null;
    const CROSSES_AT = 5.1; // inches from the middle to where a strap goes over the shoulder
    /** How far above or below a slung strap a point is. The strap always crosses the top of the shoulder at the same place, however thick the clothes are. */
    const strapPlane = (size: Size, bag: keyof typeof SLUNG) => {
      const { slope, lowest } = SLUNG[bag]; let low = 53, high = 59; for (let i = 0; i < 20; i++) { const y = (low + high) / 2; if (size(y).rx > CROSSES_AT) low = y; else high = y; }
      const middle = low + slope * CROSSES_AT * Math.cos(lowest); return (x: number, y: number, z: number) => y - middle + slope * (x * Math.cos(lowest) + z * Math.sin(lowest));
    };
    /** Straps press the clothes flat: 1 right under one, fading to 0 a couple of inches away. */
    const pressedBy = (size: Size) => {
      const TIE_HALF = 1.3, TIE_FADES = 2.6, strap = pressedByStrap(size); if (S.scarf !== 'tie') return strap;
      return (x: number, y: number, z: number) => Math.max(strap(x, y, z), z > 0 ? 1 - smooth(TIE_HALF, TIE_FADES, Math.abs(x)) : 0);
    };
    const pressedByStrap = (size: Size) => {
      const FIRM = 1.3, FADES = 3, bag = slungBag();
      if (bag) { const plane = strapPlane(size, bag), steep = Math.hypot(1, SLUNG[bag].slope); return (x: number, y: number, z: number) => 1 - smooth(FIRM, FADES, Math.abs(plane(x, y, z)) / steep); }
      if (S.bag === 'backpack') return (x: number, y: number, z: number) => z < 0 ? smooth(36, 39, y) : smooth(40, 42.5, y) * (1 - smooth(FIRM, FADES, Math.abs(Math.abs(x) - CROSSES_AT)));
      return () => 0;
    };
    const bodyPiece = (p: BodyPlan) => {
      const [rows, cols] = p.grid ?? [BODY_ROWS, BODY_COLS];
      const pressed = pressedBy(p.size), PRESS = 0.88;
      const { size, hem, gap } = p, topY = p.top ?? SHIRT_TOP_Y, sheet = p.sheet ?? BODY_SHEET, depth = p.depth ?? slack;
      const FACING = 0.5, FACED_GIVE = 0.12, facing = (away: number, y: number) => p.faced && gap ? lerp(FACED_GIVE, 1, smooth(0, FACING, away - gap(y))) : 1; // how freely the cloth moves, from the front edge inwards
      const shape = (amount: number) => tube(rows, cols, (i, turn) => {
        const u = turn / TURN, y0 = lerp(hem(FRONT + turn), topY, i / rows), g = gap ? gap(y0) : 0, a = gap ? FRONT + g + u * (TURN - 2 * g) : turn, y = lerp(hem(a), topY, i / rows), { rx, rz } = size(y);
        const first = turn < Math.PI, away = first ? a - FRONT : FRONT + TURN - a; // angle from the middle of the front, on either side
        // Done up, one edge lies just under the other. Open, the edges swing out, more so lower down.
        const edge = p.shut && !first ? -0.07 * (1 - smooth(0.03, 0.09, away)) : p.swing ? p.swing * Math.exp(-(((away - g) / 0.4) ** 2)) * (1 - smooth(40, 54, y)) : 0;
        const d = ((amount && p.folds(a, y) * depth * facing(away, y)) + edge) * (1 - PRESS * pressed(Math.cos(a) * rx, y, Math.sin(a) * rz)), shift = p.drawnGap ? (p.drawnGap(y0) - g) * (1 - smooth(g, g + 0.95, away)) : 0, painted = p.drawnGap ? (first ? FRONT + away + shift : FRONT + TURN - away - shift) : p.shut ? (first ? FRONT + pulledIn(away) : FRONT + TURN - pulledIn(away)) : a;
        const across = Math.sin(a), out = p.square ? Math.sign(across) * Math.abs(across) ** p.square(y) : across;
        return { x: Math.cos(a) * (rx + d), y, z: out * (rz + d), w: p.weights?.(Math.cos(a) * rx, y) ?? torsoWeights(y), u: gap ? (p.wholeSheet ? FRONT + turn : painted) / TURN : undefined, v: (y - sheet.low) / (sheet.high - sheet.low) };
      }, false, !gap);
      const spots = p.buttons?.map(([a, y]) => { const low = hem(a), g = gap ? gap(y) : 0; return { row: clamp(((y - low) / (topY - low)) * rows, 0, rows - 0.01), col: gap ? ((a - FRONT - g) / (TURN - 2 * g)) * cols : (a / TURN) * cols }; });
      return makePiece(shape(0), shape(1), rows, cols, !gap, { stiff: p.stiff, shade: p.shade, limit: (x, y, z) => {
        // Held still at the neck, and kept close at the armholes where the sleeve covers it.
        const side = Math.abs(Math.cos(Math.atan2(z, x))), hold2 = (1 - smooth(53.5, 57.5, y)) * (1 - 0.7 * smooth(0.8, 0.97, side) * smooth(48, 52, y)) * (p.still?.(y, Math.atan2(z, x)) ?? 1) * (p.shut && z > 0 ? lerp(0.12, 1, smooth(0.3, 2.4, Math.abs(x))) : 1) * facing(Math.abs(Math.atan2(x, z)), y);
        const flat = 1 - PRESS * pressed(x, y, z), out = p.room.outward; return { reach: p.room.reach * hold2 * flat, inward: p.room.inward, outward: out && out * facing(Math.abs(Math.atan2(x, z)), y) * flat };
      } }, spots?.length ? buttonTrim(spots, p.buttonSize ?? 0.2, cols, p.lift ?? 0.03) : undefined);
    };
    const SLEEVE_RADIUS = [[35, 1.5], [42, 1.95], [47.5, 2.2], [51, 2.15], [SHOULDER_Y, 2.05]];
    interface ArmPlan { end: number; extra: number; cuff: number; /** Room that belongs to the sleeve only. It fades out towards the shoulder, which slopes down instead of getting wider. */ drop?: number; folds: ArmFolds; shape?: (y: number) => number; room: Room; stiff: number; shade?: number; depth?: number; buttons?: number[][] }
    /** Loose cloth folds more. Set for each garment as it is built. */
    let slack = 1;
    /** How far the shoulder dips, in inches. Every layer shares it, so a flat shoulder underneath never pokes through a sloping one. */
    let shoulderSlope = 0.4;
    /** Boxy sleeves stand off the shoulder a little, fullest on the outside just below the joint. Only the cloth moves. */
    const PUFF = 1.4, PUFF_Y = 52;
    const armPiece = (p: ArmPlan, n: number) => {
      // The sleeve ends in a dome centred on the shoulder joint, so it stays put and stays round however the arm swings.
      const CAP_START = Math.round(ARM_ROWS * 0.8), drop = p.drop ?? 0, dome = 1.75 + (p.extra - drop) * 0.4, SLOPE = shoulderSlope, puff = PUFF * Math.min(0.45, drop), folds = armFolds(p.folds, p.end, p.cuff), depth = p.depth ?? slack;
      const shape = (amount: number) => tube(ARM_ROWS, ARM_COLS, (i, a) => {
        const rise = (Math.max(0, i - CAP_START) / (ARM_ROWS - CAP_START)) * (Math.PI / 2), y = i <= CAP_START ? lerp(p.end, SHOULDER_Y, i / CAP_START) : SHOULDER_Y + dome * Math.sin(rise);
        const r = Math.max(0.02, (along(SLEEVE_RADIUS, y) + p.extra - drop * smooth(46, 53, y) + puff * Math.exp(-(((y - PUFF_Y) / 2.6) ** 2)) * (0.6 + 0.4 * Math.cos(a)) + (p.shape?.(y) ?? 0)) * Math.cos(rise)) + (amount && folds(a, y, n) * depth * Math.cos(rise));
        return { x: SHOULDER_X + Math.cos(a) * r, y: y - SLOPE * Math.sin(2 * rise) * Math.max(0, Math.cos(a)), z: Math.sin(a) * r, w: armWeights(y, n), v: (y - ARM_SHEET.low) / (ARM_SHEET.high - ARM_SHEET.low) };
      }, n === 1);
      const spots = p.buttons?.map(([a, y]) => ({ row: ((y - p.end) / (SHOULDER_Y - p.end)) * CAP_START, col: (a / TURN) * ARM_COLS }));
      return makePiece(shape(0), shape(1), ARM_ROWS, ARM_COLS, true, { stiff: p.stiff, shade: p.shade, limit: (_x, y) => {
        const loose = lerp(0.12, 1, smooth(p.end + p.cuff - 0.3, p.end + p.cuff + 1.5, y)) * (1 - smooth(52.5, 55.5, y));
        return { reach: p.room.reach * loose, inward: p.room.inward, outward: p.room.outward };
      } }, spots?.length ? buttonTrim(spots, 0.2, ARM_COLS, 0.03, n === 1) : undefined);
    };

    // Each top: painted sheets, meshes and its own background worker, set up the first time it is worn.
    const [RELIEF_SOFT, RELIEF_KNIT] = [0.06, 0.09];
    const buttonFace = (color: string, rim: string, thread: string) => {
      const c = board(64, 64), g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, 64, 64); g.strokeStyle = rim; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 23, 0, TURN); g.stroke();
      g.strokeStyle = thread; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 26); g.lineTo(38, 38); g.moveTo(38, 26); g.lineTo(26, 38); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.75)'; for (const [x, y] of [[25, 25], [39, 25], [25, 39], [39, 39]]) { g.beginPath(); g.arc(x, y, 3.4, 0, TURN); g.fill(); }
      const m = mat('#ffffff', 0.35), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; m.map = t; return m;
    };
    const liningSheet = (color: string, quilt: string) => {
      const c = board(512, 256), g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, 512, 256); g.strokeStyle = quilt; g.lineWidth = 2; g.setLineDash([4, 2]);
      if (quilt) for (let x = -256; x < 768; x += 32) for (const way of [1, -1]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + way * 256, 256); g.stroke(); }
      const t = new THREE.CanvasTexture(c), m = mat('#ffffff', 0.5); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; m.map = t; m.side = THREE.BackSide; return m;
    };
    type TopItem = TeeId | ShirtId | MidId | VestId | OuterId | CoatId | 'scarf';
    const makeTop = (id: string, relief: number, rough: number, wornRough: number, trim?: Mat, lining?: Mat, sheet: SheetSize = BODY_SHEET) => {
      const body = paintedSheet(sheet, ART[id].body, relief, rough, wornRough, !!lining, REF[id]), arm = paintedSheet(ARM_SHEET, ART[id].arm, relief, rough, wornRough, false, REF[id]);
      return { body, arm, key: '', cloth: makeGarment([{ cloth: body.mat, trim, lining }, { cloth: arm.mat, trim: id === 'oxford' ? trim : undefined }, { cloth: arm.mat, trim: id === 'oxford' ? trim : undefined }]) };
    };
    const truckerLining = liningSheet('#dcdcdc', ''), fleeceLining = liningSheet('#dcdcdc', ''), choreLining = liningSheet('#dcdcdc', ''), dusterLining = liningSheet('#dcdcdc', ''), fieldLining = liningSheet('#dcdcdc', ''), fieldButtons = buttonFace('#ffffff', '#c4c4c4', '#dedede'), vestLining = liningSheet('#dcdcdc', ''), suitLining = liningSheet('#dcdcdc', ''), fishingLining = liningSheet('#dcdcdc', ''), suitButtons = buttonFace('#ffffff', '#b8b8b8', '#8a8a8a'), vestSnaps = buttonFace('#ffffff', '#c4c4c4', '#dedede'), coatLining = liningSheet('#dcdcdc', ''), blazerLining = liningSheet('#dcdcdc', ''), blazerButtons = buttonFace('#ffffff', '#b8b8b8', '#8a8a8a'), choreButtons = buttonFace('#ffffff', '#c4c4c4', '#dedede'), coatButtons = buttonFace('#ffffff', '#b8b8b8', '#8a8a8a');
    /** The scarf is painted lengthways, so the same sheet covers the loop and both hanging ends. */
    const scarfSheet = paintedSheet(SCARF_SHEET, [art => {
      const { w, h } = art.size; fillWeave(art, art.material === 'rib' ? 'rib' : 'jersey', REF.scarf);
      if (art.material === 'check') {
        const CHECK = 128, bands: [number, number, string][] = [[10, 40, 'rgba(10,10,20,.4)'], [70, 6, 'rgba(255,255,255,.55)'], [92, 16, 'rgba(255,255,255,.22)']];
        for (const [at, wide, color] of bands) { art.c.fillStyle = color; for (let x = 0; x < w; x += CHECK) art.c.fillRect(x + at, 0, wide, h); for (let y = 0; y < h; y += CHECK) art.c.fillRect(0, y + at, w, wide); }
      }
      if (art.material === 'paisley') paisley(art, art.tint(REF.scarf), 3.2, [8, 24]);
      const FUZZ = 9000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.09)'; art.c.fillRect(art.rnd() * w, art.rnd() * h, 4, 1.5); }
    }], 0.08, 1, 1, false, REF.scarf);
    /** The tie's blade runs up the sheet from its tip. The knot uses the top of it. */
    const tieSheet = paintedSheet(SCARF_SHEET, [art => {
      const { w, h } = art.size, { c, k } = art; fillWeave(art, art.material === 'knit' ? 'rib' : 'twill', REF.tie);
      if (art.material === 'stripe') { const EVERY = 150; for (let y = -w; y < h + w; y += EVERY) for (const [at, thick, color] of [[0, 34, 'rgba(255,255,255,.62)'], [48, 10, 'rgba(0,0,0,.45)']] as const) { c.strokeStyle = color; c.lineWidth = thick; c.beginPath(); c.moveTo(-20, y + at + w * 0.9); c.lineTo(w + 20, y + at); c.stroke(); } }
      if (art.material === 'dot') { const EVERY = 44; c.fillStyle = 'rgba(255,255,255,.85)'; for (let row = 0; row * EVERY < h; row++) for (let x = row % 2 ? EVERY / 2 : 0; x <= w; x += EVERY) { c.beginPath(); c.ellipse(x, row * EVERY, 6, 7, 0, 0, TURN); c.fill(); } }
      if (art.material === 'paisley') paisley(art, art.tint(REF.tie), 1.9, [4.2, 12.6]);
      if (art.material === 'knit') { const ROW = 14; for (let y = 0; y < h; y += ROW) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y, w, 4); k.fillStyle = '#000'; k.fillRect(0, y, w, 4); } }
    }], 0.05, 0.5, 0.5, false, REF.tie);
    const tie = [0, 1, 2].map(() => skin(new THREE.BufferGeometry(), tieSheet.mat));
    /** Hangs the tie on a shirt: blade, knot and, without a shirt collar to hide it, the loop round the neck. */
    const layTie = (size: Size, waistY: number, collared: boolean) => {
      const KNOT_TOP = collared ? 59.75 : 58.7, KNOT_LOW = KNOT_TOP - 2.3, TIP = waistY + 0.35, knit = materialOf('tie') === 'knit', WIDEST = knit ? 1.15 : 1.6, POINT = knit ? 0.02 : 1.5, THROAT = 3.3;
      const on = (x: number, y: number, off: number) => { const { rx, rz } = size(Math.min(y, 58)), chest = rz * Math.sqrt(Math.max(0.2, 1 - (x / rx) ** 2)); return { x, y, z: lerp(chest, Math.sqrt(THROAT ** 2 - x * x), smooth(56.6, 59, y)) + off, w: torsoWeights(y) }; };
      const [blade, knot, loop] = tie;
      swap(blade, tube(60, 10, (i, turn) => {
        const v = (turn / TURN) * 2 - 1, up = i / 60, y0 = lerp(TIP, KNOT_LOW + 0.4, up), half = lerp(WIDEST, 0.52, smooth(0.04, 1, up) ** 0.8), y = y0 + POINT * Math.abs(v) * (1 - smooth(0, 0.16, up));
        const dimple = 0.07 * Math.exp(-((v / 0.35) ** 2)) * smooth(0.78, 1, up); return { ...on(v * half, y, 0.25 - 0.12 * v * v - dimple), u: 0.5 + v * 0.45 * (half / WIDEST), v: up * 0.8 };
      }, false, false));
      swap(knot, tube(14, 14, (i, turn) => {
        const v = (turn / TURN) * 2 - 1, up = i / 14, round = Math.sqrt(Math.max(0, 1 - v * v)), ends = Math.sin(clamp(up * 0.86 + 0.07) * Math.PI) ** 0.35, half = lerp(0.6, 0.98, up ** 1.2);
        return { ...on(v * half, lerp(KNOT_LOW, KNOT_TOP, up), 0.02 + 0.5 * round ** 0.7 * ends), u: 0.5 + v * 0.3, v: 0.82 + 0.13 * up };
      }, false, false));
      loop.visible = tie[0].visible && !collared;
      if (!collared) { const R = 2.75; swap(loop, tube(80, 8, (i, turn) => { const a = FRONT + (i / 80) * TURN, out = R + 0.1 * Math.cos(turn); return { x: Math.cos(a) * out, y: 59 - 0.9 * Math.max(0, Math.sin(a)) ** 2 + 0.42 * Math.sin(turn), z: Math.sin(a) * out + 0.25 * Math.max(0, Math.sin(a)), w: [['spine', 1]] }; })); }
    };
    const fringeMat = mat('#ffffff', 1), fringe = skin(new THREE.BufferGeometry(), fringeMat);
    const tops: Record<Exclude<TopItem, 'none'>, ReturnType<typeof makeTop>> = {
      tee: makeTop('tee', 0.03, 0.95, 0.95), tank: makeTop('tank', 0.04, 0.95, 0.95),
      oxford: makeTop('oxford', RELIEF_SOFT, 0.88, 0.88, buttonFace('#f3eee3', '#d9d0bf', '#ffffff')),
      cardigan: makeTop('cardigan', RELIEF_KNIT, 1, 1, buttonFace('#4a3020', '#7a5638', '#2c1c12')),
      crewneck: makeTop('crewneck', 0.05, 1, 1),
      fisherman: makeTop('fisherman', 0.2, 1, 1),
      turtleneck: makeTop('turtleneck', 0.03, 0.95, 0.95),
      blazer: makeTop('blazer', RELIEF_SOFT, 0.92, 0.96, blazerButtons, blazerLining),
      chore: makeTop('chore', RELIEF_SOFT, 0.9, 0.95, choreButtons, choreLining),
      barn: makeTop('barn', RELIEF_SOFT, 0.95, 0.95, buttonFace('#5b4029', '#8a6a48', '#2e1f14'), liningSheet('#6f3f34', 'rgba(20,35,60,.55)')),
      trucker: makeTop('trucker', RELIEF_SOFT, 0.88, 0.94, buttonFace('#c4804a', '#7d4a26', '#e0a56f'), truckerLining),
      field: makeTop('field', RELIEF_SOFT, 0.9, 0.95, fieldButtons, fieldLining),
      bomber: makeTop('bomber', 0.08, 0.4, 0.55, undefined, liningSheet('#e0662a', 'rgba(120,40,10,.55)')),
      leather: makeTop('leather', RELIEF_SOFT, 0.5, 0.36, undefined, liningSheet('#6d3b22', '')),
      suit: makeTop('suit', RELIEF_SOFT, 0.92, 0.96, suitButtons, suitLining),
      fishing: makeTop('fishing', RELIEF_SOFT, 0.92, 0.96, undefined, fishingLining),
      quilted: makeTop('quilted', 0.22, 0.5, 0.6, vestSnaps, vestLining),
      hoodie: makeTop('hoodie', 0.05, 1, 1),
      shell: makeTop('shell', 0.05, 0.24, 0.32, undefined, liningSheet('#3a3c45', '')),
      fleece: makeTop('fleece', 0.16, 1, 1, undefined, fleeceLining),
      puffer: makeTop('puffer', 0.08, 0.36, 0.5, undefined, liningSheet('#2b2b31', '')), rain: makeTop('rain', 0.05, 0.62, 0.74, undefined, liningSheet('#8b9098', '')),
      duster: makeTop('duster', 0.03, 0.95, 0.95, undefined, dusterLining, DUSTER_SHEET),
      overcoat: makeTop('overcoat', RELIEF_SOFT, 1, 1, coatButtons, coatLining, COAT_SHEET),
      scarf: { body: scarfSheet, arm: scarfSheet, key: '', cloth: makeGarment([{ cloth: scarfSheet.mat }, { cloth: scarfSheet.mat }, { cloth: scarfSheet.mat }]) },
    };
    tops.tank.body.mat.alphaTest = 0.5; // its neck and armholes are cut out of the cloth

    // Collars keep their shape, so they simply follow the chest.
    const collarSheet = (id: string, kind: WeaveId, base: string, thread: string, rough: number, worn?: string) => {
      const tailored = id === 'blazer' || id === 'overcoat' || id === 'duster', size = tailored ? { w: 2048, h: 256, low: 0, high: 1 } : { w: 1024, h: 128, low: 0, high: 1 };
      return paintedSheet(size, [art => {
        if (id === 'oxford') { shirting(art); if (art.material.endsWith('|camp')) { line(art, art.c, [[0, 0.985], [TURN, 0.985]], 'rgba(8,8,14,.6)', 3.5); line(art, art.c, [[0, 0.93], [TURN, 0.93]], art.tint(thread), 1.8, [6, 3]); /* the camp collar's outer edge, so it shows against the print */ } } else if (id === 'trucker' && art.material === 'suede') suede(art, base); else if (id === 'overcoat') melton(art); else if (id === 'blazer') suiting(art); else if (id === 'fleece') { pileFleece(art, 'plain'); for (const v of [0, 0.9]) nylonOn(art, box(0, TURN, v, v + 0.1), fleeceColors(art)[4]);
          for (const at of [0.03, TURN - 0.03]) { const up = [[at, 0], [at, 1]]; line(art, art.c, up, fleeceColors(art)[4], 26); line(art, art.c, up, '#17171b', 13); line(art, art.c, up, 'rgba(255,255,255,.4)', 5, [3, 2.5]); line(art, art.k, up, '#fff', 6, [3, 2.5]); } /* the zip carries on to the top */ } else fillWeave(art, kind, base);
        if (tailored) { line(art, art.c, [[0, 0.98], [TURN, 0.98]], 'rgba(8,8,14,.5)', 5); return; }
        if (!thread) return; const sewn = id === 'trucker' ? truckerThread(art) : art.tint(thread);
        for (const v of [0.07]) line(art, art.c, [[0, v], [TURN, v]], sewn, 1.8, [6, 3]);
        for (const a of [0.07, TURN - 0.07]) line(art, art.c, [[a, 0], [a, 0.55]], sewn, 1.8, [6, 3]);
      }, ...(worn ? [(art: Art) => { if (id === 'trucker' && art.material === 'suede') { suedeWear(art, [[[0, 0.01], [TURN, 0.01]]], 0.5); return; } const c = art.c; c.globalAlpha = 0.4; c.fillStyle = art.tint(worn); c.fillRect(0, 0, size.w, size.h); c.globalAlpha = 1; for (const v of [0.01, 0.52]) edgeWear(art, [[0, v], [TURN, v]], worn, 0.9); for (const a of [0.01, TURN - 0.01]) edgeWear(art, [[a, 0], [a, 0.6]], worn, 0.9); }] : [])], 0.05, rough, rough, false, REF[id]);
    };
    /** A fold-over collar: up the neck, over, and back down to a point at each side of the front. */
    interface Overlaid { size: Size; gap: (y: number) => number; /** How squared-off it is at each height, as in BodyPlan. */ square?: (y: number) => number; /** How far padding and snaps stand off it, in inches. */ padded?: number }
    interface CollarPlan { /** Stands straight up instead of folding over. */ upright?: 'thin' | 'padded'; extra: number; gap: number; /** On an open front, how many inches from the middle the garment's own edge is at each height. The collar's ends stay in line with it. */ edge?: (y: number) => number; stand: number; fall: number; point: number; spread: number; /** The garment the collar lies on. The folded-over part rests on its surface. */ on?: Size; /** Vests and cardigans under the folded-over part, from the inside out, and how far round from the front each starts. */ over?: Overlaid[]; /** Another collar lies on top, so this one stays flat. */ flat?: boolean; /** Falls close against the garment at the front and back, where there is no shoulder to hold it out. */ close?: boolean; /** How much of its height the stand loses towards the front, from 0 to 1. */ slope?: number }
    const COLLAR_ROWS = 24;
    /** Room for the layers inside a collar, by angle. Necks and necklines are oval, so most of it goes to the sides and little to the throat and nape. */
    const DEPTH_ROOM = 0.6, roomAt = (extra: number, a: number) => extra * lerp(1, DEPTH_ROOM, Math.sin(a) ** 2);
    /** Moves a point the shortest way out of a garment, until it sits clear of the surface. */
    const restOn = (size: Size, q: { x: number; y: number; z: number }, clear: number) => {
      const STEPS = 5, NUDGE = 0.05, share = (y: number) => { const { rx, rz } = size(y); return Math.hypot(q.x / rx, q.z / rz); };
      for (let n = 0; n < STEPS; n++) { // the garment's outline carries on up the neck, so rows above and below its top edge are treated alike
        const { rx, rz } = size(q.y), at = share(q.y), gx = q.x / (rx * rx * at), gz = q.z / (rz * rz * at), gy = (share(q.y + NUDGE) - share(q.y - NUDGE)) / (2 * NUDGE), steep = gx * gx + gy * gy + gz * gz;
        const short = clear - (at - 1) / Math.sqrt(steep); if (short <= 0) break;
        const k = short / Math.sqrt(steep); q.x += gx * k; q.y += gy * k; q.z += gz * k;
      }
      return q;
    };
    /** Lifts part of a collar out over a layer worn on top of the shirt, wherever that layer's front edge has been passed. */
    const onto = (layer: Overlaid, at: { x: number; y: number; z: number }, clear: number) => {
      const EASE_ON = 0.3, share = smooth(-EASE_ON, 0, Math.abs(Math.atan2(at.x, at.z)) - layer.gap(at.y)), onLayer = restOn(layer.size, { ...at }, clear);
      if (layer.square && share) { // a squared-off vest stands out further than its oval at the corners, so go on out to where it really is
        const { rx, rz } = layer.size(onLayer.y), power = 2 / layer.square(onLayer.y), far = Math.hypot(onLayer.x, onLayer.z), within = (k: number) => Math.abs((onLayer.x * k) / rx) ** 2 + Math.abs((onLayer.z * k) / rz) ** power < 1;
        let low = 0, high = 2; for (let n = 0; n < 16; n++) { const k = (low + high) / 2; if (within(k)) low = k; else high = k; }
        const out = Math.max(1, low + clear / far); onLayer.x *= out; onLayer.z *= out;
      }
      at.x = lerp(at.x, onLayer.x, share); at.y = lerp(at.y, onLayer.y, share); at.z = lerp(at.z, onLayer.z, share);
    };
    const COLLAR_STEPS = 7; // collarPoint's t runs from 0 at the neckline to this at the outer edge
    /** Joins a collar to a garment's open front: its ends start where the front edges reach the neckline, and follow them down. */
    const FOOT_OUT = 0.55 /* how far the foot of a collar stands off the neck */;
    const sewnOn = (size: Size, gap: (y: number) => number, extra: number) => {
      const edge = (y: number) => { const at = Math.min(y, SHIRT_TOP_Y); return Math.sin(gap(at)) * size(at).rx; };
      return { edge, gap: endAngle(edge(SHIRT_TOP_Y), 2.3 + roomAt(extra, FRONT) + FOOT_OUT) };
    };
    /** Angle from the middle of the front of a collar's end, `x` inches to the side and `q` from the middle of the neck. */
    const endAngle = (x: number, q: number) => Math.asin(Math.min(x / q, Math.sin(NECK_SIDE)));
    const collarPoint = ({ extra, gap: footGap, edge, stand, fall, point, spread, on, over, flat, upright, close, slope = 0 }: CollarPlan, t: number, u: number) => {
      if (upright) {
        const v = t / COLLAR_STEPS, a = FRONT + footGap + u * (TURN - 2 * footGap), foot = on?.(COLLAR_BASE_Y), neckline = foot ? 1 / Math.hypot(Math.cos(a) / foot.rx, Math.sin(a) / foot.rz) + 0.08 : 0; // sewn round the outside of the garment's top edge
        const q = Math.max(2.35 + roomAt(extra, a), neckline) - 0.1 * v + (upright === 'padded' ? 0.45 * Math.abs(Math.sin(v * TURN)) ** 0.6 : 0.1 * Math.sin(v * Math.PI));
        return { x: Math.cos(a) * q, y: COLLAR_BASE_Y - 0.4 + stand * v - 0.4 * Math.max(0, Math.sin(a)), z: Math.sin(a) * q, w: [['spine', 1]] as Weights };
      }
      const CLOSE_SPREAD = 0.3, SLOPE_FROM = 0.35, high = stand * (1 - slope * smooth(SLOPE_FROM, 1, Math.abs(2 * u - 1)));
      const path = [[0, 0.55, 0], [1, 0.4, high * 0.6], [2, 0.35, high], [3, 0.5, high + 0.12], [4, 0.7, high], [5, 0.95, high - fall * 0.35], [6, 1.25, high - fall * 0.7], [7, 1.55, high - fall]];
      const out = along(path.map(p => [p[0], p[1]]), t), up = along(path.map(p => [p[0], p[2]]), t), front = smooth(0.72, 1, Math.abs(2 * u - 1));
      const drop = t > 4 ? (point * front * (t - 4)) / 3 : 0;
      const gap = edge ? Math.max(footGap, endAngle(edge(COLLAR_BASE_Y + up - drop - 0.35), 2.3 + roomAt(extra, FRONT) + out)) : footGap, a = FRONT + gap + u * (TURN - 2 * gap);
      const wide = close ? spread * lerp(1, CLOSE_SPREAD, Math.sin(a) ** 2) : spread;
      const curl = 0.16 * front * Math.sin(clamp((t - 4) / 3) * Math.PI), q = 2.3 + roomAt(extra, a) + curl + (t > 3 ? 0.5 + (out - 0.5) * wide : out);
      const at = { x: Math.cos(a) * q, y: COLLAR_BASE_Y + up - drop - 0.35 * Math.max(0, Math.sin(a)), z: Math.sin(a) * (q + drop * 0.3) }, FOLD = 4, CLEAR = flat ? 0.04 : 0.14;
      if (on && t > FOLD) restOn(on, at, CLEAR * Math.min(1, t - FOLD));
      if (over && t > FOLD) for (const layer of over) {
        onto(layer, at, CLEAR * Math.min(1, t - FOLD));
      }
      if (edge && at.z > 0) at.x = Math.sign(at.x) * Math.max(Math.abs(at.x), edge(at.y)); // never past the front edge it is sewn to
      return { ...at, w: [['spine', 1]] as Weights };
    };
    const collar = (plan: CollarPlan) => tube(COLLAR_ROWS, 72, (row, turn) => collarPoint(plan, 7 * (1 - row / COLLAR_ROWS), turn / TURN), false, false);
    const collarSheets = {
      oxford: collarSheet('oxford', 'oxford', '#8fb0d8', 'rgba(235,243,252,.9)', 0.88), chore: collarSheet('chore', 'twill', OUTERS.chore.color, '#5d82c4', 0.9, '#c3d2e8'),
      trucker: collarSheet('trucker', 'twill', OUTERS.trucker.color, COPPER, 0.9, '#9db8da'),
      barn: collarSheet('barn', 'rib', '#5a3d28', '', 1), field: collarSheet('field', 'twill', OUTERS.field.color, '#767852', 0.9, '#9a9b78'),
      bomber: collarSheet('bomber', 'rib', '#1d1c21', '', 1), leather: collarSheet('leather', 'leather', OUTERS.leather.color, '#6b4a31', 0.48, '#b3764a'),
      crewneck: collarSheet('crewneck', 'rib', '#2b354f', '', 1), fisherman: collarSheet('fisherman', 'rib', '#d3c6ac', '', 1), turtleneck: collarSheet('turtleneck', 'rib', '#36353a', '', 0.95),
      hoodie: collarSheet('hoodie', 'fineknit', REF.hoodie, '#6c6b71', 1), shell: collarSheet('shell', 'nylon', REF.shell, '', 0.26), fleece: collarSheet('fleece', 'jersey', REF.fleece, '', 1), puffer: collarSheet('puffer', 'nylon', REF.puffer, '', 0.4), rain: collarSheet('rain', 'nylon', REF.rain, 'rgba(0,0,0,.35)', 0.64), duster: collarSheet('duster', 'jersey', REF.duster, '', 1),
      overcoat: collarSheet('overcoat', 'jersey', REF.overcoat, '#8a6338', 1), blazer: collarSheet('blazer', 'twill', REF.blazer, '', 0.92),
    };
    const shirtCollar = skin(new THREE.BufferGeometry(), collarSheets.oxford.mat), outerCollar = skin(new THREE.BufferGeometry(), collarSheets.chore.mat), coatCollar = skin(new THREE.BufferGeometry(), collarSheets.overcoat.mat), knitNeck = skin(new THREE.BufferGeometry(), collarSheets.fisherman.mat);
    // Tailored jackets and coats fold back along one straight line, from the top button to the side of the neck and on round the back.
    // The collar and the lapel are sewn together along a slanted seam (the gorge). Past the end of that seam they part, which makes the notch.
    interface Tailoring { /** Where the lapel starts to fold back. */ low: number; /** Where the seam meets the fold. */ gorge: number; /** Width of the lapel at its point, in inches. */ wide: number; /** Height of the lapel's point, and of the collar's. */ tip: number; collarTip: number; /** How high the collar stands at the back, and how far down its edge comes. */ stand: number; fall: number }
    type CoatTailored = 'overcoat' | 'duster';
    const TAILORED: Record<'blazer' | CoatTailored, Tailoring> = {
      blazer: { low: LAPEL_LOW_Y, gorge: 57.3, wide: 3.5, tip: 55.7, collarTip: 56.9, stand: 0.7, fall: 57.7 },
      overcoat: { low: 46.6, gorge: 57.2, wide: 4, tip: 55.2, collarTip: 56.5, stand: 0.85, fall: 57.1 },
      duster: { low: 39, gorge: 57.1, wide: 4.4, tip: 54.8, collarTip: 56.1, stand: 1, fall: 56.7 },
    };
    const OVER_LAYER = 0.2 /* how far a camp collar stands off a vest or cardigan */, LAPEL_OFF = 0.15, LAPEL_ROLL = 0.14, SEAM_SHARE = 0.58; // how much of the lapel's top edge is sewn to the collar
    const makeLapels = (sheet: { mat: Mat }) => [1, -1].map(side => ({ side, mesh: skin(new THREE.BufferGeometry(), sheet.mat) }));
    const jacketLapels = makeLapels(collarSheets.blazer), coatLapels = makeLapels(collarSheets.overcoat), campLapels = makeLapels(collarSheets.oxford);
    const CAMP: Tailoring = { low: 52.5 /* worn open. Buttoned, it starts at the top button that is done up */, gorge: 57.4, wide: 2.5, tip: 55.8, collarTip: 56.8, stand: 0.6, fall: 57.5 };
    /** Folded out over a blazer, the camp collar stands taller at the back to clear the blazer's own collar, and further off its lapels. In inches. */
    const CAMP_STAND_OVER = 1.05, OVER_LAPELS = PS2 ? 0.55 : 0.26; // the PS2 page's coarser shapes cut corners, so they need more
    /** Draws a garment's shoulders in to fit closely round the neck, without going inside whatever is worn beneath. */
    const necked = (size: Size, neck: number, neckDepth: number, inside: Size): Size => y => { const b = size(y), t = smooth(57, 59, y); if (!t) return b; const u = inside(y), GAP = 0.16; return { rx: Math.max(Math.min(b.rx, u.rx + GAP), lerp(b.rx, neck - 0.1, t)), rz: Math.max(Math.min(b.rz, u.rz + GAP), lerp(b.rz, neckDepth - 0.1, t)) }; };
    /** The front edge of a tailored garment: `below` up to the top button, then a straight line to the side of the neck. */
    const foldLine = (t: Tailoring, size: Size, neck: number, below: (y: number) => number) => {
      const from = Math.sin(below(t.low)) * size(t.low).rx, to = Math.sin(NECK_SIDE) * neck;
      return (y: number) => y <= t.low ? below(y) : Math.asin(clamp(lerp(from, to, clamp((y - t.low) / (NECK_JOIN_Y - t.low))) / size(y).rx, -1, 1));
    };
    /** A front edge that hangs in a straight line, in inches, between two heights. An opening given as an angle would bulge and pinch with the body's width, which cloth hanging from the neck doesn't do. */
    const hung = (size: Size, low: number, top: number, gap: (y: number) => number) => {
      const x = (y: number) => Math.sin(gap(y)) * size(y).rx, from = x(low), to = x(top);
      return (y: number) => Math.asin(clamp(lerp(from, to, clamp((y - low) / (top - low))) / size(y).rx, -1, 1));
    };
    /** Builds collar and lapels on a garment. `flat` presses everything down under another layer. */
    const tailor = (t: Tailoring, size: Size, gap: (y: number) => number, neck: number, flat: boolean, lapels: ReturnType<typeof makeLapels>, collarMesh: InstanceType<typeof THREE.Mesh>, sheet: { mat: Mat }, /** How much of the painted cloth one inch covers, across and up. */ [PER_INCH_U, PER_INCH_V] = [43 / 2048, 43 / 256] /* 43 dots an inch, like the body's */, /** Vests and cardigans it folds out over, as in CollarPlan. */ over: NonNullable<CollarPlan['over']> = []) => {
      const pressed = pressedBy(size), TOP = 59, squash = flat ? 0.45 : 1, foldY = COLLAR_BASE_Y + t.stand, EDGE_V = 0.985;
      const lay = (a: number, y: number, off: number) => {
        const { rx, rz } = size(Math.min(y, TOP)), lift = off * squash * (1 - 0.75 * pressed(Math.cos(a) * rx, y, Math.sin(a) * rz)), q = { x: Math.cos(a) * rx, y, z: Math.sin(a) * rz };
        const out = { x: q.x + Math.cos(a) * lift, y, z: q.z + Math.sin(a) * lift }, up = smooth(57.8, TOP, y); if (up < 1 && lift > 0) restOn(size, q, lift); else Object.assign(q, out);
        const at = { x: lerp(q.x, out.x, up), y: lerp(q.y, out.y, up), z: lerp(q.z, out.z, up) };
        if (off > LAPEL_OFF / 2) for (const layer of over) onto(layer, at, Math.max(lift, OVER_LAYER * squash) + (layer.padded ?? 0));
        return { ...at, w: torsoWeights(Math.min(y, 59.4)) };
      };
      /** Angle from the middle of the front of a point `x` inches to the side. */
      const angleAt = (x: number, y: number) => Math.asin(clamp(x / size(y).rx, -0.999, 0.999)), gorgeX = Math.sin(gap(t.gorge)) * size(t.gorge).rx;
      /** A point on the lapel's top edge: 0 at the fold, 1 at the lapel's point. */
      const seamAt = (k: number) => ({ x: gorgeX + (t.wide - 0.35) * k, y: lerp(t.gorge, t.tip, k) }), sewnTo = seamAt(SEAM_SHARE);
      const ROWS = 56, COLS = 14;
      for (const { side, mesh } of lapels) {
        mesh.visible = true; mesh.material = sheet.mat; solid.set(mesh, sheet.mat);
        swap(mesh, tube(ROWS, COLS, (i, turn) => {
          const u = side > 0 ? 1 - turn / TURN : turn / TURN, k = i / ROWS, y0 = lerp(t.low, t.gorge, k), x0 = Math.sin(gap(y0)) * size(y0).rx, tip = seamAt(1), belly = 0.35 * Math.sin(k * Math.PI);
          const wide = (tip.x - gorgeX) * k ** 0.85 + belly, y = lerp(y0, lerp(t.low, tip.y, k), u), x = x0 + wide * u;
          return { ...lay(FRONT - side * angleAt(x, y), y, LAPEL_OFF + LAPEL_ROLL * (1 - u) ** 2 * smooth(0, 0.25, k)), u: 0.05 + k * (t.gorge - t.low) * PER_INCH_U, v: EDGE_V - (1 - u) * wide * PER_INCH_V };
        }, false, false));
      }
      // Half of the collar's two edges, from the front to the middle of the back, as [angle, height]
      const HALF = 72, CORNER = 7, JOIN = 10, inner: number[][] = [], outer: number[][] = [], cornerX = sewnTo.x + 0.75;
      for (let n = 0; n <= HALF; n++) {
        const round = clamp((n - JOIN) / (HALF - JOIN)), rising = Math.min(1, n / JOIN), y = n < JOIN ? lerp(t.gorge, NECK_JOIN_Y, rising) : lerp(NECK_JOIN_Y, foldY, 1 - (1 - round) ** 2.2);
        inner.push([n < JOIN ? gap(y) : lerp(gap(NECK_JOIN_Y), Math.PI, round), y]);
        if (n <= CORNER) { const k = n / CORNER, ex = lerp(sewnTo.x, cornerX, k), ey = lerp(sewnTo.y, t.collarTip, k); outer.push([angleAt(ex, ey), ey]); }
        else { const k = (n - CORNER) / (HALF - CORNER); outer.push([lerp(angleAt(cornerX, t.collarTip), Math.PI, k), lerp(t.collarTip, t.fall, smooth(0, 0.45, k))]); }
      }
      for (let pass = 0; pass < 12; pass++) for (let n = 1; n < HALF; n++) for (const c of [0, 1]) inner[n][c] = (inner[n - 1][c] + 2 * inner[n][c] + inner[n + 1][c]) / 4;
      const ACROSS = 18, INSIDE = 4;
      swap(collarMesh, tube(ACROSS, HALF * 2, (i, turn) => {
        const col = Math.round((turn / TURN) * HALF * 2), side = col < HALF ? -1 : 1, n = HALF - Math.abs(HALF - col), [inA, inY] = inner[n], [outA, outY] = outer[n];
        // The first few rows run back down inside the neck, so there is cloth to see from the front
        const within = i < INSIDE ? 1 - i / INSIDE : 0, v = i < INSIDE ? 0 : (i - INSIDE) / (ACROSS - INSIDE), depth = within * 0.9 * smooth(t.gorge, NECK_JOIN_Y + 0.4, inY), wide = 2.1;
        return { ...lay(FRONT + side * lerp(inA, outA, v), lerp(inY, outY, v) - depth, within ? lerp(LAPEL_OFF + LAPEL_ROLL, 0.02, within) : LAPEL_OFF * lerp(1, 0.65, v) + 0.025 + LAPEL_ROLL * (1 - v) ** 2), u: 0.05 + (col / HALF) * 11 * PER_INCH_U, v: Math.max(0.02, EDGE_V - (1 - v + within * 0.3) * wide * PER_INCH_V) };
      }, false, false));
      collarMesh.material = sheet.mat; solid.set(collarMesh, sheet.mat);
    };
    const collarButtons = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), mat('#f3eee3', 0.35)); o.scale.z = 0.5; B.spine.add(o); return o; });

    // ---------- Belt ----------
    const beltMat = mat('#6e3a1f', 0.48), brass = new THREE.MeshStandardMaterial({ color: '#d9b36a', roughness: 0.28, metalness: 0.55 });
    const webbing = new THREE.CanvasTexture(weaveTiles('twill', '#808080')[1]); webbing.wrapS = webbing.wrapT = THREE.RepeatWrapping; webbing.repeat.set(150, 7);
    const belt = skin(new THREE.BufferGeometry(), beltMat);
    const onWaist = (g: InstanceType<typeof THREE.BufferGeometry>, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; B.pelvis.add(o); return o; };
    const buckleShape = (w: number, h: number, rim: number) => {
      const box = (path: InstanceType<typeof THREE.Path>, x: number, y: number) => path.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).lineTo(-x, -y);
      const outer = new THREE.Shape(), hole = new THREE.Path(); box(outer, w / 2, h / 2); box(hole, w / 2 - rim, h / 2 - rim); outer.holes.push(hole);
      return new THREE.ExtrudeGeometry(outer, { depth: 0.08, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
    };
    const buckle = onWaist(buckleShape(1.9, 1.65, 0.2), brass), prong = onWaist(new THREE.BoxGeometry(1.7, 0.14, 0.14), brass);
    const waistButton = onWaist(new THREE.CylinderGeometry(0.34, 0.38, 0.14, 24).rotateX(Math.PI / 2), brass);
    const keeper = onWaist(new THREE.BoxGeometry(0.4, 1.5, 0.12), beltMat);
    const LOOP_ANGLES = [FRONT - 0.62, FRONT + 0.62, 0.05, Math.PI - 0.05, FRONT * 3]; // two in front, one each side, one at the back
    const loops = LOOP_ANGLES.map(() => onWaist(new THREE.BoxGeometry(0.42, 1.75, 0.1), bandMat));
    // ---------- Hats ----------
    const HAT_SHEET = { w: 1024, h: 512, low: 0, high: 1 }, HAT_RX = 3.42, HAT_RZ = 3.7, HAT_COLS = 72; // inside size of a hat, in inches from its centre: his head at the hat line, with the hair pressed flat
    type HatStyle = Exclude<HatId, 'none'>;
    const hatCloth = (id: HatStyle) => (art: Art) => {
      const weave: Record<string, WeaveId> = { rib: 'rib', fine: 'fineknit', cotton: 'twill', corduroy: 'rib', felt: 'jersey', straw: 'oxford' };
      fillWeave(art, weave[art.material] ?? 'jersey', REF[id]);
      if (art.material === 'felt') { const FUZZ = 14000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)'; art.c.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 4, 1.5); } }
      if (art.material === 'straw') {
        const STRAWS = 5200; for (let i = 0; i < STRAWS; i++) { const across = i % 2, len = 10 + art.rnd() * 16, x = art.rnd() * art.size.w, y = art.rnd() * art.size.h; for (const [ctx, a] of [[art.c, 0.22], [art.k, 0.4]] as const) { ctx.fillStyle = art.rnd() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(50,30,5,${a})`; ctx.fillRect(x, y, across ? len : 2.5, across ? 2.5 : len); } }
      }
    };
    const PANELS = 6, STITCH_GAP = 0.035;
    const capPanels = (art: Art) => {
      hatCloth('cap')(art);
      // Gap at the back with its strap
      const gapEdge = Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return [BACK + 0.36 * Math.cos(t), 0.09 + 0.24 * Math.sin(t)]; });
      area(art, art.c, gapEdge, '#2c1a1c'); line(art, art.c, gapEdge, 'rgba(0,0,0,.4)', 5); seam(art, gapEdge.map(([a, v]) => [BACK + (a - BACK) * 1.15, v * 1.12]), '#7587ad', 1, 0);
      for (let i = 0; i < PANELS; i++) { const a = FRONT + (i / PANELS) * TURN, low = i === PANELS / 2 ? 0.38 : 0; line(art, art.k, [[a, low], [a, 1]], '#222', 5); for (const s of [1, -1]) line(art, art.c, [[a + s * STITCH_GAP, low], [a + s * STITCH_GAP, 1]], art.tint('#7587ad'), 1.6, [6, 4]); }
      for (let i = 0; i < PANELS; i++) { const a = FRONT + ((i + 0.5) / PANELS) * TURN; rub(art, a, 0.62, 0.06, 0.022, '#141a2a', 1); }
    };
    const capBill = (art: Art) => { hatCloth('cap')(art); const ROWS = 6; for (let i = 1; i <= ROWS; i++) line(art, art.c, [[0, i * 0.075], [TURN, i * 0.075]], art.tint('#7587ad'), 1.8, [7, 4]); };
    const fade = (color: string, amount: number) => (art: Art) => { clouds(art, [color], 60, 0.16, amount); };
    const hatSheet = (id: HatStyle, stages: Stage[], relief: number, rough: number) => paintedSheet(HAT_SHEET, stages, relief, rough, rough, false, REF[id]);
    const hatSheets = {
      beanie: [hatSheet('beanie', [hatCloth('beanie')], 0.12, 1)],
      cap: [hatSheet('cap', [capPanels, fade('#7c8db0', 0.2)], 0.05, 0.9), hatSheet('cap', [capBill, art => { fade('#7c8db0', 0.2)(art); edgeWear(art, [[0, 0.5], [TURN, 0.5]], '#a9b6d0', 0.9); }], 0.05, 0.9)],
      fedora: [hatSheet('fedora', [hatCloth('fedora')], 0.04, 1), hatSheet('fedora', [hatCloth('fedora')], 0.04, 1)],
      cowboy: [hatSheet('cowboy', [hatCloth('cowboy'), fade('#c9a883', 0.22)], 0.04, 1), hatSheet('cowboy', [hatCloth('cowboy'), fade('#c9a883', 0.22)], 0.04, 1)],
    };
    const HAT_Y = 7.35, HAT_Z = 0.2, HAT_TILT = -0.16; // sits just above the brows and lower at the back
    const hatGroups = Object.fromEntries((Object.keys(hatSheets) as HatStyle[]).map(id => {
      const g = new THREE.Group(); g.position.set(0, HAT_Y - NECK_SHORTEN, HAT_Z); g.rotation.x = HAT_TILT; g.visible = false; B.head.add(g); return [id, g];
    })) as Record<HatStyle, InstanceType<typeof THREE.Group>>;
    const onHat = (id: HatStyle, g: Geo, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; hatGroups[id].add(o); return o; };
    /** Smooth surface spun from a side profile of [share of the head's size, height]. */
    const spun = (profile: number[][], bend: (p: { x: number; y: number; z: number }, a: number) => { x: number; y: number; z: number } = p => p) => {
      const ROWS = 48, pts = new THREE.SplineCurve(profile.map(([q, y]) => new THREE.Vector2(q, y))).getSpacedPoints(ROWS);
      return tube(ROWS, HAT_COLS, (i, a) => { const q = Math.max(0, pts[i].x); return bend({ x: Math.cos(a) * q * HAT_RX, y: pts[i].y, z: Math.sin(a) * q * HAT_RZ }, a); });
    };
    /** A brim or bill with a top and an underside. At gives a point from the head (0) to the outer edge (1). */
    const brim = (at: (t: number, a: number) => { x: number; y: number; z: number }, closed: boolean) => {
      const HALF = 10, THICK = 0.1;
      return tube(HALF * 2, HAT_COLS, (i, a) => { const t = 1 - Math.abs(i - HALF) / HALF, p = at(t, a); return { ...p, y: p.y + (i < HALF ? -THICK : i > HALF ? THICK : 0) * Math.min(1, (1 - t) * HALF), v: i / (HALF * 2) }; }, false, closed);
    };

    // Beanie: turned-up cuff, then a soft dome that leans back slightly
    onHat('beanie', spun([[1, -0.3], [1.06, -0.5], [1.1, -0.1], [1.12, 0.8], [1.1, 1.7], [1.05, 1.95], [1.02, 1.9], [1.05, 2.3], [1.01, 2.95], [0.9, 3.65], [0.7, 4.2], [0.4, 4.55], [0, 4.68]], p => ({ ...p, z: p.z - 0.5 * smooth(2.5, 5, p.y) })), hatSheets.beanie[0].mat);

    // Baseball cap: six panels, a button on top and a curved bill
    onHat('cap', spun([[1, -0.15], [1.03, 0.3], [1.04, 1.25], [1.0, 2.15], [0.87, 3], [0.62, 3.62], [0.32, 3.9], [0, 3.96]]), hatSheets.cap[0].mat);
    const BILL_HALF = 1.12, BILL_REACH = 3.4;
    onHat('cap', brim((t, turn) => {
      const off = 1 - (turn / TURN) * 2, a = off * BILL_HALF, x = Math.sin(a) * HAT_RX * 1.03 * (1 + 0.05 * t), z = Math.cos(a) * HAT_RZ * 1.03 + t * BILL_REACH * Math.sqrt(Math.max(0, 1 - off * off));
      return { x, y: 0.12 - 0.075 * x * x * smooth(0, 0.7, t) - 0.45 * t, z };
    }, false), hatSheets.cap[1].mat);
    const capButton = onHat('cap', ball, hatSheets.cap[1].mat); capButton.scale.set(0.32, 0.16, 0.32); capButton.position.y = 3.98;

    // Fedora and cowboy hat share a shaped felt crown, a wide brim and a band
    interface FeltPlan { height: number; taper: number; groove: number; pinch: number; pinchAt: number; reach: (a: number) => number; lift: (a: number) => number; bandTop: number }
    const feltHat = (id: 'fedora' | 'cowboy', p: FeltPlan, band: Mat) => {
      const { height: h, taper } = p, side = (y: number) => lerp(1.02, taper, clamp(y / (h * 0.86)));
      const dent = (a: number, at: number) => { let d = a - at; d -= Math.round(d / TURN) * TURN; return Math.exp(-((d / 0.36) ** 2)); };
      onHat(id, spun([[1.02, 0], [side(h * 0.3), h * 0.3], [side(h * 0.6), h * 0.6], [side(h * 0.86), h * 0.86], [taper * 0.93, h * 0.97], [taper * 0.75, h], [taper * 0.4, h], [0, h]], (q, a) => {
        // A groove along the top, and a dent each side of the front where fingers would hold it
        const top = smooth(h * 0.8, h, q.y), squeeze = 1 - p.pinch * (dent(a, FRONT + p.pinchAt) + dent(a, FRONT - p.pinchAt)) * smooth(h * 0.35, h * 0.9, q.y);
        return { x: q.x * squeeze, y: q.y - p.groove * top * Math.exp(-((q.x / 1.05) ** 2)) + 0.07 * q.z * top, z: q.z * (squeeze + 1) / 2 };
      }), hatSheets[id][0].mat);
      onHat(id, brim((t, a) => { const reach = p.reach(a) * t; return { x: Math.cos(a) * (HAT_RX * 1.0 + reach), y: p.lift(a) * t * t, z: Math.sin(a) * (HAT_RZ * 1.0 + reach) }; }, true), hatSheets[id][1].mat);
      onHat(id, spun([[1.0, 0.1], [side(0.1) + 0.03, 0.1], [side(p.bandTop / 2) + 0.03, p.bandTop / 2], [side(p.bandTop) + 0.03, p.bandTop], [side(p.bandTop) - 0.02, p.bandTop + 0.04]]), band);
    };
    const ribbonMat = mat('#2a2320', 0.55), hatStrapMat = mat('#4a2a18', 0.5);
    feltHat('fedora', { height: 4.5, taper: 0.8, groove: 0.95, pinch: 0.13, pinchAt: 0.62, reach: () => 2.5, lift: a => 0.15 - 0.85 * Math.max(0, Math.sin(a)) + 0.95 * Math.max(0, -Math.sin(a)), bandTop: 1.4 }, ribbonMat);
    const bow = onHat('fedora', new THREE.BoxGeometry(0.16, 1.1, 1.5), ribbonMat); bow.position.set(HAT_RX * 1.04, 0.78, 0.2);
    feltHat('cowboy', { height: 5.2, taper: 0.8, groove: 1.05, pinch: 0.15, pinchAt: 0.75, reach: a => lerp(3.7, 2.9, Math.cos(a) ** 2), lift: a => 2.5 * Math.cos(a) ** 4 - 0.75 * Math.sin(a) ** 2, bandTop: 0.7 }, hatStrapMat);
    const hatBuckle = onHat('cowboy', buckleShape(0.7, 0.6, 0.12), brass); hatBuckle.position.set(HAT_RX * 1.05, 0.42, 0); hatBuckle.rotation.y = Math.PI / 2;

    // ---------- Hood ----------
    const hood = skin(new THREE.BufferGeometry(), collarSheets.hoodie.mat), cordMat = mat('#f0ece2', 0.9), cords = skin(new THREE.BufferGeometry(), cordMat);
    /** The hood lying down: up round the neck, over, and into a soft pouch behind. It starts inside a jacket's collar at the front and lies outside it at the back. */
    const SCARF_HOOD = 0.5; // how far a hood parts at the front for a scarf, as an angle
    const layHood = (size: Size, inner: number, outer: number, collars: CollarPlan[], GAP = 0.03) => {
      const ROWS = 44, COLS = 160, CLEAR = 0.2;
      // The hood comes up inside any fold-over collar, over its top edge and down the outside, so the two never cross.
      const SAMPLES = 28, SLOPE = 1.5, profiles = new Map<number, { r: number; y: number }[]>();
      const profileAt = (turn: number) => {
        let found = profiles.get(turn); if (found) return found;
        const fromFront = GAP + (turn / TURN) * (TURN - 2 * GAP);
        found = collars.flatMap(plan => { const u = clamp((fromFront - plan.gap) / (TURN - 2 * plan.gap)); return Array.from({ length: SAMPLES + 1 }, (_, i) => { const q = collarPoint(plan, (7 * i) / SAMPLES, u); return { r: Math.hypot(q.x, q.z), y: q.y }; }); });
        profiles.set(turn, found); return found;
      };
      const EASE = 0.3, widest = Math.min(...collars.map(c => c.gap)), overCollar = (at: { x: number; y: number; z: number }, t: number, turn: number) => {
        const fromFront = GAP + (turn / TURN) * (TURN - 2 * GAP), here = smooth(widest - EASE, widest, Math.min(fromFront, TURN - fromFront)); if (!collars.length || !here) return;
        const profile = profileAt(turn), top = Math.max(...profile.map(p => p.y)), inside = Math.min(...profile.map(p => p.r)) - CLEAR, now = Math.hypot(at.x, at.z);
        at.y += here * Math.max(0, top + CLEAR - at.y) * smooth(0.12, 0.3, t) * (1 - smooth(0.52, 0.8, t));
        const need = Math.max(...profile.map(p => p.r + CLEAR - SLOPE * Math.max(0, at.y - p.y)));
        const goal = lerp(Math.min(now, inside), Math.max(now, need), smooth(0.28, 0.46, t)), k = lerp(1, goal / now, here); at.x *= k; at.z *= k;
      };
      swap(hood, tube(ROWS, COLS, (i, turn) => {
        const t = 1 - i / ROWS, a = FRONT + GAP + (turn / TURN) * (TURN - 2 * GAP), back = smooth(-0.25, 0.85, -Math.sin(a)), tip = smooth(0.55, 1, -Math.sin(a)), near = 2.45 + lerp(inner, outer, smooth(-0.75, 0.1, -Math.sin(a)));
        const path = [[0, 0.1, -0.6], [0.2, 0.1, lerp(0.6, 1.1, back)], [0.34, 0.45, lerp(1, 1.75, back)], [0.5, lerp(0.85, 1.7, back), lerp(0.7, 1.1, back)], [0.72, lerp(1.15, 2.5, back), lerp(-0.1, -1.2, back) - 0.8 * tip], [0.9, lerp(1.2, 2.5, back), lerp(-0.7, -3.3, back) - 2.2 * tip], [1, lerp(1, 1.3, back), lerp(-0.95, -4.1, back) - 3 * tip]];
        const fold = 0.13 * back * Math.sin(t * 15 + 1.6 * Math.cos(a * 2)) * smooth(0.3, 0.5, t) + 0.06 * Math.sin(a * 7 + t * 5) - 0.22 * Math.exp(-(((a - BACK) / 0.05) ** 2)) * smooth(0.3, 0.5, t), q = near + along(path.map(p => [p[0], p[1]]), t) + fold;
        const at = { x: Math.cos(a) * q, y: COLLAR_BASE_Y + along(path.map(p => [p[0], p[2]]), t) - 0.7 * Math.max(0, Math.sin(a)) ** 2 - 1.15 * Math.exp(-(((a - FRONT - (a > BACK ? TURN : 0)) / 0.42) ** 2)) * smooth(0.05, 0.3, t), z: Math.sin(a) * q };
        if (t > 0.45) restOn(size, at, 0.15 + (0.25 + 0.5 * back) * Math.sin(Math.PI * clamp((t - 0.45) / 0.55)));
        overCollar(at, t, turn);
        return { ...at, w: [['spine', 1]] as Weights };
      }, false, false));
    };
    /** Two drawstrings hanging down the chest. */
    const layCords = (size: Size, inner: number) => {
      const N = 24, LENGTHS = [6.4, 5.6], TOP = 57.4;
      swap(cords, tube((N + 3) * 2 - 1, 8, (i, t) => {
        const n = i < N + 3 ? 0 : 1, k = i % (N + 3), end = k === 0 || k === N + 2, y = TOP - LENGTHS[n] * (1 - clamp((k - 1) / N)), a = FRONT + (n ? -1 : 1) * (0.2 + 0.03 * Math.sin(y)), { rx, rz } = size(y), r = end ? 0 : y < TOP - LENGTHS[n] + 0.5 ? 0.14 : 0.09;
        return { x: Math.cos(a) * (rx + 0.3) + Math.cos(t) * r, y, z: Math.max(Math.sin(a) * (rz + 0.3), (2.6 + inner) * smooth(56, 57.4, y)) + Math.sin(t) * r, w: torsoWeights(y) };
      }));
    };

    // ---------- Bags ----------
    const BAG_SHEET = { w: 1024, h: 512, low: 0, high: 1 };
    const bagCloth = (id: string, draw: (art: Art) => void) => paintedSheet(BAG_SHEET, [art => {
      fillWeave(art, ({ nylon: 'nylon', leather: 'leather', canvas: 'twill' } as Record<string, WeaveId>)[art.material] ?? 'nylon', REF[id]);
      if (art.material === 'leather') { const PEBBLES = 9000; for (let i = 0; i < PEBBLES; i++) { art.k.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.28)'; art.k.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 3); } }
      draw(art);
    }, art => { clouds(art, ['#8a8580'], 40, 0.16, 0.16); for (const v of [0.06, 0.94]) edgeWear(art, ring(v), '#a7a098', 0.6); }], 0.05, 0.7, 0.75, false, REF[id]);
    const zipLine = (art: Art, pts: number[][]) => { line(art, art.c, pts, 'rgba(0,0,0,.6)', 13); line(art, art.c, pts, 'rgba(255,255,255,.5)', 4, [3, 3]); line(art, art.k, pts, '#fff', 13); };
    const FLAP_V = 0.26; // the messenger's flap stops this far up the bag
    const bagSheets = {
      crossbody: bagCloth('crossbody', art => { zipLine(art, [[0.1, 0.78], [Math.PI - 0.1, 0.78]]); patch(art, box(FRONT - 0.62, FRONT + 0.62, 0.14, 0.6), 'rgba(255,255,255,.3)', 'rgba(0,0,0,.4)'); zipLine(art, [[FRONT - 0.5, 0.53], [FRONT + 0.5, 0.53]]); }),
      sling: bagCloth('sling', art => { zipLine(art, [[0.25, 0.7], [Math.PI - 0.25, 0.7]]); patch(art, box(FRONT - 0.5, FRONT + 0.72, 0.16, 0.54), 'rgba(255,255,255,.3)', 'rgba(0,0,0,.4)'); zipLine(art, [[FRONT - 0.4, 0.48], [FRONT + 0.62, 0.48]]); }),
      messenger: bagCloth('messenger', art => {
        // A big flap over the front, held by two buckled straps
        const flap = [[0.32, 0.99], [0.36, FLAP_V + 0.03], [0.5, FLAP_V], [Math.PI - 0.5, FLAP_V], [Math.PI - 0.36, FLAP_V + 0.03], [Math.PI - 0.32, 0.99]]; line(art, art.c, flap, 'rgba(0,0,0,.5)', 12); seam(art, flap.map(([a, v]) => [a, v + 0.025]), 'rgba(235,220,190,.6)', 1, 0.2);
        for (const a of [FRONT - 0.62, FRONT + 0.62]) { patch(art, box(a - 0.1, a + 0.1, 0.16, 0.72), 'rgba(235,220,190,.55)', 'rgba(0,0,0,.45)'); line(art, art.c, [...box(a - 0.14, a + 0.14, 0.34, 0.45), [a - 0.14, 0.34]], '#c2a162', 9); line(art, art.k, [...box(a - 0.14, a + 0.14, 0.34, 0.45), [a - 0.14, 0.34]], '#fff', 9); }
      }),
      // Its sheet covers one broad face, laid on both sides
      briefcase: bagCloth('briefcase', art => {
        const at = (u: number) => u * TURN, metalCase = art.material === 'aluminum';
        if (metalCase) { for (let v = 0.09; v < 0.95; v += 0.075) { line(art, art.c, [[at(0.03), v], [at(0.97), v]], 'rgba(0,0,0,.3)', 9); line(art, art.c, [[at(0.03), v + 0.016], [at(0.97), v + 0.016]], 'rgba(255,255,255,.35)', 5); line(art, art.k, [[at(0.03), v], [at(0.97), v]], '#000', 11); } return; }
        const edge = [...box(at(0.025), at(0.975), 0.04, 0.96), [at(0.025), 0.04]]; seam(art, edge, 'rgba(235,210,160,.7)', 1, 0.2);
        const frame = [...box(at(0.06), at(0.94), 0.09, 0.91), [at(0.06), 0.09]]; line(art, art.c, frame, 'rgba(0,0,0,.35)', 5); line(art, art.k, frame, '#000', 7);
      }),
      tote: bagCloth('tote', art => { seam(art, ring(0.93), 'rgba(90,70,45,.6)', 1, 0.2); for (const s of [0, Math.PI]) for (const off of [-0.5, 0.5]) patch(art, box(s + off - 0.1, s + off + 0.1, 0.8, 0.98), 'rgba(90,70,45,.6)', 'rgba(0,0,0,.25)'); }),
      backpack: bagCloth('backpack', art => { zipLine(art, Array.from({ length: 33 }, (_, i) => { const t = (i / 32) * Math.PI; return [BACK + 1.05 * Math.cos(t), 0.42 + 0.46 * Math.sin(t)]; })); patch(art, [[BACK - 0.72, 0.08], [BACK + 0.72, 0.08], [BACK + 0.72, 0.42], [BACK + 0.6, 0.48], [BACK - 0.6, 0.48], [BACK - 0.72, 0.42]], 'rgba(255,255,255,.25)', 'rgba(0,0,0,.4)'); zipLine(art, [[BACK - 0.55, 0.43], [BACK + 0.55, 0.43]]); }),
    };
    /** A soft box with rounded edges, wide across x and deep along z. Place moves each point to where the bag hangs. */
    const pouch = (w: number, h: number, d: number, place: (p: { x: number; y: number; z: number }) => { x: number; y: number; z: number }, weights?: Weights) => tube(40, 72, (i, a) => {
      const v = i / 40, up = (v - 0.5) * 2, round = (1 - Math.min(1, Math.abs(up)) ** 7) ** (1 / 5), pow = (c: number) => Math.sign(c) * Math.abs(c) ** 0.42, sag = 1 + 0.07 * Math.cos(up * 1.6 + 0.6);
      return { ...place({ x: pow(Math.cos(a)) * (w / 2) * lerp(0.82, 1, round) * (round ? 1 : 0.01), y: (up * h) / 2, z: pow(Math.sin(a)) * (d / 2) * round * sag }), w: weights };
    });
    const strapMat = mat('#27272c', 0.8), crossbody = skin(new THREE.BufferGeometry(), bagSheets.crossbody.mat), backpack = skin(new THREE.BufferGeometry(), bagSheets.backpack.mat), sling = skin(new THREE.BufferGeometry(), bagSheets.sling.mat), messenger = skin(new THREE.BufferGeometry(), bagSheets.messenger.mat), straps = [0, 1].map(() => skin(new THREE.BufferGeometry(), strapMat));
    /** A strap lying on the clothes, through a list of [angle round the body, height]. */
    /** The direction a garment's surface faces, averaged over a few inches of height so a strap turns gradually. */
    /** The outermost layer's squared-off shape, if it has one. A vest worn on the outside is boxier than an oval. */
    let squared: ((y: number) => number) | null = null;
    const boxed = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power;
    /** A point on the outermost cloth, at an angle round the body and a height. */
    const onCloth = (size: Size, a: number, y: number) => { const { rx, rz } = size(y); return V(Math.cos(a) * rx, y, boxed(Math.sin(a), squared?.(y) ?? 1) * rz); };
    const facing = (size: Size, a: number, y: number) => {
      const SPAN = 1.2, up = size(y + SPAN), down = size(y - SPAN), { rx, rz } = size(y), lean = -(up.rx - down.rx + up.rz - down.rz) / (4 * SPAN);
      const NUDGE = 0.04, before = onCloth(size, a - NUDGE, y), after = onCloth(size, a + NUDGE, y), flatOut = squared ? V(after.z - before.z, 0, before.x - after.x) : V(Math.cos(a) / rx, 0, Math.sin(a) / rz);
      return flatOut.normalize().setY(clamp(lean, -0.3, 1.6)).normalize();
    };
    /** How far a strap rides up to cross a camp collar that lies over a vest or cardigan, in inches. Set in dress(). */
    let collarUnderStrap = 0;
    const strap = (size: Size, path: number[][], width: number, clear: number) => {
      const ROWS = 110, curve = new THREE.CatmullRomCurve3(path.map(([a, y]) => V(a * 6, y, 0))), pts = curve.getSpacedPoints(ROWS).map(p => { const a = p.x / 6, n = facing(size, a, p.y), off = clear + 0.06 * smooth(54, 56.5, p.y) + collarUnderStrap * smooth(51.5, 54, p.y) * smooth(-0.4, 0.2, Math.sin(a)); return { p: onCloth(size, a, p.y).addScaledVector(n, off), n }; });
      return tube(ROWS, 12, (i, t) => { const { p, n } = pts[i], forearm = pts[Math.min(ROWS, i + 1)].p.clone().sub(pts[Math.max(0, i - 1)].p).normalize(), side = forearm.cross(n).normalize(), c = Math.cos(t), q = Math.sin(t); const o = p.clone().addScaledVector(side, Math.sign(c) * Math.abs(c) ** 0.3 * width / 2).addScaledVector(n, q * 0.09); return { x: o.x, y: o.y, z: o.z, w: torsoWeights(o.y) }; });
    };
    // The tote and briefcase hang from his hand, so they are moved every frame instead of being tied to the skeleton
    const toteHandle = mat('#dccfb4', 0.9), tote = new THREE.Group(), TOTE = { w: 12.5, h: 13, d: 3.2, drop: 7.4 }; root.add(tote); {
      const add = (g: Geo, m: Mat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; tote.add(o); };
      add(pouch(TOTE.d, TOTE.h, TOTE.w, p => ({ x: p.x, y: p.y - TOTE.drop - TOTE.h / 2 + 0.4, z: p.z })), bagSheets.tote.mat);
      for (const s of [1, -1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[3.2, -TOTE.drop - 1.4], [2.9, -TOTE.drop + 1.5], [1.5, -1.4], [0, -0.3], [-1.5, -1.4], [-2.9, -TOTE.drop + 1.5], [-3.2, -TOTE.drop - 1.4]].map(([z, y]) => V(s * (y < -5 ? 1.35 : 0.3), y, z))), 40, 0.2, 8), toteHandle);
    }

    const caseMetal = mat('#c2a162', 0.35), caseHandle = mat('#4a2817', 0.6), briefcase = new THREE.Group(), CASE = { w: 16.5, h: 11.6, d: 3.3, drop: 1.9 }; caseMetal.metalness = 0.4; root.add(briefcase); {
      const add = (g: Geo, m: Mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; briefcase.add(o); };
      const BEVEL = 0.45, CORNER = 0.8, x = CASE.w / 2 - BEVEL, y = CASE.h / 2 - BEVEL, face = new THREE.Shape();
      face.moveTo(-x + CORNER, -y); face.lineTo(x - CORNER, -y); face.quadraticCurveTo(x, -y, x, -y + CORNER); face.lineTo(x, y - CORNER); face.quadraticCurveTo(x, y, x - CORNER, y); face.lineTo(-x + CORNER, y); face.quadraticCurveTo(-x, y, -x, y - CORNER); face.lineTo(-x, -y + CORNER); face.quadraticCurveTo(-x, -y, -x + CORNER, -y);
      const deep = CASE.d - BEVEL * 2, shell = new THREE.ExtrudeGeometry(face, { depth: deep, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 5, curveSegments: 10 }); shell.translate(0, 0, -deep / 2);
      const [at, out] = ['position', 'normal'].map(k => shell.getAttribute(k) as InstanceType<typeof THREE.BufferAttribute>), uv: number[] = [], white: number[] = [];
      // The narrow sides take plain leather from the middle of the sheet, so the corner patches don't smear round them
      for (let i = 0; i < at.count; i++) { const u = at.getX(i) / CASE.w, v = at.getY(i) / CASE.h; if (Math.abs(out.getZ(i)) > 0.5) uv.push(u + 0.5, v + 0.5); else uv.push(0.5 + at.getZ(i) / CASE.w, 0.5 + (u + v) * 0.4); white.push(1, 1, 1); }
      shell.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shell.setAttribute('color', new THREE.Float32BufferAttribute(white, 3)); shell.rotateY(-Math.PI / 2);
      const top = -CASE.drop; add(shell, bagSheets.briefcase.mat, 0, top - CASE.h / 2);
      // The line where it opens, two latches, and a handle between caseMetal mounts
      add(new THREE.BoxGeometry(0.16, 0.07, CASE.w - 2.6), caseMetal, 0, top);
      for (const s of [1, -1]) { add(new THREE.BoxGeometry(1.1, 0.22, 1.3), caseMetal, 0, top + 0.05, s * 5.2); add(new THREE.BoxGeometry(0.7, 0.5, 0.6), caseMetal, 0, top + 0.15, s * 2.3); }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-2.3, 0.2], [-2.15, 1.2], [-1.4, 1.75], [0, 1.85], [1.4, 1.75], [2.15, 1.2], [2.3, 0.2]].map(([z, h]) => V(0, top + h, z))), 40, 0.33, 10), caseHandle);
    }
    /** Bags carried in his right hand: their size, how far below the hand they start, how far out he holds them, and how much they may tilt. */
    const HELD = { tote: { bag: tote, ...TOTE, reach: 2.4, tilt: 0.6 }, briefcase: { bag: briefcase, ...CASE, reach: 0 /* set in dress(), to just clear his clothes */, tilt: 0.12 } };
    /** How far his right hand moves out to rest over a messenger bag on that hip. Set in dress(). */
    let overSatchel = 0;
    const heldBag = () => S.bag === 'tote' || S.bag === 'briefcase' ? HELD[S.bag] : null;

    // ---------- Glasses ----------
    const frameMat = mat('#c79a4a', 0.3), rimMat = new THREE.MeshStandardMaterial({ color: '#c9a45a', roughness: 0.28, metalness: 0.45 }), tintedLens = new THREE.MeshStandardMaterial({ roughness: 0.05, transparent: true, side: THREE.DoubleSide }), solidLens = mat('#17161b', 0.12), lensMeshes: InstanceType<typeof THREE.Mesh>[] = [];
    const glasses = Object.fromEntries((['round', 'shades', 'club', 'aviator', 'wrap'] as const).map(id => { const g = new THREE.Group(); g.position.y = -NECK_SHORTEN; g.visible = false; B.head.add(g); return [id, g]; })) as Record<Exclude<GlassesId, 'none'>, InstanceType<typeof THREE.Group>>;
    {
      type FrameId = keyof typeof glasses;
      const EYE_X = 1.42, LENS_Y = 5.85, LENS_Z = 4.55, WRAP_TURN = 0.2, AROUND = 72;
      const add = (id: FrameId, g: Geo, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = true; glasses[id].add(o); if (m === solidLens) lensMeshes.push(o); return o; };
      /** Sets a part in front of one eye, turned a little to follow his face. */
      const atEye = (o: InstanceType<typeof THREE.Mesh>, s: number, forward = 0) => { o.position.set(s * EYE_X, LENS_Y, LENS_Z + forward); o.rotation.y = s * WRAP_TURN; };
      const rod = (id: FrameId, pts: number[][], thick: number, m: InstanceType<typeof THREE.Material> = frameMat) => add(id, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x, y, z))), 24, thick, 8), m);
      const wire = (id: FrameId, loop: number[][], thick: number, m: InstanceType<typeof THREE.Material>) => add(id, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop.map(([x, y]) => V(x, y, 0)), true), AROUND, thick, 8, true), m);
      /** An arm back over the ear. */
      const temple = (id: FrameId, s: number, from: number[][], thick: number) => rod(id, [...from, [3.62, 6.2, 1], [3.62, 5.8, -0.3], [3.5, 5.2, -0.8]].map(([x, y, z]) => [s * x, y, z]), thick);
      /** A smooth outline through a few points, given for his left eye with the nose to the left, in inches from the middle of the eye. */
      const outline = (pts: number[][], s: number) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x * s, y, 0)), true).getPoints(AROUND).slice(0, AROUND).map(q => [q.x, q.y]);
      /** The same outline moved outward, by more towards the top if asked. */
      const grown = (loop: number[][], low: number, high = low) => loop.map(([x, y], i) => {
        const [before, after] = [loop[(i + AROUND - 1) % AROUND], loop[(i + 1) % AROUND]], nx = after[1] - before[1], ny = before[0] - after[0], long = Math.hypot(nx, ny), way = nx * x + ny * y > 0 ? 1 : -1, by = lerp(low, high, smooth(-0.3, 0.6, y));
        return [x + (way * nx * by) / long, y + (way * ny * by) / long];
      });
      const shapeOf = (loop: number[][], hole?: number[][]) => { const q = new THREE.Shape(loop.map(([x, y]) => new THREE.Vector2(x, y))); if (hole) q.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y)))); return q; };
      const acetate = { depth: 0.2, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 3 };
      const ROUND = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * TURN) * 1.02, Math.sin((i / 12) * TURN) * 1.02]);
      const WAYFARER = [[-0.9, 0.52], [0, 0.6], [0.98, 0.64], [1.04, 0.2], [0.82, -0.52], [0.1, -0.74], [-0.62, -0.6], [-0.9, 0]];
      const CLUB = [[-0.68, -0.62], [-0.96, -0.02], [-0.88, 0.48], [0, 0.56], [0.98, 0.54], [1.06, 0], [0.76, -0.64], [0.04, -0.84]];
      const AVIATOR = [[-0.8, 0.58], [0.1, 0.72], [0.96, 0.62], [1.2, 0.12], [1.1, -0.48], [0.68, -0.96], [0.08, -1.02], [-0.5, -0.7], [-0.88, -0.06]];
      for (const s of [1, -1]) {
        const lens = (id: FrameId, loop: number[][]) => atEye(add(id, new THREE.ShapeGeometry(shapeOf(loop)), solidLens), s);
        const round = outline(ROUND, s); lens('round', round); atEye(wire('round', round, 0.085, frameMat), s); temple('round', s, [[2.42, 6.1, 4.36], [3.02, 6.12, 3.2]], 0.07);
        const way = outline(WAYFARER, s); lens('shades', way); atEye(add('shades', new THREE.ExtrudeGeometry(shapeOf(grown(way, 0.13, 0.27), grown(way, -0.04)), acetate), frameMat), s, -0.1); temple('shades', s, [[2.62, 6.42, 4.28], [3.12, 6.34, 3.1]], 0.15);
        // Clubmaster: a heavy brow along the top, and a thin metal rim below
        const club = outline(CLUB, s), BROW_LOW = 0.12, top = club.map((q, i) => i).filter(i => club[i][1] > BROW_LOW), outside = grown(club, 0.06, 0.34), inside = grown(club, -0.05);
        lens('club', club); atEye(wire('club', club, 0.055, rimMat), s); atEye(add('club', new THREE.ExtrudeGeometry(shapeOf([...top.map(i => outside[i]), ...top.map(i => inside[i]).reverse()]), acetate), frameMat), s, -0.08); temple('club', s, [[2.58, 6.36, 4.28], [3.12, 6.32, 3.1]], 0.12);
        const pilot = outline(AVIATOR, s); lens('aviator', pilot); atEye(wire('aviator', pilot, 0.06, frameMat), s); temple('aviator', s, [[2.5, 6.3, 4.32], [3.04, 6.28, 3.2]], 0.06);
        // Y2K wrap: slanted lenses that curve with his face, in a molded frame
        const RINGS = 8, onFace = (t: number, r2: number) => { const a = s * (0.48 + 0.41 * r2 * Math.cos(t)), y = 5.92 + r2 * (0.7 * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.85 * (1 + 0.1 * Math.cos(t)) + 0.08 * Math.cos(t)); return { x: Math.sin(a) * 3.76, y, z: 0.3 + Math.cos(a) * 4.66 + 0.1 * (1 - r2 * r2) }; };
        add('wrap', tube(RINGS, 48, (i, t) => onFace(t, i / RINGS), false, false), solidLens);
        add('wrap', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const q = onFace((i / 24) * TURN, 1); return V(q.x, q.y, q.z); }), true), AROUND, 0.13, 8, true), frameMat);
        temple('wrap', s, [[2.78, 6.14, 3.42], [3.3, 6.28, 2.5]], 0.19);
      }
      rod('round', [[0.42, 6, 4.75], [0, 6.2, 4.95], [-0.42, 6, 4.75]], 0.08); rod('shades', [[0.42, 6.18, 4.75], [0, 6.27, 4.88], [-0.42, 6.18, 4.75]], 0.15); rod('club', [[0.5, 6.05, 4.72], [0, 6.2, 4.92], [-0.5, 6.05, 4.72]], 0.075, rimMat);
      rod('aviator', [[0.62, 6.46, 4.7], [0, 6.5, 4.86], [-0.62, 6.46, 4.7]], 0.06); rod('aviator', [[0.5, 6.02, 4.72], [0, 6.16, 4.9], [-0.5, 6.02, 4.72]], 0.06); rod('wrap', [[0.42, 5.9, 4.96], [0, 6.08, 5.08], [-0.42, 5.9, 4.96]], 0.15);
    }
    const fitGlasses = () => {
      if (S.glasses === 'none') return;
      const lens = LENSES[materialOf(S.glasses) as LensId], seeThrough = lens.opacity < 1, m = seeThrough ? tintedLens : solidLens;
      m.color.set(lens.color); m.opacity = lens.opacity; solidLens.metalness = lens.shine ?? 0; frameMat.color.set(colorOf(S.glasses)); frameMat.metalness = S.glasses === 'round' || S.glasses === 'aviator' ? 0.45 : 0;
      for (const mesh of lensMeshes) { solid.set(mesh, m); mesh.castShadow = !seeThrough; if (!S.dark) mesh.material = m; }
    };

    // ---------- Chain ----------
    const LINKS = 104, PEARLS = 72, BEAD = 0.15, metal = new THREE.MeshStandardMaterial({ color: '#c3c7ce', roughness: 0.25, metalness: 0.5 }), pearlMat = mat('#f1ebe0', 0.22);
    const necklaces = { links: new THREE.InstancedMesh(new THREE.TorusGeometry(BEAD, 0.045, 8, 18).scale(1.35, 1, 1), metal, LINKS), pearls: new THREE.InstancedMesh(new THREE.SphereGeometry(BEAD, 16, 12), pearlMat, PEARLS) };
    for (const m of Object.values(necklaces)) { m.castShadow = true; m.frustumCulled = false; B.spine.add(m); }
    /** A layer's shape and its front edge, as an angle from the middle at each height. */
    interface Front { size: Size; gap: (y: number) => number }
    const layChain = (id: Exclude<ChainId, 'none'>, size: Size, collar: CollarPlan | null, layers: Front[], overKnit: boolean) => {
      // Over a buttoned shirt it hangs in a narrow curve too, from under the collar's points.
      const HALF_ARC = 0.56, ROUND = 2.3;
      /** Links that something worn on top covers: those behind his neck, or past that layer's front edge. */
      const TUCKED = -0.04, SHOWING = 0.8, edgeAt = ({ size: over, gap }: Front, y: number) => Math.sin(gap(y)) * over(y).rx, pastEdge = (x: number, y: number) => Math.max(-9, ...layers.map(l => Math.abs(x) - edgeAt(l, y))), buried = (p: { x: number; y: number; z: number }) => layers.length > 0 && (p.z < 0 || pastEdge(p.x, p.y + SPINE_Y) > TUCKED);
      const TOP = overKnit ? 58.4 : 59.3; // over a sweater it lies round the foot of the neckband, not on top of it
      const mesh = necklaces[id], count = mesh.count, SAMPLES = 240, PAST_COLLAR = 1.3, SHORTEST = 2.6, OFF_SHIRT = 0.16; let drop = (id === 'links' ? 4.4 : SHORTEST) + (collar ? PAST_COLLAR : 0);
      while (drop > SHORTEST && pastEdge(0, 59.3 - drop) > -SHOWING) drop -= 0.1; // where the opening is too narrow to show the bottom of it, it sits higher
      /** Links covered by the folded-over part of the shirt's collar are left out. */
      const covered = (p: { x: number; y: number; z: number }) => { if (!collar) return false; const u = (((Math.atan2(p.z, p.x) - FRONT - collar.gap) % TURN) + TURN) % TURN / (TURN - 2 * collar.gap); return u <= 1 && p.y + SPINE_Y > collarPoint(collar, COLLAR_STEPS, u).y - 0.05; };
      const at = (a: number) => { const start = { x: Math.cos(a) * 3, y: TOP - (drop - 59.3 + TOP) * (collar ? Math.max(0, 1 - (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) / HALF_ARC) ** ROUND) : smooth(-0.6, 1, Math.sin(a)) ** 1.6), z: Math.sin(a) * 2.8 }; if (overKnit) { // seen from above it is an oval as wide as the neckband, and each link drops until it lands on the knit
        const foot = size(TOP); let low = TOP - (drop - 59.3 + TOP), high = TOP; start.x = Math.cos(a) * foot.rx; start.z = Math.sin(a) * (Math.sin(a) > 0 ? size(low).rz : foot.rz);
        for (let i = 0; i < 20; i++) { const y = (low + high) / 2, { rx, rz } = size(y); if (Math.hypot(start.x / rx, start.z / rz) > 1) high = y; else low = y; } start.y = Math.sin(a) > 0 ? Math.min(low, TOP - (drop - 59.3 + TOP) * Math.sin(a) ** 2.4) : TOP;
      } const q = restOn(size, start, overKnit ? OFF_SHIRT : lerp(OFF_SHIRT, -OFF_SHIRT, smooth(-0.25, 0, pastEdge(start.x, start.y)))) /* sinks out of sight as it passes under an edge */; return V(q.x, q.y - SPINE_Y, q.z); };
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: SAMPLES }, (_, i) => at((i / SAMPLES) * TURN)), true), m4 = new THREE.Matrix4();
      for (let i = 0; i < count; i++) {
        const p = curve.getPointAt(i / count), x = curve.getTangentAt(i / count), out = V(p.x, 0.6, p.z).normalize(), y = out.clone().cross(x).normalize(), z = x.clone().cross(y), tip = i % 2 ? 0.95 : -0.35; // links lie alternately flat and on edge
        mesh.setMatrixAt(i, m4.makeBasis(x, y.clone().multiplyScalar(Math.cos(tip)).addScaledVector(z, Math.sin(tip)), z.clone().multiplyScalar(Math.cos(tip)).addScaledVector(y, -Math.sin(tip))).setPosition(p).scale(V(1, 1, 1).multiplyScalar(covered(p) || buried(p) ? 0 : 1)));
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    /** Puts on everything that lies on top of the clothes: the hood, bags, glasses and chain. */
    const dressExtras = (outside: Size, slungOn: Size, innerRoom: number, outerRoom: number, chainOn: Size, cordsOn: Size, collars: CollarPlan[], chainCollar: CollarPlan | null, overChain: Front[], chainOnKnit: boolean) => {
      const rainHood = S.outer === 'rain', hooded = S.mid === 'hoodie', chestShows = !isShut(S.outer) && !isShut(S.vest) && S.scarf !== 'scarf';
      hood.visible = hooded || rainHood; cords.visible = hooded && chestShows; if (hooded) layCords(cordsOn, innerRoom);
      if (hood.visible) {
        // A rain shell's hood goes over any hoodie's, and parts at the front with the jacket
        const OPEN_HOOD = 0.34, scarfOn = S.scarf === 'scarf', sheet = collarSheets[rainHood ? 'rain' : 'hoodie'].mat; hood.material = sheet; solid.set(hood, sheet);
        layHood(outside, rainHood ? outerRoom - 0.3 : innerRoom + 0.15 + (scarfOn ? SCARF_ROOM : 0), outerRoom, collars, scarfOn && !isShut(S.outer) ? SCARF_HOOD : rainHood && !isShut('rain') ? OPEN_HOOD : undefined);
      }
      for (const [id, g] of Object.entries(glasses)) g.visible = id === S.glasses;
      for (const [id, m] of Object.entries(necklaces)) m.visible = id === S.chain; if (S.chain !== 'none') layChain(S.chain, chainOn, chainCollar, overChain, chainOnKnit);
      const CLEAR = 0.17;
      const slung = { crossbody, sling, messenger }; for (const [id, m] of Object.entries(slung)) m.visible = id === S.bag;
      backpack.visible = S.bag === 'backpack'; for (const [id, h] of Object.entries(HELD)) h.bag.visible = id === S.bag; straps[0].visible = S.bag in slung || backpack.visible; straps[1].visible = backpack.visible;
      if (S.bag === 'crossbody' || S.bag === 'sling' || S.bag === 'messenger') {
        // The strap lies in one slanted plane, from his left shoulder down to his right hip. Each bag sits somewhere along it: a sling on the chest, a messenger flat against the hip.
        const wornAs = SLUNG[S.bag], { size: [W, H, D] } = wornAs, STEPS = 40, BAG_AT = FRONT + wornAs.at, plane = strapPlane(outside, S.bag), height = (a: number) => { let low = 30, high = 61; for (let i = 0; i < 24; i++) { const y = (low + high) / 2, at = onCloth(slungOn, a, y); if (plane(at.x, y, at.z) > 0) high = y; else low = y; } return low; };
        swap(straps[0], strap(slungOn, Array.from({ length: STEPS + 1 }, (_, i) => { const a = BAG_AT + (i / STEPS) * TURN; return [a, height(a)]; }), wornAs.strap, CLEAR));
        const y = height(BAG_AT) - wornAs.below, { rx, rz } = slungOn(y), n = V(Math.cos(BAG_AT) / rx, 0, Math.sin(BAG_AT) / rz).normalize(), across = V(n.z, 0, -n.x), mid = onCloth(slungOn, BAG_AT, y).addScaledVector(n, D / 2 + CLEAR + 0.25), weights = torsoWeights(y);
        // A sling lies along its strap, so it takes the strap's own slant
        const ALONG = 0.3, up = onCloth(slungOn, BAG_AT - ALONG, height(BAG_AT - ALONG)), down = onCloth(slungOn, BAG_AT + ALONG, height(BAG_AT + ALONG)), lean = S.bag === 'sling' ? Math.atan2(up.y - down.y, Math.hypot(up.x - down.x, up.z - down.z)) : wornAs.tilt;
        const FLAP = 0.2, TAPER = 0.34, shaped = (p: { x: number; y: number; z: number }) => S.bag === 'sling' ? { x: p.x, y: p.y * (1 - TAPER * smooth(-W * 0.2, W / 2, p.x)), z: p.z * (1 - 0.3 * smooth(0, W / 2, p.x)) } : S.bag === 'messenger' && p.z > 0 ? { ...p, z: p.z + FLAP * smooth(FLAP_V - 0.02, FLAP_V + 0.02, p.y / H + 0.5) } : p;
        swap(slung[S.bag], pouch(W, H, D, raw => { const p = shaped(raw), o = mid.clone().addScaledVector(across, p.x * Math.cos(lean) - p.y * Math.sin(lean)).addScaledVector(n, p.z); return { x: o.x, y: o.y + p.x * Math.sin(lean) + p.y * Math.cos(lean), z: o.z }; }, weights));
      }
      if (backpack.visible) {
        const SEATED = 0.75; // the padded side sinks this far in, so no gap shows from the side
        const TOP = 55, H = 17, D = 5.6, W = 11.5, y = TOP - H / 2;
        // The pack leans to follow his back, just far enough out that nothing pokes through it
        const high = outside(TOP - 3).rz, low = outside(TOP - H).rz, line = (h: number) => lerp(low, high, (h - TOP + H) / (H - 3)); let bulge = 0; for (let h = TOP - H; h < TOP - 3; h++) bulge = Math.max(bulge, outside(h).rz - line(h));
        swap(backpack, pouch(W, H, D, p => ({ x: p.x * (1 - 0.1 * smooth(0, H / 2, p.y)), y: y + p.y, z: -line(y + p.y) - bulge + SEATED - D / 2 + p.z }), [['spine', 1]]));
        // Each strap runs up from the pack, straight over the shoulder and down the chest, then turns under the arm.
        // For the first part, look out from inside the chest in a slice at a steady distance from the middle, and find the surface in each direction.
        const CORE_Y = 50, OVER_STEPS = 18, RIDGE = clamp(outside(57.1).rx, 5, 6.3), over = Array.from({ length: OVER_STEPS + 1 }, (_, i) => {
          const q = i / OVER_STEPS, turn = lerp(-1.15, 1.6, q), x = q < 0.42 ? lerp(4, RIDGE, smooth(0, 0.42, q)) : lerp(RIDGE, 4.9, smooth(0.42, 0.85, q)), outsideAt = (d: number) => { const h = CORE_Y + d * Math.cos(turn), { rx, rz } = outside(h); return (x / rx) ** 2 + (Math.abs(d * Math.sin(turn)) / rz) ** (2 / (squared?.(h) ?? 1)) > 1; };
          let far = 0; while (far < 12 && !outsideAt(far)) far += 0.05;
          const y = CORE_Y + far * Math.cos(turn), { rx, rz } = outside(y); return [Math.atan2(boxed((far * Math.sin(turn)) / rz, 1 / (squared?.(y) ?? 1)), x / rx), y];
        });
        const path = [...over, [0.86, 47.6], [0.62, 45.6], [0.2, 44], [-0.5, 42.7], [-1.2, 41.8]];
        for (const n of [0, 1]) swap(straps[n], strap(outside, path.map(([a, h]) => [n ? Math.PI - a : a, h]), 1.9, CLEAR));
      }
    };
    const ageExtras = () => {
      if (S.bag !== 'none') { const leather = materialOf(S.bag) === 'leather'; strapMat.color.set(colorOf(S.bag)).multiplyScalar(0.7); toteHandle.color.set(colorOf(S.bag)).multiplyScalar(0.85); caseHandle.color.set(colorOf(S.bag)).multiplyScalar(0.55); const metalCase = materialOf('briefcase') === 'aluminum'; bagSheets.briefcase.mat.metalness = metalCase ? 0.35 : 0; caseMetal.color.set(metalCase ? '#c3c7ce' : '#c2a162'); }
      fitGlasses();
      if (S.chain !== 'none') (S.chain === 'links' ? metal : pearlMat).color.set(colorOf(S.chain));
    };
    /** How far the clothes reach out sideways at each height a carried bag hangs at. Set whenever he is dressed. */
    let besideTote: { side: Vec; withLeg: number }[] = [];
    const GRIP = 2.2, COAT_AIR = 1.9, LEG_AIR = 0.2; // inches from wrist to palm, inches kept between the bag and a swinging coat or a leg
    /** Hangs a bag from his right hand. It leans out just enough to clear his leg, or whatever coat he has on. */
    const holdBag = ({ bag, drop, h: tall, d: deep, tilt }: (typeof HELD)['tote']) => {
      const h = B.hand1.position, top = h.y - GRIP; let lean = 0;
      const carried = (bone: 'pelvis' | 'thigh1', side: Vec) => side.clone().sub(J[bone]).applyQuaternion(B[bone].quaternion).add(B[bone].position);
      for (const { side, withLeg } of besideTote) {
        const at = carried('pelvis', side).lerp(carried('thigh1', side), withLeg), down = top - at.y; // a long coat moves partly with the leg
        if (down > drop - 1 && down < drop + tall) lean = Math.max(lean, (h.x - at.x + deep / 2) / Math.max(down, 1));
      }
      bag.position.set(h.x, top, h.z + 0.2); bag.rotation.set(0, 0.06, -Math.asin(Math.min(lean, tilt)));
    };

    const swap = (m: InstanceType<typeof THREE.Mesh>, g: InstanceType<typeof THREE.BufferGeometry>) => { if (planning) return; m.geometry.dispose(); m.geometry = g; };

    const garments = [pants, ...Object.values(tops).map(t => t.cloth)];
    const scratch = new THREE.Matrix4();
    const simulate = (dt: number) => {
      const bones = new Float32Array(names.length * 16);
      names.forEach((n, i) => { B[n].updateMatrix(); scratch.multiplyMatrices(B[n].matrix, skeleton.boneInverses[i]).toArray(bones, i * 16); });
      for (const g of garments) g.step(bones, dt);
    };

    // ---------- Shoes ----------
    /** Boot shaft: [height, radius]. It follows the shin, while the rest of the boot follows the foot. */
    const BOOT_SHAFT = [[3.8, 2.05], [5.5, 2.15], [8.2, 2.4], [8.6, 2.3]];
    type ShoeRing = [y: number, z: number, halfWidth: number, halfLength: number];
    // ---------- Boot leather ----------
    /** Smooth random bumps in 3D, from 0 to 1. */
    const speck = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
    const noise = (x: number, y: number, z: number) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), ease = (t: number) => t * t * (3 - 2 * t), u = ease(x - i), v = ease(y - j), w = ease(z - k);
      const e00 = lerp(speck(i, j, k), speck(i + 1, j, k), u), e10 = lerp(speck(i, j + 1, k), speck(i + 1, j + 1, k), u), e01 = lerp(speck(i, j, k + 1), speck(i + 1, j, k + 1), u), e11 = lerp(speck(i, j + 1, k + 1), speck(i + 1, j + 1, k + 1), u);
      return lerp(lerp(e00, e10, v), lerp(e01, e11, v), w);
    };
    const UPPER_RINGS: ShoeRing[] = [[1.05, 2.9, 2.12, 5.55], [1.5, 2.88, 2.22, 5.55], [2, 2.75, 2.22, 5.4], [2.45, 2.5, 2.16, 5.08], [2.8, 2.15, 2.05, 4.65], [3.15, 1.7, 1.95, 4.12], [3.5, 1.2, 1.85, 3.6], [3.85, 0.75, 1.79, 3.02], [4.2, 0.35, 1.75, 2.5], [4.7, 0.1, 1.7, 2.1]];
    const CAP_Z = 6.75, UPPER_LOW = 1.05, UPPER_HIGH = 4.7;
    /** One crease across the front of a boot. It runs sideways between two points, measured in inches from the middle and on down the sides. */
    interface Crease { z: number; from: number; to: number; slope: number; bow: number; width: number; depth: number; phase: number }
    // Two or three deep creases per boot, placed unevenly by hand, since feet never bend both boots the same way.
    const DEEP_CREASES: Crease[][] = [
      [{ z: 5.75, from: -2.7, to: 1.9, slope: 0.1, bow: 0.1, width: 0.1, depth: 1, phase: 0.4 }, { z: 5.2, from: -1.1, to: 3.1, slope: -0.13, bow: 0.13, width: 0.075, depth: 0.8, phase: 2.1 }, { z: 6.3, from: 0.3, to: 2.6, slope: -0.2, bow: 0.05, width: 0.055, depth: 0.55, phase: 4 }],
      [{ z: 5.95, from: -1.6, to: 2.9, slope: -0.09, bow: 0.12, width: 0.09, depth: 0.9, phase: 1.3 }, { z: 5.35, from: -3, to: 0.8, slope: 0.17, bow: 0.09, width: 0.1, depth: 1, phase: 3.2 }],
    ];
    const FINE_CREASES = 20;
    const bootCreases = DEEP_CREASES.map((deep, foot) => {
      const rnd = dice(31 + foot * 17), all = [...deep];
      for (let i = 0; i < FINE_CREASES; i++) {
        // Small ones gather round the deep ones and split off at an angle
        const near = deep[Math.floor(rnd() * deep.length)], middle = lerp(near.from, near.to, rnd()), half = 0.2 + rnd() * rnd() * 1.1, slope = near.slope + (rnd() - 0.5) * 0.9;
        all.push({ z: near.z + (rnd() - 0.5) * 1.1 - slope * middle, from: middle - half, to: middle + half, slope, bow: near.bow, width: 0.02 + rnd() * 0.03, depth: 0.2 + rnd() * 0.45, phase: rnd() * 6 });
      }
      return all;
    });
    /** How far into a crease, and how high on the bulge beside one, a spot on the front of the boot sits. */
    const creaseAt = (x: number, y: number, z: number, foot: number) => {
      let valley = 0, crest = 0;
      const FLAT_TOP_Y = 2.6, s = x + Math.sign(x) * Math.max(0, FLAT_TOP_Y - y) * 0.8; // carry on down the side of the boot
      for (const c of bootCreases[foot]) {
        if (s < c.from || s > c.to) continue;
        const d = z - (c.z + c.slope * s - c.bow * s * s + 0.09 * Math.sin(s * 2.3 + c.phase) + 0.04 * Math.sin(s * 6.1 + c.phase * 3)), REACH = 6;
        if (Math.abs(d) > c.width * REACH) continue;
        const t = (s - c.from) / (c.to - c.from), taper = smooth(0, 0.3, t) * (1 - smooth(0.65, 1, t)), uneven = 0.7 + 0.3 * Math.sin(s * 3.1 + c.phase * 2), w = c.width * (0.6 + 0.6 * taper * uneven), depth = c.depth * taper * uneven;
        valley = Math.max(valley, depth * Math.exp(-((d / w) ** 2)));
        // The leather bulges more on the toe side than on the ankle side
        crest = Math.max(crest, depth * Math.exp(-(((d - w * 2.4) / (w * 1.7)) ** 2)), 0.5 * depth * Math.exp(-(((d + w * 2) / (w * 1.3)) ** 2)));
      }
      return { valley, crest };
    };
    /** Leather, worked out dot by dot from where each dot sits on the boot. z runs from heel to toe. Returns colour (0 to 255) and relief (0 to 1). */
    const leatherAt = (x: number, y: number, z: number, shaft: boolean, stage: number, foot: number, kind: LeatherShoeId) => {
      const mix = (a: number[], b: number[], t: number) => { t = clamp(t); return t ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] : a; };
      const grain = noise(x * 22, y * 22, z * 22), cloud = noise(x * 0.9 + 5, y * 0.9, z * 0.9) * 0.6 + noise(x * 2.6, y * 2.6 + 9, z * 2.6) * 0.4;
      let color = mix([92, 40, 22], [112, 52, 29], cloud), relief = 0.5 + (grain - 0.5) * 0.12;
      // Seams: toe cap, heel piece and lace panel
      const stitches = (d: number, pathAt: number) => { if (Math.abs(d) < 0.05) { color = mix(color, [25, 9, 5], 0.8); relief -= 0.3; } for (const row of [0.13, 0.25]) if (Math.abs(d - row) < 0.028 && (pathAt * 7) % 1 < 0.62) { color = [205, 168, 118]; relief += 0.12; } };
      const STRAP = [4.95, 5.95], onStrap = kind === 'loafer' && z > STRAP[0] && z < STRAP[1];
      if (kind === 'loafer') {
        // Penny loafer: a U-shaped raised seam round the top, and a strap across it with a slot
        const apron = Math.hypot(x / 1.45, Math.max(0, z - 5.7) / 1.65) - 1, SEAM_HALF = 0.06;
        if (!onStrap && z > 3.2 && Math.abs(apron) < SEAM_HALF * 2) { const ridge = Math.abs(apron) < SEAM_HALF, pucker = Math.sin((z + Math.abs(x)) * 24); color = mix(color, ridge ? [128, 66, 38] : [28, 10, 6], ridge ? 0.35 + 0.25 * pucker : 0.6); relief += ridge ? 0.22 + 0.1 * pucker : -0.25; }
        if (onStrap) relief += 0.2;
        const strapEdge = Math.min(Math.abs(z - STRAP[0]), Math.abs(z - STRAP[1]));
        if (strapEdge < 0.05) { color = mix(color, [20, 7, 4], 0.85); relief -= 0.35; }
        else if (onStrap && Math.abs(strapEdge - 0.13) < 0.022 && ((Math.abs(x) + y) * 7) % 1 < 0.62) color = mix(color, [168, 112, 74], 0.7);
        const slot = Math.abs(z - 5.45), slotHalf = 0.09 + 0.1 * (1 - smooth(0, 0.45, Math.abs(x)));
        if (Math.abs(x) < 0.62 && slot < slotHalf) return [19, 17, 18, 0.1];
        stitches(z + 0.6 - (2.9 - y) * 0.3, y);
      } else if (kind === 'chelsea') {
        // Stretchy ribbed panel up each side, wider towards the top and rounded off above the ankle. All of it is on the shaft, since the foot below bends separately.
        const PANEL_LOW = 4.25, across = Math.abs(z - 0.1), half = 0.5 + 0.13 * (y - 2.6), up = y - PANEL_LOW - half, edge = up > 0 ? across - half : Math.hypot(across, up) - half;
        if (shaft && Math.abs(x) > 0.9) { if (edge < 0) { const rib = Math.sin(z * 26); return [36 + rib * 9, 35 + rib * 9, 36 + rib * 9, 0.35 + rib * 0.2]; } stitches(edge, up > 0 ? y : Math.atan2(up, across) * half); }
      } else if (kind === 'snow') { if (!shaft) stitches(z + 0.4 - (4.7 - y) * 0.35, y); }
      else if (!shaft) { stitches(CAP_Z - z + 0.12 * x * x * 0.3, Math.abs(x) + y); stitches(z + 0.4 - (4.7 - y) * 0.35, y); if (z > 0) stitches(Math.abs(x) - 1.15 - (4.7 - y) * 0.12 + (z > 5 ? 9 : 0), z); }
      else stitches(Math.abs(x) - 1.05 + (z < 0 ? 9 : 0), y);
      if (!stage) return [...color, relief];
      const mottle = 0.5 * noise(x * 2.3 + 3, y * 2.3, z * 2.3) + 0.3 * noise(x * 6, y * 6 + 7, z * 6) + 0.2 * noise(x * 15, y * 15, z * 15 + 2);
      // Walking folds the leather just behind the toe cap and round the ankle
      let valley = 0, crest = 0, fine = 0;
      if (shaft) {
        const wave = y * 2.4 + 3.2 * noise(x * 0.7 + foot * 9, y * 0.9, z * 0.7) + 0.25 * z, fold = Math.abs(Math.sin(wave)), bent = (1 - smooth(6.2, 8, y)) * smooth(0.25, 0.7, noise(x * 0.9, y * 1.4 + foot * 5, z * 0.9));
        valley = Math.pow(1 - fold, 4) * bent; crest = smooth(0.5, 0.95, fold) * bent * 0.6;
      } else if (z > 2 && y > 1.2) {
        // Loafers fold just in front of the strap rather than behind a toe cap
        const zc = kind === 'loafer' ? z - 0.95 : z, bent = onStrap ? 0 : (1 - smooth(CAP_Z - 0.3, CAP_Z - 0.05, zc)) * smooth(1.2, 1.7, y), c = creaseAt(x, y, zc, foot);
        valley = c.valley * bent; crest = c.crest * bent;
        // Hairline crackle where the leather flexes most
        const flex = smooth(4.2, 5.2, z) * bent, crackle = Math.abs(noise(x * 2.2 + foot * 7, y * 2.2, z * 6.5) - 0.5);
        fine = (1 - smooth(0, 0.035, crackle)) * flex * smooth(0.4, 0.7, noise(x * 1.1, y + foot * 4, z * 1.1)) * 0.5;
      }
      color = mix(color, [142, 78, 41], 0.3 + 0.45 * mottle); // the reddish dye mellows to a warm honey brown
      color = mix(color, [172, 105, 60], crest * 0.5); color = mix(color, [30, 11, 6], valley * 0.95 + fine * 0.35); relief += crest * 0.25 - valley * 0.6 - fine * 0.15;
      const toe = shaft ? 0 : smooth(6.7, 8.2, z), heel = shaft ? 0 : 1 - smooth(-2.4, -0.9, z), base = shaft ? 0 : 1 - smooth(1.1, 1.9, y);
      color = mix(color, [52, 23, 13], base * 0.65); // dirt and polish settle above the sole
      color = mix(color, [176, 112, 66], (toe * (1 - base * 0.6) + heel * 0.6) * 0.5 * smooth(0.25, 0.7, mottle));
      if (stage > 1) {
        // Years of knocks: toe and heel rubbed pale, long thin scratches, and dark patches where oil soaked in
        const bare = (toe * 0.95 + heel * 0.7 + crest * 0.35) * smooth(0.3, 0.8, mottle), scratch = smooth(0.8, 0.9, noise(x * 1.2 + z * 0.8, y * 13 + z * 2, z * 0.9 - x)) * (0.35 + toe);
        color = mix(color, [92, 47, 25], 0.28); color = mix(color, [200, 146, 97], bare * 0.7); color = mix(color, [205, 156, 108], scratch * 0.6);
        color = mix(color, [48, 22, 13], smooth(0.55, 0.85, noise(x * 0.8 + 20, y * 0.8, z * 0.8)) * 0.4 * (1 - toe)); relief -= scratch * 0.25;
      }
      return [...color, clamp(relief)];
    };
    const leatherSheet = (h: number, at: (v: number) => (a: number) => number[], shaft: boolean, foot: number, kind: LeatherShoeId) => {
      const size = { w: 640, h, low: 0, high: 1 };
      // Every dot is worked out one by one, which is slow, so rows can be done a few at a time ahead of being needed.
      const stages = [0, 1, 2].map(stage => {
        let color: ImageData | null = null, bump: ImageData | null = null, j = 0;
        const rows = (until: number) => {
          color ??= new ImageData(size.w, h); bump ??= new ImageData(size.w, h);
          for (; j < h && performance.now() < until; j++) for (let i = 0, p = j * size.w * 4, row = at(1 - j / h); i < size.w; i++, p += 4) {
            const [x, y, z] = row((i / size.w) * TURN), [r, g, b, k] = leatherAt(x, y, z, shaft, stage, foot, kind);
            color.data[p] = r; color.data[p + 1] = g; color.data[p + 2] = b; bump.data[p] = bump.data[p + 1] = bump.data[p + 2] = k * 255; color.data[p + 3] = bump.data[p + 3] = 255;
          }
          return j === h;
        };
        return { rows, paint: (art: Art) => { rows(Infinity); art.c.putImageData(color!, 0, 0); art.k.putImageData(bump!, 0, 0); color = bump = null; j = 0; } };
      });
      const painted = paintedSheet(size, stages.map(q => q.paint), 0.1, 0.46, 0.34, false, REF.boot, true); painted.inParts((stage, until) => stages[stage]?.rows(until) ?? true); return painted;
    };
    const upperRing = (v: number): ShoeRing => { const y = lerp(UPPER_LOW, UPPER_HIGH, v); return [y, ...[1, 2, 3].map(k => along(UPPER_RINGS.map(r => [r[0], r[k]]), y)) as [number, number, number]]; };
    const shoePoint = ([y, cz, rx, rz]: ShoeRing, a: number) => { const sn = Math.sin(a), heel = 1 - 0.16 * smooth(0, 1, -sn); return { x: Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.8) * rx * heel, y, z: cz + sn * rz }; };
    const BOOTS: BootId[] = ['boot', 'chelsea', 'snow'];
    const perBoot = <T,>(make: (kind: BootId) => T) => Object.fromEntries(BOOTS.map(k => [k, make(k)])) as Record<BootId, T>;
    /** The loafer is the boot's upper cut away along a low, curved top edge, and sat closer to the ground. Finds the point a fraction v of the way up, at angle a. */
    const loaferPoint = (v: number, a: number) => {
      const front = Math.sin(a), edge = 2.45 + 1.1 * smooth(0.45, 0.92, front) + 0.6 * smooth(0.4, 1, -front), y = lerp(UPPER_LOW, edge, v), DROP = 0.33;
      const p = shoePoint(upperRing((y - UPPER_LOW) / (UPPER_HIGH - UPPER_LOW)), a); return { ...p, y: p.y - DROP * (1 - smooth(UPPER_LOW, 2.6, y)) };
    };
    const loaferLeather = [0, 1].map(foot => leatherSheet(256, v => a => { const p = loaferPoint(v, a); return [p.x, p.y, p.z]; }, false, foot, 'loafer'));
    const bootUppers = perBoot(kind => [0, 1].map(foot => leatherSheet(256, v => { const at = upperRing(v); return a => { const p = shoePoint(at, a); return [p.x, p.y, p.z]; }; }, false, foot, kind)));
    const upperLeather: Record<LeatherShoeId, typeof loaferLeather> = { ...bootUppers, loafer: loaferLeather };
    const SHAFT_LOW = 3.8, SHAFT_HIGH = 8.6;
    const shaftLeather = perBoot(kind => leatherSheet(128, v => { const y = lerp(SHAFT_LOW, SHAFT_HIGH, v), r = along(BOOT_SHAFT, y); return a => [Math.cos(a) * r, y, Math.sin(a) * r]; }, true, 0, kind));
    const shoeTube = (rings: ShoeRing[]) => tube(rings.length - 1, 56, (i, a) => { const p = shoePoint(rings[i], a); return { ...p, y: p.y - ANKLE_Y }; });
    const shafts = [0, 1].map(() => skin(new THREE.BufferGeometry(), shaftLeather.boot.mat));
    /** How high each boot reaches up the leg, in inches. */
    const SHAFT_TOP: Record<BootId, number> = { boot: 8.6, chelsea: 7.4, snow: 6.4 };
    // Lumpy fleece cuff on the snow boots
    const CUFF = [[5.35, 2], [5.4, 2.5], [5.65, 2.8], [6.05, 2.92], [6.5, 2.9], [6.85, 2.7], [6.95, 2.45], [6.8, 2.1]], fleece = mat('#efe6d6', 1);
    const cuffs = [0, 1].map(n => skin(tube(CUFF.length - 1, 90, (i, a) => { const [y, q] = CUFF[i], lump = i > 0 && i < CUFF.length - 1 ? 0.3 * (noise(Math.cos(a) * 8, y * 4, Math.sin(a) * 8 + n * 4) - 0.5) : 0, k = q + lump; return { x: HIP_X + Math.cos(a) * k, y: y + lump * 0.5, z: Math.sin(a) * k, w: [['shin' + n, 1]] }; }, n === 1), fleece));
    const canvasMat = mat('#d3122f', 0.85), rubber = mat('#fffaf2', 0.7), darkSole = mat('#2a211e', 0.88), welt = mat('#b98a56', 0.8), bootLace = mat('#c9a06a', 0.9), lace = mat('#fff8ec', 0.9);
    const buildShoe = (parts: [ShoeRing[], Mat][], laces: number[][], laceMat: Mat, eyelets = false) => {
      const g = new THREE.Group();
      for (const [rings, m] of parts) { const o = new THREE.Mesh(shoeTube(rings), m); o.castShadow = o.receiveShadow = true; g.add(o); }
      for (const [y, z] of laces) { const o = new THREE.Mesh(new THREE.CapsuleGeometry(eyelets ? 0.11 : 0.15, 1.7, 4, 8), laceMat); o.rotation.z = Math.PI / 2; o.position.set(0, y - ANKLE_Y, z); g.add(o);
        if (eyelets) for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 8, 14), brass); e.position.set(s * 1.0, y - ANKLE_Y, z + 0.02); e.rotation.x = -0.9; g.add(e); }
      }
      return g;
    };
    /** How much taller the lugs and heel block make him, in inches. The tread hangs this far below the usual floor line, and the whole figure moves up to match. */
    const BOOT_LIFT = 0.42;
    const treadMat = mat('#241d1b', 0.92);
    /** One block of tread, front or heel: a solid slab above, with separate rubber teeth cut into the lower edge. */
    const tread = (from: number, to: number, bars: number[]) => {
      const COLS = 336, TOOTH = 1.02, GROOVE = 0.34, NOTCH = 0.36, LUG_TOP = 0.5 - BOOT_LIFT, OUTLINE: ShoeRing = [0, 2.95, 2.36, 5.86];
      // Walk round the outline so the teeth come out evenly spaced
      const edge = Array.from({ length: COLS }, (_, j) => { const p = shoePoint(OUTLINE, (j / COLS) * TURN); return { x: p.x, z: clamp(p.z, from, to) }; });
      // Where the outline is cut straight across, the cut is only as wide as the sole is there
      const kept = edge.filter(p => p.z > from && p.z < to), cutWidth = (z: number) => Math.abs(kept.reduce((best, p) => Math.abs(p.z - z) < Math.abs(best.z - z) ? p : best).x);
      for (const p of edge) if (p.z === from || p.z === to) { const w = cutWidth(p.z); p.x = clamp(p.x, -w, w); }
      let walked = 0; const at = edge.map((p, j) => { const q = edge[(j + COLS - 1) % COLS]; return walked += j ? Math.hypot(p.x - q.x, p.z - q.z) : 0; });
      const teeth = Math.round(walked / TOOTH), midZ = (Math.min(...edge.map(p => p.z)) + Math.max(...edge.map(p => p.z))) / 2;
      const inset = (j: number, by: number) => { const p = edge[j], len = Math.hypot(p.x, p.z - midZ) + 1e-6, k = Math.max(0, 1 - by / len); return { x: p.x * k, z: midZ + (p.z - midZ) * k }; };
      // [height, how far in from the edge, whether the grooves cut it]
      const rings: [number, number, boolean][] = [[LUG_TOP + 0.04, 9, false], [LUG_TOP + 0.04, 0.72, false], [-BOOT_LIFT, 0.66, false], [-BOOT_LIFT, 0.05, true], [-BOOT_LIFT + 0.06, 0, true], [LUG_TOP - 0.02, 0, true], [LUG_TOP, 0, false], [0.2, 0.02, false]];
      const geo = (g: Geo) => { const flatSided = g.toNonIndexed(); flatSided.computeVertexNormals(); return flatSided; };
      const parts = [geo(tube(rings.length - 1, COLS, (i, a) => {
        const j = Math.round((a / TURN) * COLS) % COLS, [y, by, cut] = rings[i], groove = cut && ((at[j] / walked) * teeth) % 1 < GROOVE;
        return { ...inset(j, by + (groove ? NOTCH : 0)), y: y - ANKLE_Y };
      }))];
      for (const z of bars) { const bar = new THREE.BoxGeometry(2.3, 0.45, 0.55); bar.translate(0, -BOOT_LIFT + 0.245 - ANKLE_Y, z); parts.push(bar); }
      return parts;
    };
    const hasLugs = (id: ShoeId) => id === 'boot' || id === 'snow';
    const lugSole = () => [...tread(0.55, 9, [1.9, 3.2, 4.5, 5.8, 7]), ...tread(-9, -0.35, [-1.6])].map(g => { const o = new THREE.Mesh(g, treadMat); o.castShadow = o.receiveShadow = true; return o; });
    const SLAB: ShoeRing[] = [[0.1, 2.95, 0.01, 0.01], [0.1, 2.95, 2.36, 5.86], [0.16, 2.95, 2.42, 5.92], [0.68, 2.95, 2.42, 5.92], [0.74, 2.95, 2.3, 5.8]], BOOT_LACES = [[3.42, 4.85], [3.68, 4.25], [3.95, 3.6], [4.27, 3.05]];
    const SHELL_TOP = 2.4, SHELL_ROWS = 40, shellRubber = mat('#2f2825', 0.5), heelBlock = mat('#1b1615', 0.7), darkWelt = mat('#3a2a22', 0.8);
    const runnerMesh = mat('#e9e7e1', 0.95), runnerSuede = mat('#e9e7e1', 1), runnerLining = mat('#e9e7e1', 1), runnerPop = mat('#e2602a', 0.6);
    { const weave = new THREE.CanvasTexture(weaveTiles('waffle', '#808080')[1]); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(90, 16); runnerMesh.bumpMap = weave; runnerMesh.bumpScale = 0.06; }
    const makeShoe: Record<ShoeId, (foot: number) => InstanceType<typeof THREE.Group>> = {
      sneaker: () => buildShoe([
        [[[0, 2.9, 0.01, 0.01], [0, 2.9, 2.1, 5.55], [0.15, 2.9, 2.25, 5.75], [1.15, 2.9, 2.25, 5.75], [1.25, 2.9, 2, 5.4]], rubber],
        [[[1.1, 2.9, 2.08, 5.5], [1.8, 2.75, 2.12, 5.35], [2.4, 2.3, 2, 4.8], [2.9, 1.5, 1.85, 3.9], [3.5, 0.6, 1.75, 2.9], [4.2, 0, 1.75, 2.25], [4.8, -0.15, 1.8, 2.1]], canvasMat],
      ], [[3.05, 4.7], [3.4, 3.95], [3.85, 3.2]], lace),
      runner: () => {
        const g = new THREE.Group(), add = (geo: Geo, m: Mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); };
        // The sole is one wedge of foam: thick under the heel, thin under the ball of the foot, and curling up off the ground at the toe
        const lift = (z: number) => 0.62 * smooth(4.6, 9, z) ** 1.4 + 0.22 * smooth(-1.4, -3.1, z), foamTop = (z: number) => lerp(1.95, 1.42, smooth(-1.5, 3.8, z)) + 0.38 * smooth(5.6, 8.8, z);
        /** Part of the sole, through [how far up from the ground to the top of the foam, how far out, how far in towards the middle]. */
        const sole = (rings: number[][]) => tube(rings.length - 1, 96, (i, a) => {
          const [up, out, size = 1] = rings[i], waist = 0.16 * Math.exp(-(((Math.sin(a) + 0.1) / 0.28) ** 2)), p = shoePoint([0, 2.92, (2.3 + out - waist) * size, (5.72 + out) * size], a);
          return { x: p.x, y: lerp(lift(p.z), foamTop(p.z), up) - ANKLE_Y, z: p.z };
        });
        add(sole([[0, 0, 0.01], [0, -0.1], [0.05, 0.04], [0.16, 0.08], [0.17, 0]]), darkSole);
        add(sole([[0.15, 0], [0.17, 0.13], [0.3, 0.2], [0.48, 0.1], [0.62, 0.05], [0.8, 0.12], [0.94, 0.1], [1, 0], [1, -0.25]]), rubber);
        // A coloured wedge let into the side of the heel, tapering away towards the arch
        const WEDGE_END = 0.3, WEDGE_WIDE = 0.15;
        add(tube(6, 72, (i, a) => {
          const at = lerp(Math.PI - WEDGE_END, TURN + WEDGE_END, a / TURN), p = shoePoint([0, 2.92, 2.44, 5.84], at), full = WEDGE_WIDE * smooth(WEDGE_END, -0.9, Math.sin(at)), t = (i / 6) * 2 - 1;
          return { x: p.x, y: lerp(lift(p.z), foamTop(p.z), 0.55 + t * full) - ANKLE_Y, z: p.z - 0.03 * (1 - t * t) };
        }, false, false), runnerPop);

        // The upper: low under the ankle bones, higher at the heel and up the front
        const LOW = 1.3, edgeAt = (a: number) => { const front = Math.sin(a); return 3.75 + 0.75 * smooth(0.5, 0.97, front) + 0.95 * smooth(0.35, 1, -front); };
        const shell = (y: number, a: number, out = 0) => { const at = (k: number) => along(RUNNER_UPPER.map(q => [q[0], q[k]]), y), p = shoePoint([y, at(1), at(2) + out, at(3) + out], a); return { ...p, y: p.y + out * 0.6 * smooth(0.3, 1, Math.sin(a)) - ANKLE_Y }; };
        /** A panel sewn onto the upper, between two edges and two angles, with its rim turned down. */
        const panel = (from: number, to: number, low: (a: number) => number, high: (a: number) => number, thick: number, m: Mat, cols = 40) => add(tube(12, cols, (i, u) => {
          const a = lerp(from, to, u / TURN), t = i / 12, rim = Math.min(1, Math.min(t, 1 - t) * 8) * (to - from < TURN - 0.01 ? Math.min(1, Math.min(u / TURN, 1 - u / TURN) * 14) : 1); return shell(lerp(low(a), high(a), t), a, -0.04 + (thick + 0.04) * rim);
        }, false, false), m);
        add(tube(26, 96, (i, a) => shell(lerp(LOW, edgeAt(a), i / 26), a)), runnerMesh);
        const FRONT_AT = Math.PI / 2, LACED_FROM = 2.75;
        // Suede: round the toe, round the heel, a slanted saddle on each side, and the strips that hold the laces
        panel(FRONT_AT - 1.15, FRONT_AT + 1.15, () => LOW, a => 2.42 - 0.95 * smooth(0.45, 1.15, Math.abs(a - FRONT_AT)), 0.07, runnerSuede, 56);
        panel(Math.PI + 0.35, TURN - 0.35, () => LOW, a => lerp(2.2, 4.1, smooth(0.35, 0.95, -Math.sin(a))), 0.08, runnerSuede, 56);
        for (const s of [1, -1]) {
          const SADDLE = 10;
          add(tube(24, SADDLE, (i, u) => { const t = i / 24, w = s > 0 ? 1 - u / TURN : u / TURN, rim = Math.min(1, Math.min(w, 1 - w) * 6), y = lerp(LOW, 3.45, t), a = lerp(1.32, 0.62, w * 0.42 + (1 - t) * 0.58) - 0.16; return shell(y, s > 0 ? a : Math.PI - a, -0.03 + 0.09 * rim); }, false, false), runnerSuede);
          panel(FRONT_AT + (s > 0 ? 0.24 : -0.52), FRONT_AT + (s > 0 ? 0.52 : -0.24), () => LACED_FROM, a => edgeAt(a), 0.1, runnerSuede, 10);
        }
        // Tongue: a padded flap under the laces that stands up above them
        add(tube(20, 24, (i, u) => { const t = i / 20, w = (u / TURN) * 2 - 1, y = lerp(LACED_FROM, 5.25, t), pad = 0.12 * (1 - w ** 4) * smooth(0, 0.12, t) * (1 - smooth(0.92, 1, t)); return shell(Math.min(y, 5), FRONT_AT + w * lerp(0.26, 0.42, t), pad - 0.03 - 0.04 * smooth(0.6, 1, t)); }, false, false), runnerLining);
        // Padded edge of the opening
        const PAD = 0.17; add(tube(12, 72, (i, a) => { const round = (i / 12) * TURN, p = shell(edgeAt(a), a, -0.08 + Math.cos(round) * PAD); return { ...p, y: p.y + Math.sin(round) * PAD }; }), runnerLining);
        // Pull tab at the back
        add(new THREE.CapsuleGeometry(0.13, 0.75, 4, 10).translate(0, 4.15 - ANKLE_Y, shell(4.15, -FRONT_AT).z - 0.1), runnerPop);
        const cord = (points: Vec[], thick = 0.085) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, thick, 7), lace), on = (y: number, a: number, out: number) => { const p = shell(y, FRONT_AT + a, out); return V(p.x, p.y, p.z); };
        const HOLES = [2.95, 3.22, 3.5, 3.78, 4.08], REACH = 0.38;
        HOLES.forEach((y, i) => { cord([-1, -0.5, 0, 0.5, 1].map(k => on(y, k * REACH, 0.2))); const next = HOLES[i + 1]; if (next) for (const s of [1, -1]) cord([-1, 0, 1].map(k => on(lerp(y, next, (k + 1) / 2), s * k * REACH, 0.17))); });
        // Bow
        const knot = on(4.12, 0, 0.32); for (const s of [1, -1]) {
          const out = (x: number, y: number, z: number) => knot.clone().add(V(s * x, y, z)); cord([out(0, 0, 0), out(0.55, 0.22, 0.12), out(1.05, -0.02, 0.05), out(0.95, -0.3, 0.2), out(0.45, -0.12, 0.2), out(0, 0, 0)]); cord([out(0, 0, 0), out(0.3, -0.2, 0.35), out(0.5, -0.5, 0.65), out(0.6, -0.72, 0.8)]);
        }
        return g;
      },
      loafer: foot => {
        const g = buildShoe([
          [[[0, 3, 0.01, 0.01], [0, 3, 2, 5.3], [0.06, 2.98, 2.08, 5.45], [0.42, 2.95, 2.12, 5.55], [0.44, 2.95, 2, 5.4]], darkSole],
          [[[0.42, 2.92, 2, 5.4], [0.44, 2.92, 2.27, 5.68], [0.66, 2.92, 2.27, 5.68], [0.73, 2.92, 2.2, 5.6], [0.75, 2.92, 1.9, 5.3]], darkWelt],
          // The bare foot inside, which shows above the low top edge
          [Array.from({ length: 21 }, (_, i): ShoeRing => { const [y, cz, rx, rz] = upperRing(i / 20); return [y, cz, rx - 0.13, rz - 0.13]; }), instepMat],
        ], [], lace);
        const add = (geo: Geo, m: Mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); };
        const ROWS = 40, RIM = 0.1; // past the last row, the leather turns in over its edge
        add(tube(ROWS, 96, (i, a) => { const p = loaferPoint(Math.min(1, i / (ROWS - 1)), a), k = i === ROWS ? 1 - RIM : 1; return { x: p.x * k, y: p.y - ANKLE_Y - (i === ROWS ? 0.05 : 0), z: p.z * (i === ROWS ? 1 - RIM / 3 : 1) }; }), loaferLeather[foot].mat);
        // Heel block
        const HEEL_FRONT = -0.4, HEEL: [number, number][] = [[0, 0], [0, 1], [0.47, 1.02], [0.47, 0]];
        const cut = Math.abs(shoePoint([0, 2.95, 2.18, 5.62], Math.asin((HEEL_FRONT - 2.95) / 5.62)).x);
        add(tube(HEEL.length - 1, 64, (i, a) => { const [y, k] = HEEL[i], p = shoePoint([0, 2.95, 2.18, 5.62], a), over = p.z > HEEL_FRONT, x = over ? clamp(p.x, -cut, cut) : p.x, mid = -1.5; return { x: x * k, y: y - ANKLE_Y - 0.01, z: mid + ((over ? HEEL_FRONT : p.z) - mid) * k }; }), heelBlock);
        return g;
      },
      boot: foot => buildShoe([
        [SLAB, darkSole],
        [[[0.72, 2.9, 2.2, 5.7], [0.74, 2.9, 2.42, 5.92], [0.98, 2.9, 2.42, 5.92], [1.06, 2.9, 2.34, 5.84], [1.08, 2.9, 1.9, 5.3]], welt],
        [Array.from({ length: 41 }, (_, i) => upperRing(i / 40)), upperLeather.boot[foot].mat],
      ], BOOT_LACES, bootLace, true),
      chelsea: foot => buildShoe([
        [[[0, 3.05, 0.01, 0.01], [0, 3.05, 2, 5.3], [0.08, 3, 2.1, 5.45], [0.72, 2.95, 2.14, 5.55], [0.76, 2.95, 2.1, 5.5]], darkSole],
        [[[0.74, 2.9, 2.1, 5.5], [0.78, 2.9, 2.26, 5.7], [0.98, 2.9, 2.26, 5.7], [1.06, 2.9, 2.18, 5.62], [1.08, 2.9, 1.9, 5.3]], darkWelt],
        [Array.from({ length: 41 }, (_, i) => upperRing(i / 40)), upperLeather.chelsea[foot].mat],
      ], [], bootLace),
      snow: foot => buildShoe([
        [SLAB, darkSole],
        [Array.from({ length: SHELL_ROWS + 1 }, (_, i): ShoeRing => { const y = lerp(0.72, SHELL_TOP, i / SHELL_ROWS), [, cz, rx, rz] = upperRing((Math.max(y, UPPER_LOW) - UPPER_LOW) / (UPPER_HIGH - UPPER_LOW)), rib = y < 1.7 ? 0.05 * Math.sin((y - 0.72) * 19) : 0, out = i === SHELL_ROWS ? 0 : i >= SHELL_ROWS - 3 ? 0.21 : 0.14 + rib; return [y, cz, rx + out, rz + out]; }), shellRubber],
        [Array.from({ length: 41 }, (_, i) => upperRing(i / 40)), upperLeather.snow[foot].mat],
      ], BOOT_LACES, bootLace, true),
    };
    const shoes = (Object.keys(SHOES) as ShoeId[]).map(id => ({ id, pair: [0, 1].map(n => { const g = makeShoe[id](n); if (hasLugs(id)) g.add(...lugSole()); B['foot' + n].add(g); return g; }) }));

    // ---------- Dressing ----------
    const HIP_HAND_Y = 42.6;
    let handRestX = 9.3, hipHandX = 7.9;
    /** The opening of the pocket each hand would go into: where the wrist ends up, a point just outside it, which way the fingers point, and which way is out from his body. */
    let pocketAt: { wrist: Vec; mouth: Vec; into: Vec; out: Vec }[] = [];
    /** How far his chest and his back stick out in what he has on, and how thick his sleeves are, in inches. */
    let chestOut = 5, backOut = 5, sleeveThick = 2;
    /** Where each garment's pockets open: how far round from the middle of the front, in radians, the height, and how far the fingers turn in towards the middle. */
    const POCKETS: Record<string, [number, number, number]> = { hoodie: [0.52, 44, 0.9], blazer: [1, 40.4, 0], chore: [1, 40, 0], barn: [0.92, 45, 0.45], field: [1, 40.6, 0], rain: [1.05, 42, 0.2], bomber: [0.92, 43.4, 0.45], leather: [0.92, 45.4, 0], shell: [0.94, 43.4, 0.45], fleece: [0.94, 43.4, 0.45], puffer: [0.94, 43.4, 0.45], overcoat: [1.18, 38, 0], duster: [1.22, 40, 0] };
    const findPockets = (f: ReturnType<typeof fit>, outside: Size, hem: number) => {
      const top = [S.coat, S.outer, S.vest, S.mid].find(id => id !== 'none') ?? 'none', LOW_HEM = 35, HIP_POCKET = 1.12;
      // His own pants pockets, if the clothes above have none. The wrist goes in below the hem of a jacket or sweater that would be in the way
      const waist = f.waistY - 2.6, own: [number, number, number] = [HIP_POCKET, hem > LOW_HEM ? Math.min(waist, hem - 0.3) : waist, 0], [round, y, turnIn] = POCKETS[top] ?? own, leg = f.section(y);
      const { rx, rz } = y >= hem ? outside(y) : { rx: leg.cx + leg.rx, rz: leg.rz }, a = FRONT - round, pouch = top === 'hoodie', SUNK = pouch ? 1.1 : 0.62, WRIST_OUT = pouch ? 0.15 : 0.95 /* the pouch is loose and swallows the whole hand */, WRIST_UP = 1.3, CLEAR = 2.6;
      pocketAt = [1, -1].map(s => {
        const out = V((s * Math.cos(a)) / rx, 0, Math.sin(a) / rz).normalize(), on = V(s * Math.cos(a) * rx, y, Math.sin(a) * rz), at = (away: number, up: number) => on.clone().addScaledVector(out, away).add(V(0, up));
        return { wrist: at(WRIST_OUT, WRIST_UP), mouth: at(CLEAR, 2.4), into: out.clone().multiplyScalar(-SUNK).add(V(-s * turnIn, -1, 0)).normalize(), out };
      });
    };
    /** How stiff each shirt cloth is, and how much it creases. */
    const SHIRT_FEEL: Record<string, { stiff: number; crumple: number }> = { jersey: { stiff: 0.05, crumple: 1 }, oxford: { stiff: 0.1, crumple: 1 }, linen: { stiff: 0.14, crumple: 2.4 }, flannel: { stiff: 0.07, crumple: 0.5 }, chambray: { stiff: 0.12, crumple: 1.2 }, stripe: { stiff: 0.1, crumple: 1 }, wide: { stiff: 0.1, crumple: 1 }, paisley: { stiff: 0.08, crumple: 1 }, hawaiian: { stiff: 0.07, crumple: 0.8 } };
    let pantsShape = '';
    /** Garments still to build for the next outfit, and the ones already built. */
    let toBuild: { id: string; key: string; build: () => Piece[] }[] = []; const built = new Map<string, { key: string; pieces: Piece[] }>();
    const madeAhead = (id: string, key: string) => { const b = built.get(id); return b?.key === key ? b.pieces : null; };
    /** Lists what the next outfit needs built, leaving everything on screen exactly as it was. */
    const planOutfit = () => {
      const before: (() => void)[] = [];
      root.traverse(o => { if ((o as InstanceType<typeof THREE.Bone>).isBone) return; const m = o as AnyMesh, { visible, material } = m, at = o.position.clone(), turned = o.rotation.clone(); before.push(() => { o.visible = visible; if (material) m.material = material; o.position.copy(at); o.rotation.copy(turned); }); });
      toBuild = []; planning = true; try { dress(); } finally { planning = false; for (const undo of before) undo(); }
    };
    /** How creased the shirt was when he was last dressed. */
    let shownCreases = -1;
    const LEAN_BACK = 0.13; // how far his back tilts when he leans on the wall, in radians
    const dress = () => {
      if (!planning) shownCreases = creased();
      const fabric = pantsFabric(), f = fit(S.cut, S.shoe);
      if (!planning) { paintFades(S.fabric, f); showFades(); } legMats.forEach(m => { m.roughness = fabric.rough; });
      bandMat.roughness = fabric.rough;
      sockMat.color.set(colorOf('sock')); instepMat.color.copy(S.sockless ? skinMat.color : sockMat.color); // a loafer shows the top of the foot
      const shape = JSON.stringify([S.cut, S.fabric, fabric.stiff, fabric.drape, S.shoe]);
      if (shape !== pantsShape) {
        const build = () => [0, 1].map(n => pantsPiece(S.cut, fabric, S.shoe, n));
        if (planning) toBuild.push({ id: 'pants', key: shape, build }); else { pantsShape = shape; pants.load(madeAhead('pants', shape) ?? build()); }
      }
      if (!planning) pants.show(true);
      ghosts.forEach((m, n) => { m.visible = !!S.pinned; if (S.pinned) swap(m, pantsLeg(S.pinned, fabric, S.shoe, n, false)); });
      const TUCK = 1.2; // how far bare skin and boot shafts continue under the cloth
      const legTop = f.hemY + TUCK, boot = isBoot(S.shoe) ? S.shoe : null, shaftTop = Math.min(boot ? SHAFT_TOP[boot] : 0, legTop);
      const seen = shirtsSeen(), { turtle, oxford, open, undone } = seen, teeUnder = open || undone > 0, tank = seen.tee && S.tee === 'tank', base = tank ? 'tank' : 'tee';
      const longSleeves = (oxford && sleevesOf('oxford') === 'long') || (seen.tee && S.tee === 'tee' && sleevesOf('tee') === 'long') || S.mid !== 'none' || S.outer !== 'none' || S.coat !== 'none';
      const armTop = longSleeves ? 37.5 : oxford && sleevesOf('oxford') === 'cuffed' ? CUFFED_SLEEVE_Y + 3 : (seen.tee && !tank) || oxford ? 49.5 : 56.5;
      /** Inside a boot the leg and sock are drawn slimmer than they are, so they can't poke through the leather as the ankle bends. */
      const HIDDEN_LEG = 0.6, tucked = (h: number) => boot ? lerp(HIDDEN_LEG, 1, smooth(shaftTop - 2.2, shaftTop - 0.4, h)) : 1;
      for (const n of [0, 1]) {
        swap(bareArms[n], tube(80, PS2 ? 20 : 48 /* round enough to meet the hand without a line */, (i, a) => { const BALL = 8, round = (Math.min(i, BALL) / BALL) * (Math.PI / 2), y = i < BALL ? WRIST_Y - WRIST_BALL * Math.cos(round) : lerp(WRIST_Y, armTop, (i - BALL) / (80 - BALL)), r = i < BALL ? WRIST_BALL * Math.sin(round) : along(ARM_RADIUS, y); return { x: SHOULDER_X + Math.cos(a) * r, y, z: Math.sin(a) * r, w: armWeights(y, n) }; }, n === 1));
        swap(bareLegs[n], tube(56, 28, (i, a) => { const h = lerp(2.4, legTop, i / 56), r = tucked(h) * along(LEG_RADIUS, h); return { x: HIP_X + Math.cos(a) * r, y: h, z: Math.sin(a) * r, w: legWeights(h, n) }; }, n === 1));
        const SOCK_THICK = 0.13, SOCK_TOP = 9.5, sockTop = Math.min(boot ? shaftTop + 1.6 : SOCK_TOP, f.hemY + 0.6); socks[n].visible = !S.sockless && S.shoe !== 'snow' && sockTop > 3.4;
        // Under full-length pants the sock thins out as it goes up inside, so it can't push through the cloth
        if (socks[n].visible) swap(socks[n], tube(30, 28, (i, a) => { const h = lerp(2.6, sockTop, i / 30), r = (S.shoe === 'runner' ? lerp(0.72, 1, smooth(2.8, 4, h)) : tucked(h)) /* narrower down inside the shoe, so it can't poke out as the ankle bends */ * along(LEG_RADIUS, h) + 0.02 + SOCK_THICK * (i === 30 ? 0 : 1 - smooth(f.hemY - 0.5, f.hemY + 0.1, h)) + (h > sockTop - 1.6 && S.cut.short ? 0.03 * Math.cos(a * 26) : 0); return { x: HIP_X + Math.cos(a) * r, y: h, z: Math.sin(a) * r, w: legWeights(h, n) }; }, n === 1));
        cuffs[n].visible = boot === 'snow';
        if (boot) { solid.set(shafts[n], shaftLeather[boot].mat); if (!S.dark) shafts[n].material = shaftLeather[boot].mat; }
        shafts[n].visible = !!boot && shaftTop > BOOT_SHAFT[0][0] + 0.4;
        if (shafts[n].visible) swap(shafts[n], tube(12, 28, (i, a) => { const h = lerp(BOOT_SHAFT[0][0], shaftTop, i / 12), r = along(BOOT_SHAFT, h); return { x: HIP_X + Math.cos(a) * r * 0.93, y: h, z: Math.sin(a) * r, w: [['shin' + n, 1]], v: (h - SHAFT_LOW) / (SHAFT_HIGH - SHAFT_LOW) }; }, n === 1));
      }
      const OFF_LEG = 0.5; if (!planning) shortsRoom = S.cut.short ? Math.max(0, f.section(f.hemY).rz - along(LEG_RADIUS, f.hemY) - OFF_LEG) / (HIP_Y - f.hemY) : 0;
      const NECK_BASE_Y = 57.8; // above the shoulders, so no skin shows there when the cloth trails the body for a moment
      const tankSkin = tank && !inPullover(); // his shoulders and chest show round a tank top, unless a pullover hides them
      const torsoLow = tankSkin ? f.waistY - TUCK : (oxford && !open && topOf('oxford') === 'tucked') || (seen.tee && topOf(base) === 'tucked') || (turtle && topOf('turtleneck') === 'tucked') ? undone && !seen.tee ? undoneTo(undone, f.waistY) - 1 : NECK_BASE_Y : f.waistY - TUCK; // a tucked shirt hides everything below the neck
      // Where clothes cover it, his body is drawn a little slimmer, so his shoulders can't show through while the cloth catches up with him
      const UNDER_CLOTHES = 0.4, bare = !oxford && !seen.tee && !turtle && !inPullover(), openNeck = oxford && !seen.tee && teeUnder;
      const tuckedIn = (y: number, a: number) => bare ? 0 : tankSkin ? UNDER_CLOTHES * Math.max(smooth(0.3, 1, insideTank(a, y)), oxford ? smooth(0.7, 1, Math.abs(Math.atan2(Math.cos(a), Math.sin(a)))) * (1 - smooth(58, 59, y)) : 0) : UNDER_CLOTHES * (1 - smooth(58, 59, y)) * (openNeck ? smooth(0.5, 0.8, Math.abs(Math.atan2(Math.cos(a), Math.sin(a)))) : 1); // the skin seen in an open neck stays where it is
      swap(torso, tube(40, TUBE_COLS, (i, a) => { const y = lerp(torsoLow, 64, i / 40), slim = tuckedIn(y, a); return { x: Math.cos(a) * (along(BODY_HALF_WIDTH, y) - slim), y, z: Math.sin(a) * (along(BODY_HALF_DEPTH, y) - slim), w: torsoWeights(y) }; }));
      const BAND = 1.5; // waistband height
      swap(band, tube(4, TUBE_COLS, (i, a) => {
        const y = f.waistY - BAND + (BAND * i) / 4, s = f.section(y), grow = (i === 0 || i === 4 ? 0.06 : 0.2) + (fabric.gym ? 0.045 * Math.cos((a * TUBE_COLS) / 2) : 0); // elastic is ribbed
        return { x: Math.cos(a) * (s.cx + s.rx + grow), y, z: Math.sin(a) * (s.rz + grow), w: [['pelvis', 1]] };
      }));
      // The belt sits on the waistband. Past the buckle the strap end lies on top, so it is thicker there.
      const BELT_HEIGHT = 1.25, BELT_COLS = 120, STRAP_END = 0.5, worn = beltOn(), beltY = f.waistY - BAND / 2;
      /** A point on the waist at angle a, pushed out from the waistband by grow, with the turn that faces it outwards. */
      const waistAt = (a: number, grow: number) => {
        const s = f.section(beltY), rx = s.cx + s.rx + grow, rz = s.rz + grow;
        return { x: Math.cos(a) * rx, z: Math.sin(a) * rz, face: Math.atan2(Math.cos(a) / rx, Math.sin(a) / rz) };
      };
      const pinAt = (o: InstanceType<typeof THREE.Mesh>, a: number, grow: number, show: boolean) => { const w = waistAt(a, grow); o.position.set(w.x, beltY - J.pelvis.y, w.z); o.rotation.y = w.face; o.visible = show; };
      belt.visible = worn;
      if (worn) {
        const web = S.belt === 'web'; beltMat.color.set(colorOf(S.belt)); beltMat.roughness = web ? 0.95 : 0.48; beltMat.bumpMap = web ? webbing : null; beltMat.bumpScale = 0.08; beltMat.needsUpdate = true;
        const EDGE = [0.2, 0.34, 0.38, 0.38, 0.34, 0.2]; // rounded top and bottom edges
        swap(belt, tube(EDGE.length - 1, BELT_COLS, (i, a) => {
          const strap = a < FRONT && a > FRONT - STRAP_END ? 0.12 : 0, w = waistAt(a, EDGE[i] + (i > 0 && i < EDGE.length - 1 ? strap : 0));
          return { x: w.x, y: beltY + BELT_HEIGHT * [-0.5, -0.46, -0.3, 0.3, 0.46, 0.5][i], z: w.z, w: [['pelvis', 1]] };
        }));
      }
      pinAt(buckle, FRONT, 0.42, worn); pinAt(prong, FRONT, 0.56, worn); pinAt(keeper, FRONT - 0.3, 0.48, worn);
      pinAt(waistButton, FRONT, 0.26, !worn && !fabric.gym);
      loops.forEach((o, i) => pinAt(o, LOOP_ANGLES[i], worn ? 0.42 : 0.24, !fabric.gym));
      layDrawstring(f, !!fabric.gym);
      // Shirt
      const hemOf = (id: string) => ({ tucked: f.waistY - 1.2, cropped: CROP_HEM_Y, regular: REGULAR_HEM_Y, long: LONG_HEM_Y })[topOf(id)];
      /** The larger of two sizes, easing from one to the other so the cloth has no ledge where they cross. */
      const BLEND = 0.12, larger = (a: number, b: number) => (a + b + Math.sqrt((a - b) ** 2 + BLEND)) / 2;
      /** Room to clear the waistband and belt, closing back in to the body over the few inches above them. */
      const CLOSE_IN = 3, overPants = (y: number, clear: number) => { const q = f.section(Math.min(y, f.waistY)), out = clear - CLOSE_IN * smooth(f.waistY - 0.4, f.waistY + 7, y); return { rx: q.cx + q.rx + out, rz: q.rz + out }; };
      /** The layer against the body: a shirt or a turtleneck. Ease is its normal room at the waist, in inches. */
      const BOXY_SLACK = 1.5;
      const BOXY_DEPTH = 0.5; // a boxy top is wide but flat: it hangs from the chest and barely grows front to back
      const BOXY_END_Y = 53; // the extra width of a boxy fit stops here, just under the shoulder
      /** Sleeve room added by a boxy fit. */
      /** Room in a sleeve from its fit. Only the outermost sleeve gets to be boxy: the ones inside are pressed flat, or their room would add up layer by layer. */
      const outerSleeve = [S.coat, S.outer, S.mid, S.shirt, S.tee].find(id => id !== 'none'), armFit = (id: string) => { const { arm } = FITS[fitOf(id)]; return id === outerSleeve ? arm : Math.min(0, arm); };
      const roomyArm = (id: string) => Math.max(0, armFit(id));
      // His arms hang where they would in a regular fit, however roomy the clothes are.
      let placingArms = false; const fitHere = (id: string): FitId => placingArms && fitOf(id) === 'boxy' ? 'regular' : fitOf(id);
      /** Every layer measures the one beneath it, and so on down. Working each height out once, and reading between those, keeps deep outfits quick. */
      const settled = (size: Size): Size => {
        const STEP = 1 / 16, known = [new Map<number, { rx: number; rz: number }>(), new Map<number, { rx: number; rz: number }>()];
        return y => {
          const map = known[placingArms ? 1 : 0], n = Math.floor(y / STEP), t = y / STEP - n, at = (k: number) => { let b = map.get(k); if (!b) { b = size(k * STEP); map.set(k, b); } return b; };
          const a = at(n); if (!t) return { rx: a.rx, rz: a.rz }; const b = at(n + 1); return { rx: a.rx + (b.rx - a.rx) * t, rz: a.rz + (b.rz - a.rz) * t };
        };
      };
      const innerSize = (id: string, ease: number, tuck = topOf(id) === 'tucked'): Size => settled(y => {
        const cut = FITS[fitHere(id)], waistRoom = ease + cut.waist * (ease < 0.6 ? 0.6 : 1), chest = 1 - smooth(50, 55, y), roomEnd = cut.waist > 0 ? BOXY_END_Y : 57, straight = tuck ? smooth(f.waistY, f.waistY + 4, y) : 1;
        const loose = tuck ? 0.12 + waistRoom * smooth(f.waistY, f.waistY + 2.5, y) * (1 - smooth(48, Math.min(56, roomEnd), y)) : ease * (1 - smooth(48, 57, y)) + (waistRoom - ease) * (1 - smooth(48, roomEnd, y)) + 0.25;
        const p = tuck ? { rx: 0, rz: 0 } : overPants(y, worn ? 0.85 : 0.45);
        // Slim cuts follow the waist in; boxy ones drop straight from the chest.
        const boxy = fitHere(id) === 'boxy', half = (body: number[][]) => { const at = along(body, y), deep = body === BODY_HALF_DEPTH; return lerp(at, Math.max(at, along(body, 52)), cut.hang * chest * straight * (boxy ? (deep ? BOXY_DEPTH : 1) : 0.5)) + loose - (boxy && deep ? Math.min(loose, cut.waist * chest) : 0); };
        if (tuck && boxy) {
          // A roomy tucked shirt is fullest at the chest and underarm, drops nearly straight, and turns in only just above the belt.
          const CHEST_Y = 51, TURN_IN = 2.3, SNUG = 0.12, up = smooth(f.waistY + 2, CHEST_Y, y), share = Math.min(1, ease / 0.92) * smooth(f.waistY, f.waistY + TURN_IN, y) * (1 - smooth(CHEST_Y, 57.6, y));
          const blouse = (body: number[][], low: number, high: number) => { const at = along(body, y) + SNUG; return lerp(at, Math.max(at, lerp(low, high, up)), share); };
          return { rx: blouse(BODY_HALF_WIDTH, 7.35, 7.75), rz: blouse(BODY_HALF_DEPTH, 4.65, 5.4) };
        }
        return tuck ? { rx: half(BODY_HALF_WIDTH), rz: half(BODY_HALF_DEPTH) } : { rx: larger(half(BODY_HALF_WIDTH), p.rx), rz: larger(half(BODY_HALF_DEPTH), p.rz) };
      });
      const EASE = 0.92, OVER_TEE = 0.32;
      /** Keeps a tucked top just inside the waistband, `inside` inches in, easing back to its own size a little above it. */
      const behindBand = (size: Size, inside: number): Size => y => {
        const EASE_BACK = 2.6, own = size(y), q = f.section(Math.min(y, f.waistY)), held = 1 - smooth(f.waistY + 0.1, f.waistY + EASE_BACK, y);
        return { rx: lerp(own.rx, Math.min(own.rx, q.cx + q.rx - inside), held), rz: lerp(own.rz, Math.min(own.rz, q.rz - inside), held) };
      };
      const SHIRT_INSIDE = 0.05, TEE_INSIDE = 0.55; // a T-shirt under a shirt goes in deeper, so it stays underneath
      const TANK_EASE = 0.3, teeOwn = innerSize(base, tank ? TANK_EASE : teeUnder ? 0.5 : EASE), teeSize = topOf(base) === 'tucked' ? settled(behindBand(teeOwn, teeUnder ? TEE_INSIDE : SHIRT_INSIDE)) : teeOwn, closedSize = innerSize('oxford', EASE);
      const bareSize: Size = y => ({ rx: along(BODY_HALF_WIDTH, y) + 0.1, rz: along(BODY_HALF_DEPTH, y) + 0.1 });
      const oxfordOwn: Size = teeUnder && seen.tee ? y => { const o = closedSize(y), t = teeSize(y); return { rx: Math.max(o.rx, t.rx + OVER_TEE), rz: Math.max(o.rz, t.rz + OVER_TEE) }; } : closedSize;
      const oxfordSize: Size = topOf('oxford') === 'tucked' ? settled(behindBand(oxfordOwn, SHIRT_INSIDE)) : oxfordOwn;
      const camp = campCollar(), campCut: Tailoring = { ...CAMP, low: open ? CAMP.low : undoneTo(undone, f.waistY) }, campNeck = oxfordSize(NECK_JOIN_Y).rx;
      /** How far each side of the button-down's front is from the middle. Undefined when it is buttoned to the top. */
      const shirtFront = camp ? foldLine(campCut, oxfordSize, campNeck, open ? hung(oxfordSize, hemOf('oxford'), campCut.low, shirtGap) : () => 0) : open ? hung(oxfordSize, hemOf('oxford'), NECK_JOIN_Y, shirtGap) : undone ? hung(oxfordSize, undoneTo(undone, f.waistY), NECK_JOIN_Y, y => y < NECK_JOIN_Y ? 0 : undoneWide(undone)) : undefined;
      const knit = S.mid !== 'none', jacketOn = S.outer !== 'none', coatOn = S.coat !== 'none', vestOn = S.vest !== 'none', scarfOn = S.scarf === 'scarf', covered = knit || vestOn || jacketOn || coatOn;
      const sleevesCovered = knit || jacketOn || coatOn; // a vest covers the body but leaves the sleeves out
      const layersOn = [seen.tee ? base : 'none' as const, oxford ? 'oxford' as const : 'none' as const, ...(vestInside() ? [S.vest, S.mid] : [S.mid, S.vest]), S.outer, S.coat, scarfOn ? 'scarf' as const : 'none' as const];
      /** Rebuilds a top only when something that changes its shape has changed. */
      const SLOPE_FITTED = 0.4, SLOPE_BOXY = 0.74; shoulderSlope = (layersOn as string[]).some(id => id !== 'none' && !(id in STYLES.vest) && fitHere(id) === 'boxy') ? SLOPE_BOXY : SLOPE_FITTED;
      const wear = (id: Exclude<TopItem, 'none'>, build: () => Piece[]) => {
        const top = tops[id], key2 = JSON.stringify([layersOn.map(k => k !== 'none' && [fitOf(k), materialOf(k), topOf(k), isShut(k)]), S.cut.rise, S.cut.thigh, S.shoe, beltOn(), layersOn, open, undone, S.bag, S.scarf, id === 'oxford' && [creased(), campCollar()], sleevesOf(id)]);
        if (top.key === key2) return;
        const make = () => { slack = fitOf(id) === 'boxy' ? BOXY_SLACK : 1; return build(); };
        if (planning) toBuild.push({ id, key: key2, build: make }); else { top.key = key2; top.cloth.load(madeAhead(id, key2) ?? make()); }
      };
      // A layer with another over it stays close to its smooth shape, so its folds cannot poke through.
      const UNDER = 0.35, under: Room = { reach: 0.16, inward: 0.12, outward: 0.08 };
      if (oxford) wear('oxford', () => {
        const cut = FITS[fitOf('oxford')], feel = SHIRT_FEEL[materialOf('oxford')], hemY = hemOf('oxford'), tucked = topOf('oxford') === 'tucked', gap = shirtFront;
        // A long button-down has a curved hem, higher at the sides.
        const hem = (a: number) => hemY + (hemY === LONG_HEM_Y ? 2 : hemY === REGULAR_HEM_Y ? 1.4 : 0) * Math.cos(a) ** 2;
        const buttons: number[][] = []; for (let y = FIRST_BUTTON_Y; y > Math.max(hemY, tucked ? f.waistY : 0) + 0.8; y -= SHIRT_BUTTON_GAP) if (!camp || y < campCut.low) buttons.push([gap ? FRONT + gap(y) + (open || gap(y) ? 0.05 : 0.02) : FRONT, y]);
        if (undone === ALL_BUT_ONE) buttons.push([FRONT + 0.02, f.waistY + RALPH_BUTTON]);
        const creases = lerp(0.08, 1.15, creased()), hang = lerp(0.5, 1, creased()); // a pressed shirt keeps only the soft folds it hangs in
        const folds = bodyFolds({ fan: 0.2 * creases, drape: 0.12 * hang, crumple: 0.15 * feel.crumple * creases, gather: tucked ? 0.1 * hang : 0, gatherY: f.waistY + 0.9, billow: tucked && fitOf('oxford') === 'boxy' ? 0.22 : 0 });
        const sleeves = sleevesOf('oxford'), arm: ArmPlan = sleeves === 'short' ? { drop: roomyArm('oxford'), end: SHORT_SLEEVE_Y, extra: (sleevesCovered ? 0.2 : 0.6) + armFit('oxford'), cuff: 0.3, folds: { elbow: 0, stack: 0.06, roll: 0.05, hang: 0.14 }, room: sleevesCovered ? under : { reach: 0.4, inward: 0.25, outward: 0.5 }, stiff: feel.stiff, depth: sleevesCovered ? UNDER : undefined }
          // Turned up in two folds, so the roll stands off the rest of the sleeve. Under another sleeve it is pressed flat
          : sleeves === 'cuffed' ? { drop: roomyArm('oxford'), end: CUFFED_SLEEVE_Y, extra: (sleevesCovered ? 0.2 : 0.25) + armFit('oxford'), cuff: ROLL_HIGH, folds: { elbow: 0.2 * creases, stack: 0.24 * creases, roll: 0.07 * creases, hang: 0.12 * creases }, shape: y => sleevesCovered ? 0 : 0.2 * (1 - smooth(ROLL_HIGH - 0.15, ROLL_HIGH + 0.1, y - CUFFED_SLEEVE_Y)) + 0.07 * (1 - smooth(ROLL_HIGH / 2 - 0.1, ROLL_HIGH / 2 + 0.1, y - CUFFED_SLEEVE_Y)), room: sleevesCovered ? under : { reach: 0.5, inward: 0.2, outward: 0.5 }, stiff: feel.stiff, depth: sleevesCovered ? UNDER : undefined }
          : { drop: roomyArm('oxford'), end: 35.3, extra: 0.2 + armFit('oxford'), cuff: 1.9, folds: { elbow: 0.24 * creases, stack: 0.22 * creases, roll: 0.07 * creases, hang: 0.12 * creases }, shape: y => -Math.max(0, armFit('oxford')) * (1 - smooth(37, 40, y)) + (sleevesCovered ? -0.25 * (1 - smooth(40, 46, y)) : 0.28 * Math.exp(-(((y - 39) / 2) ** 2)) - 0.18 * (1 - smooth(37, 38, y))), room: sleevesCovered ? under : { reach: 0.6, inward: 0.22, outward: 0.6 }, stiff: feel.stiff, depth: sleevesCovered ? UNDER : undefined, buttons: sleevesCovered ? [] : [[BACK + 0.6, 36.3]] };
        return [bodyPiece({ size: oxfordSize, hem, folds, depth: covered ? UNDER : undefined, stiff: feel.stiff, gap, shut: undone > 0, wholeSheet: !!gap, room: covered ? under : { reach: scarfOn ? 0.4 : 0.65, inward: open ? 0.15 : 0.3, outward: scarfOn ? 0.2 : 0.7 }, still: tucked ? y => smooth(f.waistY - 0.2, f.waistY + 1.6, y) : undefined, buttons, buttonSize: 0.2, lift: 0.04 }), armPiece(arm, 0), armPiece(arm, 1)];
      });
      if (seen.tee) wear(base, () => {
        const { stiff } = SHIRT_FEEL.jersey, tucked = topOf(base) === 'tucked';
        // Under an open button-down the sleeves stay slim enough to disappear inside the shirt's.
        const long = sleevesOf('tee') === 'long', arm: ArmPlan = long ? { drop: teeUnder ? 0 : roomyArm('tee'), end: TEE_CUFF_Y, extra: teeUnder ? -0.25 : 0.15 + armFit('tee'), cuff: 1.2, folds: teeUnder ? { elbow: 0.08, stack: 0.08, roll: 0.03, hang: 0 } : { elbow: 0.2, stack: 0.18, roll: 0.06, hang: 0.1 }, shape: y => -Math.max(0, teeUnder ? 0 : armFit('tee')) * (1 - smooth(37, 40, y)), room: teeUnder || sleevesCovered ? under : { reach: 0.5, inward: 0.2, outward: 0.5 }, stiff, depth: teeUnder || sleevesCovered ? UNDER : undefined }
          : teeUnder ? { end: 48, extra: -0.35, cuff: 0.3, folds: { elbow: 0, stack: 0, roll: 0, hang: 0 }, room: under, stiff, depth: 0 }
          : { drop: roomyArm('tee'), end: fitOf('tee') === 'boxy' ? 46.2 : 47.5, extra: 0.4 + armFit('tee'), cuff: 0.3, folds: { elbow: 0, stack: 0.06, roll: 0.05, hang: 0.14 }, room: sleevesCovered ? under : { reach: 0.4, inward: 0.25, outward: 0.5 }, stiff, depth: sleevesCovered ? UNDER : undefined };
        const room: Room = teeUnder ? { reach: 0.3, inward: 0.15, outward: 0.15 } : covered ? under : { reach: 0.65, inward: 0.3, outward: 0.7 };
        const body = bodyPiece({ size: teeSize, hem: () => hemOf(base), folds: bodyFolds({ fan: 0.14, drape: 0.16, crumple: 0.07, gather: tucked ? 0.07 : 0, gatherY: f.waistY + 0.9, billow: tucked && fitOf(base) === 'boxy' ? 0.17 : 0 }), depth: teeUnder ? (undone ? 0.2 : 0.6) : covered ? UNDER : undefined, stiff, room, still: tucked ? y => smooth(f.waistY - 0.2, f.waistY + 1.6, y) : undefined });
        return tank ? [body] : [body, armPiece(arm, 0), armPiece(arm, 1)];
      });
      const tieOn = S.scarf === 'tie' && !seen.turtle; for (const m of tie) m.visible = tieOn; if (tieOn) layTie(oxford && !open ? oxfordSize : seen.tee ? teeSize : bareSize, f.waistY, oxford);
      shirtCollar.visible = oxford; collarButtons.forEach(b => { b.visible = oxford && !camp && !inPullover() && !scarfOn; }); for (const { mesh } of campLapels) mesh.visible = false;
      const overChain: Front[] = []; // the layers that go on after the chain
      const underCollar: NonNullable<CollarPlan['over']> = []; let shirtCollarPlan: CollarPlan | null = null;

      /** The next layer out: a set distance outside the one below, falling straight from the chest rather than following the waist in. */
      const overBoxy = (id: string) => (layersOn as string[]).slice(0, (layersOn as string[]).indexOf(id)).some(k => k !== 'none' && fitHere(k) === 'boxy');
      const FULLEST_Y = 51;
      // A layer with another over it is held nearly still, so it needs far less air beneath it, and its puffed waist is pressed flat.
      const CLOSE = 0.34, CLOSE_SLEEVE = 0.38, PRESSED = 0.35, coveredUp = (id: string) => { const all = layersOn as string[]; return all.slice(all.indexOf(id) + 1).some(k => k !== 'none' && k !== 'scarf'); };
      const puffOf = (id: string) => coveredUp(id) ? PRESSED : 1, sleeveAir = (air: number, hidden: boolean) => hidden ? Math.min(air, CLOSE_SLEEVE) : air;
      const layerOver = (under: Size, underHem: number, open: number, boxy: number, id: string): Size => {
        const near = coveredUp(id) ? Math.min(open, CLOSE) : open;
        const chest = under(52);
        const following: Size = y => {
          const shape = fitHere(id), space = near + (shape === 'boxy' ? 0.25 : shape === 'slim' ? -0.06 : 0) * (1 - smooth(shape === 'boxy' ? 47 : 50, shape === 'boxy' ? BOXY_END_Y : 57, y));
          const u = under(Math.max(y, underHem)), hang = (shape === 'slim' ? 0.1 : shape === 'boxy' ? 1 : boxy) * (1 - smooth(50, 55, y)), p = overPants(y, (worn ? 0.85 : 0.45) + space + open - near); // his hips keep their room
          return { rx: larger(lerp(u.rx, Math.max(u.rx, chest.rx), hang) + space, p.rx), rz: larger(lerp(u.rz, Math.max(u.rz, chest.rz), shape === 'boxy' ? hang * BOXY_DEPTH : hang) + Math.min(space, near), p.rz) };
        };
        // Over something boxy it is already full, so it hangs straight from its widest point and never comes back in.
        return settled(y => {
          let b = following(y); if (overBoxy(id)) for (let h = FULLEST_Y; h > y; h--) { const above = following(h); b = { rx: Math.max(b.rx, above.rx), rz: Math.max(b.rz, above.rz) }; }
          return b;
        });
      };
      // Cardigan, buttoned to a V neck
      const inner = oxford ? 'oxford' : seen.tee ? base : null;
      let drop = inner ? roomyArm(inner) : 0, outside = oxford ? oxfordSize : seen.tee ? teeSize : bareSize, outsideHem = inner ? hemOf(inner) : f.waistY - 1.2, sleeveRoom = inner ? 0.2 + Math.max(0, armFit(inner)) : 0, neckRoom = 1.15 + (teeUnder && seen.tee ? OVER_TEE : 0);
      const midHidden = vestOn || jacketOn || coatOn, midSleevesHidden = jacketOn || coatOn;
      knitNeck.visible = ((S.mid === 'fisherman' || S.mid === 'crewneck') && !(PS2 && scarfOn)) || turtle; // a scarf covers a roll neck, and coarse polygons would let scraps of it through
      /** Neckband: starts on the garment, then follows a profile of [distance from the neck's centre, height]. An oval one is `flatter` by that many inches front to back. */
      const neckBand = (id: 'crewneck' | 'fisherman' | 'turtleneck', size: Size, profile: number[][], flatter = 0) => {
        const START_Y = 57.7, start = size(START_Y);
        swap(knitNeck, tube(profile.length, 60, (i, a) => {
          const [q, y] = i ? profile[i - 1] : [0, START_Y], rx = i ? q : start.rx + 0.06, rz = i ? q - flatter : start.rz + 0.06;
          return { x: Math.cos(a) * rx, y: y - 0.3 * Math.max(0, Math.sin(a)) * (1 - smooth(59.5, 61, y)), z: Math.sin(a) * rz, w: torsoWeights(y) };
        }));
        knitNeck.material = collarSheets[id].mat; solid.set(knitNeck, knitNeck.material);
      };
      if (turtle) {
        drop = roomyArm('turtleneck'); const dropNow = drop;
        // Thin turtleneck, worn on its own in place of the shirt
        const size = innerSize('turtleneck', 0.5), tucked = topOf('turtleneck') === 'tucked', end = turtleneckEnd(hemOf('turtleneck')), extra = 0.1 + armFit('turtleneck'), stiff = 0.04;
        const arm: ArmPlan = { drop: dropNow, end: 35.4, extra, cuff: 1.8, folds: { elbow: 0.2, stack: 0.16, roll: 0.05, hang: 0.1 }, shape: y => -Math.max(0, extra) * (1 - smooth(37, 39.5, y)), room: midSleevesHidden ? under : { reach: 0.4, inward: 0.16, outward: 0.45 }, stiff, depth: midSleevesHidden ? UNDER : undefined };
        wear('turtleneck', () => [bodyPiece({ size, hem: () => end, folds: bodyFolds({ fan: 0.13, drape: 0.12, crumple: 0.06, gather: tucked ? 0.06 : 0, gatherY: f.waistY + 0.9 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : { reach: 0.45, inward: 0.2, outward: 0.5 }, still: y => tucked ? smooth(f.waistY - 0.2, f.waistY + 1.6, y) : lerp(0.3, 1, smooth(end, end + 2.5, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
        neckBand('turtleneck', size, [[3.3, 58.9], [3.22, 59.2], [3.16, 59.9], [3.08, 60.6], [2.9, 61.1], [2.65, 61.25], [2.42, 61], [2.35, 60]]);
        outside = size; outsideHem = end; sleeveRoom = 0.2 + Math.max(0, extra); neckRoom = 1.2;
      }
      squared = null;
      const chainOver = oxford && !teeUnder && !inPullover() && !tieOn && !shirtFront; // over a buttoned shirt, coming out from under its collar. Under one that is open at the neck, it lies on whatever he has on beneath
      if (shirtFront && !inPullover()) overChain.push({ size: oxfordSize, gap: shirtFront });
      const chainOn = chainOver ? oxfordSize : oxford ? (seen.tee ? teeSize : bareSize) : outside; // a chain lies straight on the T-shirt, and everything else goes over it
      const hoodRoom = neckRoom, collarsOn: CollarPlan[] = [], noted = (plan: CollarPlan) => { collarsOn.push(plan); return plan; };
      if (S.mid === 'hoodie') {
        drop += roomyArm('hoodie'); const dropNow = drop;
        // Fleece pullover: soft and heavy, gathered above ribbed cuffs and hem
        const base = layerOver(outside, outsideHem, 0.55, 0.7, 'hoodie'), extra = sleeveRoom + sleeveAir(0.55, jacketOn || coatOn) + armFit('hoodie'), stiff = 0.12;
        const size: Size = y => { const b = base(y), d = overBoxy('hoodie') ? 0 : 0.45 * puffOf('hoodie') * Math.exp(-(((y - FISHERMAN_HEM_Y - 3.8) / 1.8) ** 2)) - 0.15 * (1 - smooth(FISHERMAN_HEM_Y + 1, FISHERMAN_HEM_Y + 2.6, y)); return { rx: b.rx + d, rz: b.rz + d }; };
        const arm: ArmPlan = { drop: dropNow, end: 35.7, extra, cuff: 2.4, folds: { elbow: 0.3, stack: 0.34, roll: 0.14, hang: 0.16 }, shape: y => -(0.35 + Math.max(0, extra - 0.75)) * (1 - smooth(38, 39.4, y)) + 0.3 * Math.exp(-(((y - 40.2) / 1.6) ** 2)), room: midSleevesHidden ? under : { reach: 0.6, inward: 0.22, outward: 0.7 }, stiff, depth: midSleevesHidden ? UNDER : undefined };
        wear('hoodie', () => [bodyPiece({ size, hem: () => FISHERMAN_HEM_Y, folds: bodyFolds({ fan: 0.2, drape: 0.16, crumple: 0.1, gather: 0.07, gatherY: FISHERMAN_HEM_Y + 3 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : { reach: 0.6, inward: 0.22, outward: 0.7 }, still: y => lerp(0.2, 1, smooth(FISHERMAN_HEM_Y, FISHERMAN_HEM_Y + 3, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
        outside = size; outsideHem = FISHERMAN_HEM_Y; sleeveRoom = extra + 0.05; neckRoom = 1.7;
      }
      if (S.mid === 'crewneck') {
        drop += roomyArm('crewneck'); const dropNow = drop;
        // Plain, thinner pullover with a slim ribbed neckband
        const base = layerOver(outside, outsideHem, 0.42, 0.45, 'crewneck'), extra = sleeveRoom + sleeveAir(0.4, jacketOn || coatOn) + armFit('crewneck'), stiff = materialOf('crewneck') === 'merino' ? 0.05 : 0.12, loose = { reach: 0.5, inward: 0.2, outward: 0.55 };
        const wide: Size = y => { const b = base(y), d = overBoxy('crewneck') ? 0 : 0.25 * puffOf('crewneck') * Math.exp(-(((y - FISHERMAN_HEM_Y - 3.6) / 1.7) ** 2)); return { rx: b.rx + d, rz: b.rz + d }; }, size = settled(necked(wide, NECK_HALF, NECK_HALF, outside));
        const arm: ArmPlan = { drop: dropNow, end: 35.8, extra, cuff: 2.3, folds: { elbow: 0.26, stack: 0.28, roll: 0.08, hang: 0.12 }, shape: y => -(0.25 + Math.max(0, extra - 0.6)) * (1 - smooth(38, 39.4, y)) + 0.2 * Math.exp(-(((y - 40.2) / 1.5) ** 2)), room: midSleevesHidden ? under : loose, stiff, depth: midSleevesHidden ? UNDER : undefined };
        const BAND_FOOT_Y = 58.4, foot = size(BAND_FOOT_Y); // where the knit ends and the neckband is sewn on
        wear('crewneck', () => [bodyPiece({ size, top: BAND_FOOT_Y, hem: () => FISHERMAN_HEM_Y, folds: bodyFolds({ fan: 0.17, drape: 0.15, crumple: 0.07, gather: 0, gatherY: 0 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : loose, still: y => lerp(0.25, 1, smooth(FISHERMAN_HEM_Y, FISHERMAN_HEM_Y + 3, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
        const band = foot.rx - (jacketOn || coatOn ? 0.16 : 0); neckBand('crewneck', size, [[band + 0.1, 58.3], [band + 0.06, 58.6], [band - 0.12, 59], [band - 0.28, 59.15], [band - 0.42, 59.05], [band - 0.45, 58.5]], foot.rx - foot.rz);
        outside = size; outsideHem = FISHERMAN_HEM_Y; sleeveRoom = extra + 0.05; neckRoom = 1.7;
      }
      if (S.mid === 'fisherman') {
        drop += roomyArm('fisherman'); const dropNow = drop;
        // Thick cabled pullover over the shirt, with deep ribs at the hem and cuffs
        const base = layerOver(outside, outsideHem, 0.62, 0.5, 'fisherman'), extra = sleeveRoom + sleeveAir(0.55, jacketOn || coatOn) + armFit('fisherman'), stiff = 0.2;
        const size: Size = y => { const b = base(y), d = overBoxy('fisherman') ? 0 : 0.4 * puffOf('fisherman') * Math.exp(-(((y - FISHERMAN_HEM_Y - 4) / 1.9) ** 2)); return { rx: b.rx + d, rz: b.rz + d }; };
        const arm: ArmPlan = { drop: dropNow, end: 35.9, extra, cuff: 2.7, folds: { elbow: 0.24, stack: 0.26, roll: 0.1, hang: 0.1 }, shape: y => -(0.3 + Math.max(0, extra - 0.75)) * (1 - smooth(38.4, 40, y)) + 0.25 * Math.exp(-(((y - 40.6) / 1.6) ** 2)), room: midSleevesHidden ? under : { reach: 0.5, inward: 0.2, outward: 0.6 }, stiff, depth: midSleevesHidden ? UNDER : undefined };
        wear('fisherman', () => [bodyPiece({ size, hem: () => FISHERMAN_HEM_Y, folds: bodyFolds({ fan: 0.14, drape: 0.16, crumple: 0.04, gather: 0, gatherY: 0 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : { reach: 0.5, inward: 0.2, outward: 0.6 }, still: y => lerp(0.25, 1, smooth(FISHERMAN_HEM_Y, FISHERMAN_HEM_Y + 3, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
        const NECK_UNDER = 3.55, neck = jacketOn || coatOn || scarfOn ? Math.min(NECK_UNDER, size(58.7).rx) : size(58.7).rx; neckBand('fisherman', size, [[neck + 0.12, 58.5], [neck + 0.02, 58.95], [neck - 0.2, 59.2], [neck - 0.45, 59.1], [neck - 0.6, 58.6]]);
        outside = size; outsideHem = FISHERMAN_HEM_Y; sleeveRoom = extra + 0.05; neckRoom = 1.75;
      }
      const COLLAR_FOOT_Y = 58.6, NECK = NECK_HALF; // cardigans and vests end at the base of the shirt's collar, close to the neck
      const putOnCardigan = () => {
        if (S.mid !== 'cardigan') return;
        drop += roomyArm('cardigan'); const dropNow = drop;
        const base = layerOver(outside, outsideHem, 0.42, 0.45, 'cardigan'), knitArm = sleeveRoom + 0.35 + armFit('cardigan'), knitFeel = materialOf('cardigan');
        // The ribbed hem pulls in, and the knit above it rolls over slightly.
        const wide: Size = y => { const b = base(y), d = overBoxy('cardigan') ? 0 : 0.22 * puffOf('cardigan') * Math.exp(-(((y - CARDIGAN_HEM_Y - 3.4) / 1.6) ** 2)); return { rx: b.rx + d, rz: b.rz + d }; };
        const size = settled(necked(wide, NECK, NECK, outside));
        const shut = isShut('cardigan'), gap = foldLine({ ...TAILORED.blazer, low: V_BOTTOM }, size, size(NECK_JOIN_Y).rx, shut ? knitFront(shut) : hung(size, CARDIGAN_HEM_Y, V_BOTTOM, knitFront(shut)));
        const hidden = (vestOn && !vestInside()) || jacketOn || coatOn, sleevesHidden = jacketOn || coatOn, loose = { reach: 0.5, inward: 0.2, outward: 0.55 };
        wear('cardigan', () => {
          const buttons: number[][] = []; for (let y = CARDIGAN_HEM_Y + 1.1; y < V_BOTTOM; y += 2.75) buttons.push([FRONT + (shut ? 0.05 : gap(y) + BUTTON_ANGLE), y]);
          const depth = hidden ? UNDER : undefined, room = hidden ? under : loose, stiff = knitFeel === 'merino' ? 0.05 : 0.13;
          const arm: ArmPlan = { drop: dropNow, end: 36, extra: knitArm, cuff: 2.6, folds: { elbow: 0.26, stack: 0.3, roll: 0.08, hang: 0.1 }, shape: y => -(0.25 + Math.max(0, knitArm - 0.55)) * (1 - smooth(38.6, 40, y)) + 0.22 * Math.exp(-(((y - 40.6) / 1.5) ** 2)), room: sleevesHidden ? under : loose, stiff, depth: sleevesHidden ? UNDER : undefined };
          return [bodyPiece({ size, hem: () => CARDIGAN_HEM_Y, folds: bodyFolds({ fan: 0.16, drape: 0.14, crumple: 0.06, gather: 0, gatherY: 0 }), gap, drawnGap: knitGap(shut), swing: shut ? 0 : 0.25, top: COLLAR_FOOT_Y, depth, stiff, room, still: y => lerp(0.25, 1, smooth(CARDIGAN_HEM_Y, CARDIGAN_HEM_Y + 3, y)), buttons, buttonSize: 0.33, lift: 0.05 }), armPiece(arm, 0), armPiece(arm, 1)];
        });
        underCollar.push({ size, gap }); overChain.push({ size, gap });
        outside = size; outsideHem = CARDIGAN_HEM_Y; sleeveRoom = knitArm + 0.05; neckRoom = Math.max(neckRoom, 1.55);
      };
      // Over a sweater, a chain lies on the knit, just outside the raised neckband
      const BAND_RAISED = 0.3, KNIT_FOLDS = 0.08, sweater = outside, chainOnKnit = S.mid === 'crewneck' || S.mid === 'fisherman', chainOnTop: Size = chainOnKnit ? y => { const { rx, rz } = sweater(y), off = KNIT_FOLDS + BAND_RAISED * smooth(57, 58.3, y); return { rx: rx + off, rz: rz + off }; } : chainOn;
      const cordsOn = outside; // a hoodie's cords lie on the hoodie, under any vest or jacket
      // Vests go over the shirt and knit and under any jacket. Only a suit vest goes under a cardigan.
      const putOnVest = () => {
        if (S.vest === 'none') return;
        const id = S.vest, tailored = id === 'suit', fishing = id === 'fishing', inside = vestInside(), end = inside ? CARDIGAN_HEM_Y + 0.6 : tailored ? SUIT_VEST_HEM_Y : fishing ? FISHING_HEM_Y : VEST_HEM_Y;
        const base = layerOver(outside, outsideHem, tailored ? (turtle ? 0.24 : 0.38) : 0.5, tailored ? (turtle ? 0.1 : 0.35) : 0.7, id), hidden = jacketOn || coatOn || inside, room = hidden ? under : tailored ? { reach: 0.22, inward: 0.12, outward: 0.2 } : { reach: 0.35, inward: 0.2, outward: 0.45 }, stiff = 0.22, depth = hidden ? UNDER : 1;
        // The shoulders run out over the top of the sleeve and stop at the armhole. Under a jacket the plain shape is enough.
        const SHOULDER_LINE = [[52, 6.6], [53.4, tailored ? 6.75 : 7], [55.6, tailored ? 6.7 : 7.15], [56.4, tailored ? 6.4 : 6.8], [57.3, 5.75], [58.05, 4.5], [59.1, 3.6]], SQUARENESS = 0.6;
        const wide: Size = hidden ? base : y => { const b = base(y); return y < 52 ? b : { rx: Math.max(b.rx, along(SHOULDER_LINE, y - 0.3 * sleeveRoom) + 0.4 * sleeveRoom), rz: b.rz }; };
        const size = settled(necked(wide, NECK, NECK, outside));
        const square = (y: number) => lerp(1, SQUARENESS, smooth(44, 49, y) * (1 - smooth(57, 58.6, y)));
        if (!hidden) squared = square;
        const HOLE_TOP = 56.75 + 0.35 * sleeveRoom, HOLE_BOTTOM = 48.6 - 0.3 * sleeveRoom, HALF_DEPTH = 2.5 + sleeveRoom;
        /** 0 on the edge of an armhole and 1 away from it, so padding thins out under the binding. */
        const offArmhole = (a: number, y: number) => smooth(0.08, 0.4, Math.abs(Math.hypot((2 * y - HOLE_TOP - HOLE_BOTTOM) / (HOLE_TOP - HOLE_BOTTOM), (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** square(y) * size(y).rz) / HALF_DEPTH) - 1));
        /** Padded binding round an armhole, lying on the side of the vest. */
        const armhole = (n: number) => {
          const ROWS = 56, COLS = 10, pad = hidden ? 0.01 : tailored ? 0.07 : fishing ? 0.13 : 0.2;
          const g = () => tube(ROWS, COLS, (i, t) => {
            const phi = (i / ROWS) * TURN - Math.PI / 2, y = lerp(HOLE_BOTTOM, HOLE_TOP, (Math.sin(phi) + 1) / 2), z = HALF_DEPTH * Math.cos(phi), b = size(y);
            const x = b.rx * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(z) / b.rz) ** (2 / square(y)))), out = Math.cos(t) * pad;
            return { x: x + Math.sin(t) * pad, y: y + Math.sin(phi) * out, z: z + Math.cos(phi) * out, w: torsoWeights(y) };
          }, n === 1);
          return makePiece(g(), g(), ROWS, COLS, true, { stiff, limit: () => ({ reach: 0.02, inward: 0.02, outward: 0.02 }) });
        };
        const shut = isShut(id), own = (fishing ? fishingGap : id === 'quilted' ? quiltedGap : vestGap)(shut), topButton = inside ? INNER_V_BOTTOM : id === 'quilted' ? QUILTED_TOP : VEST_V_BOTTOM, INNER_NECK = 0.8 /* under a cardigan it sits closer in, so a strip of it shows */, gap = foldLine({ ...TAILORED.blazer, low: topButton }, size, size(NECK_JOIN_Y).rx * (inside ? INNER_NECK : 1), shut ? () => -0.03 : hung(size, end, topButton, inside ? () => INNER_OPEN : own)), buttons: number[][] = [], SNAP_GAP = 2.8, SUIT_GAP = 2.35;
        if (!fishing) for (let y = end + (tailored ? 0.9 : 1.2); y < topButton; y += tailored ? SUIT_GAP : SNAP_GAP) buttons.push([FRONT + (shut ? 0.05 : gap(y) + BUTTON_ANGLE), y]);
        // A suit vest ends in two points either side of the front. A fishing vest's pockets stand out from it.
        const POINTS = inside ? 0 : 1.9, POINT_AT = 0.2, off = (a: number) => Math.abs(Math.atan2(Math.cos(a), Math.sin(a))), hem = (a: number) => tailored ? end - POINTS * Math.max(0, 1 - Math.abs(off(a) - POINT_AT - Math.max(0, gap(end))) / (off(a) < POINT_AT + Math.max(0, gap(end)) ? 0.22 : 0.75)) : end;
        const BULGE = 0.55, SOFT = 0.07, cloth = bodyFolds(tailored ? { fan: 0.06, drape: 0.04, crumple: 0.03, gather: 0, gatherY: 0 } : { fan: 0.1, drape: 0.1, crumple: 0.08, gather: 0, gatherY: 0 });
        const bulge = (a: number, y: number) => { let most = 0; if (Math.sin(a) > 0) for (const [a0, a1, low, top] of FISHING_POCKETS) most = Math.max(most, smooth(a0 - SOFT, a0 + SOFT, off(a)) * (1 - smooth(a1 - SOFT, a1 + SOFT, off(a))) * smooth(low - 0.4, low + 0.6, y) * (1 - smooth(top - 0.3, top + 0.7, y))); return most * BULGE; };
        // Ten points across each diamond. The padding thins out at the bound edges.
        const QUILT_GRID: [number, number] = [96, QUILT.count * 10], flatEdge = (a: number, y: number) => smooth(0.02, 0.16, off(a) - Math.max(0, gap(y))) * smooth(end, end + 0.9, y) * (1 - smooth(55, 58, y)) * offArmhole(a, y);
        wear(id, () => [bodyPiece({ size, hem, folds: fishing ? (a, y) => cloth(a, y) + bulge(a, y) : id === 'quilted' ? (a, y) => cloth(a, y) + padding(a, y) * flatEdge(a, y) : cloth, grid: id === 'quilted' ? QUILT_GRID : undefined, gap, drawnGap: own, top: COLLAR_FOOT_Y, stiff, faced: tailored, depth, room: !tailored && !hidden ? { ...room, outward: 0.7 } : room, buttons, buttonSize: tailored ? 0.26 : 0.3, lift: 0.06, square: hidden ? undefined : square }), armhole(0), armhole(1)]);
        underCollar.push({ size, square: hidden ? undefined : square, padded: id === 'quilted' && !hidden ? 0.24 : 0, gap }); overChain.push({ size, gap });
        outside = size; outsideHem = tailored ? end - 0.8 : end; sleeveRoom += 0.12; neckRoom += 0.15;
      };
      for (const putOn of vestInside() ? [putOnVest, putOnCardigan] : [putOnCardigan, putOnVest]) putOn();
      // The shirt's collar comes last, because it folds down over a vest
      const RIDES_UP = 0.12; collarUnderStrap = camp && !jacketOn && !coatOn && !scarfOn && underCollar.length ? RIDES_UP + Math.max(...underCollar.map(l => l.padded ?? 0)) : 0;
      if (camp) tailor(campCut, oxfordSize, shirtFront!, campNeck, jacketOn || coatOn || scarfOn, campLapels, shirtCollar, collarSheets.oxford, [1 / SHIRT_COLLAR_INCHES[0], 1 / SHIRT_COLLAR_INCHES[1]], scarfOn ? [] : underCollar);
      else if (oxford) {
        const underRib = S.outer === 'bomber' || S.outer === 'shell' || S.outer === 'fleece' || S.outer === 'puffer' || (S.outer === 'rain' && isShut('rain')); // a collar that stands up goes round the outside of the shirt's
        const crew = inPullover() || scarfOn; // a crew neck or a scarf holds the collar points inside
        const plan: CollarPlan = { extra: crew ? 0 : 0.1, gap: open ? SHIRT_COLLAR_GAP : tieOn ? 0.24 : undone ? 0.13 + 0.12 * Math.min(undone, 3) : 0.13, stand: 1.25, fall: crew ? 0.95 : 1.75, point: crew ? 0.2 : 1.35, spread: crew ? 0.3 : underRib ? 0.12 : covered ? 0.55 : 1, on: crew ? undefined : oxfordSize, flat: jacketOn || coatOn, close: jacketOn || coatOn, over: crew ? undefined : underCollar }; if (shirtFront && !tieOn && !crew) Object.assign(plan, sewnOn(oxfordSize, shirtFront, plan.extra)); shirtCollarPlan = plan; swap(shirtCollar, collar(plan));
        collarButtons.forEach((b, n) => { const q = collarPoint(plan, 6.6, n ? 0.985 : 0.015); b.position.set(q.x * 1.02, q.y - SPINE_Y, q.z + 0.06); });
      }
      // Scarf: a loop round the neck and two ends. It goes inside tailoring, tall padded necks and hoods, and wraps over the collar of any other jacket.
      const scarfOver = scarfOn && S.outer in WRAPPED_OVER && !coatOn && S.mid !== 'hoodie';
      const scarfTucked = isShut(S.outer) && !scarfOver; // under a closed jacket only the loop shows
      fringe.visible = scarfOn && !scarfTucked;
      const layScarf = () => {
        const hoodOn = S.mid === 'hoodie', outside0 = outside; // the ends hang straight down from the fullest part of the chest
        const CHEST_TOP = 51, chest: Size = y => { const at = { ...outside0(y) }; for (let h = CHEST_TOP; h > y; h -= 1) at.rz = Math.max(at.rz, outside0(h).rz); return at; }, LOOP_ROWS = 96, END_ROWS = 72, LOOP_COLS = 28, LOOP_Y = 59.7, TOP_Y = 58.8, loopR = (a: number) => 2.35 + roomAt(neckRoom, a), HALF_WIDTH = 1.45, ENDS = [40.2, 44];
        // Anything worn over the scarf presses it flatter, so it fits in the room collars and fronts leave for it
        const pressed = !scarfOver && (jacketOn || coatOn || hoodOn), thick = pressed ? 0.46 : 0.72, HALF_THICK = pressed ? 0.2 : 0.28, OFF_CHEST = pressed ? 0.28 : 0.45, droop = scarfTucked ? 1 : 1.35, ON_COLLAR = 0.62; // how far it sits off the jacket, in inches
        /** Middle of the loop's cloth at each angle. Over a collar it rests on the jacket, so the shoulders and chest hold it up and out. */
        const loopMiddle = (a: number) => { const q = { x: Math.cos(a) * loopR(a), y: LOOP_Y - droop * Math.max(0, Math.sin(a)) ** 2, z: Math.sin(a) * loopR(a) }; if (scarfOver) restOn(outside0, q, ON_COLLAR); return { out: Math.hypot(q.x, q.z), y: q.y }; }, loopFront = loopMiddle(FRONT).out;
        const loop = (amount: number) => tube(LOOP_ROWS, LOOP_COLS, (i, t) => {
          const a = FRONT - (i / LOOP_ROWS) * TURN, middle = loopMiddle(a), pleat = amount * (pressed ? 0.05 : 0.14) * ridge(t * 1.5 + a * 1.4 + 0.5 * Math.sin(a * 3)) + (pressed ? 0.02 : 0.05) * Math.sin(a * 5 + t);
          // A groove wanders round the outside, so it reads as cloth wrapped twice instead of one fat ring
          const groove = 0.35 * Math.sin(a + 0.8) + 0.15 * Math.sin(a * 3), from = Math.atan2(Math.sin(t - groove), Math.cos(t - groove)), dip = 0.3 * Math.exp(-((from / 0.28) ** 2));
          const out = middle.out + Math.cos(t) * (thick * (1 - dip) + pleat), up = middle.y + 0.22 * Math.sin(a * 2 + 0.6) + 0.18 * Math.cos(a) + Math.sin(t) * (1.2 + pleat);
          return { x: Math.cos(a) * out, y: up, z: Math.sin(a) * out, w: [['spine', 1]] };
        });
        /** Half the width of a hanging end: gathered where it leaves the loop, spreading as it falls. */
        const halfWidth = (y: number) => HALF_WIDTH * lerp(1, 0.52, smooth(49, 57.5, y));
        /** Middle of a hanging end at height y, lying on whatever is worn beneath. The top is hidden inside the loop. */
        const lie = (n: number, y: number, x: number) => {
          const fall = smooth(46, 57.5, y), sway = 0.22 * Math.sin(y * 0.33 + n * 2.1) * (1 - fall), mid = (n ? lerp(-1.35, -0.3, fall) : lerp(1.55, 0.35, fall)) + sway, s = chest(y), at = mid + x;
          const CROSS = 0.42, over = n ? 0 : CROSS * smooth(48, 53, y) * (1 - smooth(56.8, 58, y)); // one end crosses over the other just below the throat
          return { x: at, z: lerp(s.rz * Math.sqrt(Math.max(0.2, 1 - (at / s.rx) ** 2)) + OFF_CHEST + over, Math.sqrt(Math.max(1, loopFront ** 2 - at ** 2)), smooth(55, 58, y)) };
        };
        const end = (n: number, amount: number) => tube(END_ROWS, LOOP_COLS, (i, t) => {
          const y = lerp(ENDS[n], TOP_Y, i / END_ROWS), across = Math.cos(t), x = across * halfWidth(y), p = lie(n, y, x), high = smooth(47, 55, y) * (1 - smooth(57, 58.2, y));
          const fold = amount * ((pressed ? 0.06 : 0.1) * Math.sin(across * 4.6 + y * 0.2 + n * 2) + (pressed ? 0.05 : 0.1) * ridge(y * 0.45 + x + n)) * (0.35 + 0.65 * high);
          return { x: p.x, y, z: p.z + fold + Math.sin(t) * HALF_THICK, w: torsoWeights(y) };
        });
        wear('scarf', () => {
          const feel = { stiff: 0.12, shade: 0.5, limit: (_x: number, y: number) => ({ reach: 0.3 * (1 - 0.6 * smooth(52, 58, y)), inward: 0.1, outward: pressed ? 0.08 : 0.3 }) };
          return [makePiece(loop(0), loop(1), LOOP_ROWS, LOOP_COLS, true, { ...feel, limit: () => pressed ? { reach: 0.06, inward: 0.06, outward: 0.04 } : { reach: 0.14, inward: 0.1, outward: 0.2 } }), ...(scarfTucked ? [] : [0, 1]).map(n => makePiece(end(n, 0), end(n, 1), END_ROWS, LOOP_COLS, true, feel))];
        });
        // Fringe: strands along each end. Rings shrink to a point between strands, so one tube can draw them all.
        const STRANDS = 9, RINGS = 4, STRAND_R = 0.1, FRINGE_LENGTH = 1.5;
        swap(fringe, tube(STRANDS * 2 * RINGS - 1, 6, (i, t) => {
          const k = Math.floor(i / RINGS), ringNo = i % RINGS, n = k < STRANDS ? 0 : 1, q = (k % STRANDS) / (STRANDS - 1), x = lerp(-0.9, 0.9, q) * halfWidth(ENDS[n]), low = ringNo < 2, y = ENDS[n] + (low ? -FRINGE_LENGTH - 0.15 * Math.sin(k * 5) : 0.15), p = lie(n, ENDS[n], x), rad = ringNo === 0 || ringNo === 3 ? 0 : STRAND_R;
          return { x: p.x + (low ? 0.1 * Math.sin(k * 7) : 0) + Math.cos(t) * rad, y, z: p.z + Math.sin(t) * rad, w: torsoWeights(ENDS[n]) };
        }));
        neckRoom += SCARF_ROOM;
      };
      if (scarfOn && !scarfOver) layScarf();
      if (PS2) for (const m of [...tops.scarf.cloth.materials, fringeMat]) { const by = (scarfOver ? SCARF_NUDGE_OVER : SCARF_NUDGE).toFixed(2); if (m.defines?.NUDGE !== by) { m.defines = { ...m.defines, NUDGE: by }; m.needsUpdate = true; } }
      /** Below the hips, long coats follow the thighs, so a raised knee moves them aside instead of poking through. */
      const LEG_FOLLOW = 0.95, withLegs = (x: number, y: number): Weights => {
        if (y >= PELVIS_Y) return torsoWeights(y);
        const t = LEG_FOLLOW * (1 - smooth(CROTCH_Y - 3, PELVIS_Y, y)), left = smooth(-3, 3, x); return [['pelvis', 1 - t], ['thigh0', t * left], ['thigh1', t * (1 - left)]];
      };
      const FOLDED = 0.4; let foldRoom = 0; // a coat's collar stands this much further out to clear a jacket collar folded over inside it
      // Jacket, open or done up
      const jacket = S.outer; outerCollar.visible = jacket !== 'none'; for (const { mesh } of [...jacketLapels, ...coatLapels]) mesh.visible = false;
      if (jacket !== 'none') {
        const rainOn = jacket === 'rain', puffy = jacket === 'puffer', straight = jacket === 'chore' || jacket === 'barn' || jacket === 'field' || jacket === 'blazer' || rainOn, tailoredOn = jacket === 'blazer', funnel = jacket === 'shell' || jacket === 'fleece' || rainOn || puffy, leatherOn = jacket === 'leather', denimOn = jacket === 'trucker', end = rainOn ? RAIN_HEM_Y : tailoredOn ? BLAZER_HEM_Y : straight ? CHORE_HEM_Y : denimOn ? TRUCKER_HEM_Y : BOMBER_END_Y, base = layerOver(outside, outsideHem, puffy ? 0.85 : straight || denimOn ? 0.55 : 0.7, tailoredOn ? 0.6 : straight ? 1 : denimOn ? 0.5 : 0.9, jacket), arm = sleeveRoom + sleeveAir(puffy ? 0.75 : straight || denimOn ? 0.5 : 0.6, coatOn) + armFit(jacket); drop += roomyArm(jacket); const dropNow = drop;
        // Bombers balloon out above a snug ribbed hem
        const inside = outside, innerHem = outsideHem, CINCH_ROOM = 0.55; // the drawcord pulls in only as far as the layer underneath allows
        const puff = (denimOn ? 0.12 : puffy ? 0 : leatherOn ? 0.35 : 0.7) * puffOf(jacket), shape: Size = overBoxy(jacket) ? base : jacket === 'field' || tailoredOn ? y => { const b = base(y), pull = tailoredOn ? 0.5 * Math.exp(-(((y - LAPEL_LOW_Y) / 3.4) ** 2)) : 0.45 * Math.exp(-(((y - FIELD_WAIST_Y) / 1.6) ** 2)), u = y >= innerHem || tailoredOn ? inside(Math.max(y, innerHem)) : null; return { rx: Math.max(b.rx - pull, u ? Math.min(b.rx, u.rx + CINCH_ROOM) : 0), rz: Math.max(b.rz - pull, u ? Math.min(b.rz, u.rz + CINCH_ROOM) : 0) }; } : straight ? base : y => { const b = base(y), d = puff * Math.exp(-(((y - BOMBER_HEM_Y - 2.4) / 2.2) ** 2)) - 0.15 * (1 - smooth(BOMBER_HEM_Y, BOMBER_HEM_Y + 1, y)); return { rx: b.rx + d, rz: b.rz + d }; };
        const neck = Math.max(2.4 + neckRoom - (S.shirt === 'none' && S.mid === 'none' && !scarfOn ? 0.4 : 0), inside(59).rx + 0.2), neckDepth = Math.max(2.4 + roomAt(neckRoom, FRONT), inside(59).rz + 0.2), EVEN = [-3, -2, -1, 0, 1, 2, 3], evened: Size = y => { let rx = 0, rz = 0; for (const d of EVEN) { const at = shape(y + d); rx += at.rx / EVEN.length; rz += at.rz / EVEN.length; } return { rx, rz }; }, // a blazer is pressed smooth, so it never shows where the shirt is tucked in
          size = settled(tailoredOn ? necked(y => { if (y > 52) return shape(y); const even = evened(y), own = shape(y), t = smooth(49, 52, y); return { rx: lerp(even.rx, own.rx, t), rz: lerp(even.rz, own.rz, t) }; }, neck, neckDepth, inside) : shape);
        const SCARF_PARTS = 0.17; // an open blazer parts further for a scarf's ends
        const DOWN = 0.62, quilt = (y: number) => DOWN * plump(y) * (1 - smooth(55, 58, y)), bodySize: Size = puffy ? y => { const b = size(y), d = quilt(y); return { rx: b.rx + d, rz: b.rz + d }; } : size;
        const drawnOpen = straight ? choreGap : bomberGap; // where the artwork has the open front's edges
        const shut = isShut(jacket), zips = leatherOn || jacket === 'bomber' || funnel, gap = tailoredOn ? foldLine(TAILORED.blazer, size, neck, shut ? blazerShut : y => blazerOpen(y) + (scarfOn ? SCARF_PARTS : 0)) : shut ? (funnel ? () => SHELL_SHUT : zips ? zippedGap : buttonedGap) : hung(bodySize, end, NECK_JOIN_Y, drawnOpen), buttonAt = (y: number) => FRONT + (shut ? 0.005 : gap(y) + BUTTON_ANGLE);
        overChain.push({ size, gap });
        wear(jacket, () => {
          const buttons: number[][] = []; if (tailoredOn) buttons.push([buttonAt(LAPEL_LOW_Y - 1), LAPEL_LOW_Y - 1], [buttonAt(LAPEL_LOW_Y - 4.6) + (shut ? gap(LAPEL_LOW_Y - 4.6) + 0.03 : 0), LAPEL_LOW_Y - 4.6]); else if (straight && !rainOn) for (let y = 35.5; y < 56; y += 4.6) buttons.push([buttonAt(y), y]);
          if (denimOn) for (let y = TRUCKER_HEM_Y + 0.8; y < 56; y += 2.9) buttons.push([buttonAt(y), y]);
          const stiff = rainOn ? 0.12 : puffy ? 0.3 : straight || denimOn ? 0.2 : leatherOn ? 0.24 : 0.07, depth = coatOn ? UNDER : undefined, room = coatOn ? under : tailoredOn ? { reach: 0.4, inward: 0.25, outward: 0.35 } : puffy ? { reach: 0.32, inward: 0.15, outward: 0.35 } : { reach: straight || denimOn ? 0.6 : leatherOn ? 0.55 : 0.8, inward: 0.3, outward: 0.9 };
          const folds = bodyFolds(tailoredOn ? { fan: 0.12, drape: 0.1, crumple: 0.05, gather: 0, gatherY: 0 } : straight ? { fan: 0.22, drape: 0.2, crumple: 0.12, gather: 0, gatherY: 0 } : denimOn ? { fan: 0.2, drape: 0.06, crumple: 0.12, gather: 0, gatherY: 0 } : puffy ? { fan: 0.12, drape: 0.05, crumple: 0.14, gather: 0, gatherY: 0 } : leatherOn ? { fan: 0.24, drape: 0.08, crumple: 0.2, gather: 0.05, gatherY: BOMBER_HEM_Y + 1 } : { fan: 0.26, drape: 0.1, crumple: 0.26, gather: 0.12, gatherY: BOMBER_HEM_Y + 1.2 });
          const sleeve: ArmPlan = straight ? { drop: dropNow, end: 36, extra: arm, cuff: 1.2, folds: { elbow: 0.32, stack: 0.18, roll: 0.08, hang: 0.16 }, room, stiff, depth }
            : denimOn ? { drop: dropNow, end: 35.8, extra: arm, cuff: 2.1, folds: { elbow: 0.34, stack: 0.2, roll: 0.1, hang: 0.14 }, shape: y => -(0.25 + roomyArm(jacket)) * (1 - smooth(TRUCKER_CUFF_Y - 0.4, TRUCKER_CUFF_Y + 0.5, y)), room, stiff, depth }
            : puffy ? { drop: dropNow, end: 35.8, extra: arm, cuff: 0.8, folds: { elbow: 0.2, stack: 0.05, roll: 0.05, hang: 0.08 }, shape: y => 0.5 * plump(y) * smooth(36, 38, y) * (1 - smooth(52, 54.5, y)) - 0.35 * (1 - smooth(36, 37.4, y)), room, stiff, depth }
            : { drop: dropNow, end: 35.6, extra: arm, cuff: 2.4, folds: leatherOn ? { elbow: 0.36, stack: 0.28, roll: 0.14, hang: 0.16 } : { elbow: 0.34, stack: 0.3, roll: 0.3, hang: 0.18 }, shape: y => -(0.4 + Math.max(0, arm - sleeveRoom - 0.6)) * (1 - smooth(37.9, 38.8, y)) + (leatherOn ? 0.1 : 0.3) * smooth(38, 40.5, y) * (1 - smooth(50, 55, y)), room, stiff, depth };
          const ROUNDED = 2.4, CORNER_WIDE = 0.34, hem = (a: number) => tailoredOn ? end + ROUNDED * (1 - Math.min(1, Math.max(0, Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) - gap(end)) / CORNER_WIDE)) ** 2.4 : end;
          return [bodyPiece({ size: bodySize, hem, weights: straight ? withLegs : undefined, folds: (a, y) => folds(a, y) * (straight ? 1 : smooth(BOMBER_HEM_Y, BOMBER_HEM_Y + 0.8, y)), gap, drawnGap: shut || tailoredOn ? undefined : drawnOpen, shut, faced: tailoredOn, swing: shut || tailoredOn ? 0 : coatOn ? 0.1 : 0.5, stiff, depth, shade: straight ? 0.5 : 0.35, room, still: straight ? undefined : y => lerp(0.15, 1, smooth(BOMBER_HEM_Y, BOMBER_HEM_Y + 1.5, y)), buttons, buttonSize: 0.36, lift: 0.06 }), armPiece(sleeve, 0), armPiece(sleeve, 1)];
        });
        // The bomber has a short standing ribbed collar; the other two fold over.
        const underHood = S.mid === 'hoodie' && !rainOn, NECK_STAND = underHood ? (puffy ? 1.5 : 1.1) : puffy ? 2.6 : funnel ? 2.3 : scarfOver ? 0.8 : 1.5, NECK_ROWS = puffy ? 20 : 8; // the shell zips up into a funnel neck, but a hood pulled out over it presses it down
        const OPEN_SLOPE = 0.55, PRESSED_STAND = 0.4 /* a scarf round the outside holds the collar down */, UNDER_ENDS = 0.3 /* and its points part for the scarf's ends */, OVER_SHIRT = 0.3; const upright: CollarPlan = { upright: puffy ? 'padded' : 'thin', extra: neckRoom + (oxford && !scarfOn && !inPullover() ? OVER_SHIRT : 0), gap: shut ? (funnel ? 0.012 : 0.12) : underHood && scarfOn ? SCARF_HOOD + 0.12 : 0.36, stand: NECK_STAND, fall: 0, point: 0, spread: 0, on: size };
        if (underHood && (jacket === 'bomber' || funnel)) noted(upright);
        for (const { mesh } of jacketLapels) mesh.visible = false;
        if (tailoredOn) { noted({ extra: neckRoom, gap: 0.62, stand: 0.7, fall: 1.9, point: 0.9, spread: 1, on: size }); tailor(TAILORED.blazer, size, gap, neck, coatOn, jacketLapels, outerCollar, collarSheets.blazer);
          if (camp && !coatOn && !scarfOn) { // a camp collar folds out over the blazer's
            tailor({ ...campCut, stand: CAMP_STAND_OVER }, oxfordSize, shirtFront!, campNeck, false, campLapels, shirtCollar, collarSheets.oxford, [1 / SHIRT_COLLAR_INCHES[0], 1 / SHIRT_COLLAR_INCHES[1]], [...underCollar, { size, gap, padded: OVER_LAPELS }]);
            collarUnderStrap = RIDES_UP + OVER_LAPELS;
          } }
        else swap(outerCollar, jacket === 'bomber' || funnel
          ? tube(NECK_ROWS, 60, (row, turn) => collarPoint(upright, (COLLAR_STEPS * row) / NECK_ROWS, turn / TURN), false, false)
          : collar(noted({ ...(PS2 && coatOn ? { extra: neckRoom, gap: straight ? 0.46 : 0.44, stand: 0.7, fall: 0.6, point: 0.2, spread: 0.3, on: size, flat: true } /* turned down short, so a scarf cannot push it out through the coat's collar */ : straight ? { extra: neckRoom, gap: shut ? (scarfOver ? UNDER_ENDS : 0.2) : 0.46, stand: scarfOver ? PRESSED_STAND : 0.85, fall: scarfOver ? 1.7 : 2.1, point: 1.7, spread: coatOn ? 0.2 : 0.85, on: size, flat: coatOn, close: true, slope: shut ? 0 : OPEN_SLOPE } : { extra: neckRoom, gap: shut ? (scarfOver ? UNDER_ENDS : 0.2) : 0.44, stand: scarfOver ? PRESSED_STAND : 0.8, fall: scarfOver ? 1.6 : 1.9, point: 1.9, spread: coatOn ? 0.2 : 0.85, on: size, flat: coatOn, close: true, slope: shut ? 0 : OPEN_SLOPE }), ...(shut ? {} : sewnOn(size, gap, neckRoom)) })));
        outerCollar.visible = !rainOn; // the rain shell's hood is its only collar
        outerCollar.material = collarSheets[jacket].mat; solid.set(outerCollar, outerCollar.material);
        outside = puffy ? y => { const b = size(y), d = DOWN * (1 - smooth(55, 58, y)); return { rx: b.rx + d, rz: b.rz + d }; } : size; outsideHem = end; sleeveRoom = arm + (straight ? 0 : puffy ? 0.5 : 0.2); neckRoom += puffy ? 0.7 : 0.45; if (!tailoredOn && !funnel && jacket !== 'bomber') foldRoom = FOLDED;
        if (scarfOver) layScarf();
      }
      // Overcoat, over everything and worn open. Below the hips it follows the legs, so a raised knee moves it aside.
      coatCollar.visible = coatOn;
      if (S.coat !== 'none') {
        const id = S.coat, long = id === 'duster', end = long ? DUSTER_HEM_Y : COAT_HEM_Y, base = layerOver(outside, outsideHem, 0.6, 1, id), sweep = (y: number) => (long ? 0.6 : 0.35) * (1 - smooth(end, 40, y));
        // Coats hang straight from their fullest point, so they never pinch at the hip and flare out again below.
        const hang: Size = y => { let b = base(y); for (let h = FULLEST_Y; h > y; h--) { const above = base(h); b = { rx: Math.max(b.rx, above.rx), rz: Math.max(b.rz, above.rz) }; } return { rx: b.rx + sweep(y), rz: b.rz + sweep(y) }; };
        const stiff = long ? 0.05 : 0.2, room = { reach: long ? 0.9 : 0.7, inward: 0.25, outward: 1 }, neck = Math.max(2.4 + neckRoom + foldRoom, outside(59).rx + 0.2), neckDepth = Math.max(2.4 + roomAt(neckRoom, FRONT) + foldRoom, outside(59).rz + 0.2), size = settled(necked(hang, neck, neckDepth, outside)), gap = foldLine(TAILORED[id], size, neck, hung(size, end, TAILORED[id].low, coatGap)), arm = sleeveRoom + (long ? 0.6 : 0.45) + armFit(id); drop += roomyArm(id);
        const sleeve: ArmPlan = { drop, end: long ? 34.6 : 35.4, extra: arm, cuff: 0.8, folds: long ? { elbow: 0.3, stack: 0.24, roll: 0.16, hang: 0.24 } : { elbow: 0.26, stack: 0.12, roll: 0.06, hang: 0.18 }, room, stiff };
        // The draped coat's hem dips to a point either side of the front and rises at the back
        const hem = (a: number) => long ? end + 4.5 * (0.5 - 0.5 * Math.cos(2 * (a - FRONT) - Math.PI)) ** 0.8 * (Math.sin(a) > 0 ? 0.35 : 1) : end;
        const flow = bodyFolds({ fan: 0.18, drape: long ? 0.42 : 0.3, crumple: 0.05, gather: 0, gatherY: 0 }), folds = (a: number, y: number) => flow(a, y) + (long ? 0.55 * Math.cos(a * 9 + 0.6 * Math.sin(a * 2 + y * 0.05)) * (1 - smooth(18, 46, y)) : 0);
        overChain.push({ size, gap });
        wear(id, () => [bodyPiece({ size, hem, folds, gap, stiff, shade: 0.4, room, buttons: long ? [] : [38.5, 42, 45.5].map(y => [FRONT + gap(y) + BUTTON_ANGLE, y]), buttonSize: 0.45, lift: 0.06, sheet: long ? DUSTER_SHEET : COAT_SHEET, weights: withLegs, faced: true }), armPiece(sleeve, 0), armPiece(sleeve, 1)]);
        noted(long ? { extra: neckRoom, gap: 0.52, stand: 1.1, fall: 3, point: 0.5, spread: 1.25, on: size } : { extra: neckRoom, gap: 0.6, stand: 0.7, fall: 2.3, point: 1.1, spread: 1, on: size });
        tailor(TAILORED[id], size, gap, neck, false, coatLapels, coatCollar, collarSheets[id]);
        outside = size; outsideHem = end; neckRoom += 0.45;
      }
      if (planning) return; // every garment is on the list by now
      // Straps that hang past his waist rest on his pants, not on the shape of a shirt that ends above them
      const PANTS_FOLDS = 0.35, lastOutside = outside, lastHem = outsideHem, slungOn: Size = y => { const o = lastOutside(y); if (y >= lastHem + 1) return o; const q = f.section(Math.min(y, f.waistY)); return { rx: larger(o.rx, q.cx + q.rx + PANTS_FOLDS), rz: larger(o.rz, q.rz + PANTS_FOLDS) }; };
      dressExtras(outside, slungOn, hoodRoom, neckRoom, chainOnTop, cordsOn, collarsOn, chainOver ? shirtCollarPlan : null, overChain, chainOnKnit);
      for (const [id, top] of Object.entries(tops)) top.cloth.show((layersOn as string[]).includes(id));
      for (const [id, g] of Object.entries(hatGroups)) g.visible = id === S.hat;
      hair.visible = S.hat === 'none'; hairUnderHat.visible = !hair.visible;
      ageAll(); setFrame();
      if (S.dark) applyLook();
      for (const s of shoes) s.pair.forEach(g => { g.visible = s.id === S.shoe; });
      root.position.y = hasLugs(S.shoe) ? BOOT_LIFT : 0;
      findPockets(f, outside, outsideHem);
      const SLING_THICK = 2.6, PACK_THICK = 5, HOOD_THICK = 1.5, most = (from: number, to: number, at: (y: number) => number) => { let far = 0; for (let y = from; y <= to; y++) far = Math.max(far, at(y)); return far; };
      chestOut = most(43, 49, y => outside(y).rz) + (S.bag === 'sling' ? SLING_THICK : 0); sleeveThick = 1.9 + sleeveRoom;
      backOut = most(36, 55, y => outside(y).rz + Math.max(0, y - PELVIS_Y) * LEAN_BACK + (S.bag === 'backpack' ? PACK_THICK : S.mid === 'hoodie' && y > 51 ? HOOD_THICK : 0));
      placingArms = true; const hip = f.section(WRIST_Y); handRestX = Math.max(9.3, hip.cx + hip.rx + 1.7, outside(Math.max(outsideHem, WRIST_Y)).rx + 1.5);
      hipHandX = Math.max(7.9, outside(Math.max(outsideHem, HIP_HAND_Y)).rx + 0.9);
      const TOTE_LOW = 14, TOTE_HIGH = 40; besideTote = [];
      for (let y = TOTE_LOW; y <= TOTE_HIGH; y += 2) { const leg = f.section(y), cloth = y >= outsideHem ? outside(y).rx : 0; besideTote.push({ side: V(-Math.max(leg.cx + leg.rx + LEG_AIR, cloth && cloth + COAT_AIR), y, 0), withLeg: LEG_FOLLOW * (1 - smooth(CROTCH_Y - 3, PELVIS_Y, y)) }); }
      const PALM = 1.6, SATCHEL_OFF = 0.45; overSatchel = Math.max(0, slungOn(WRIST_Y - 2).rx + SATCHEL_OFF + SLUNG.messenger.size[2] + PALM - handRestX);
      const CASE_AIR = 0.4; HELD.briefcase.reach = Math.max(1, CASE_AIR + CASE.d / 2 - handRestX - Math.min(...besideTote.map(b => b.side.x)));
      placingArms = false;
    };

    /** Materials that catch the light more than the rest of their piece. */
    const SHINE: Record<string, number | undefined> = { waxed: 0.42, suede: 1 };
    /** Tells every painted sheet being worn which color and cloth it should show, and lists them. */
    const sheetsWorn = () => {
      const worn: ReturnType<typeof paintedSheet>[] = [];
      if (S.bag !== 'none') { const leather = materialOf(S.bag) === 'leather'; bagSheets[S.bag].setLook(colorOf(S.bag), materialOf(S.bag), leather ? 0.45 : materialOf(S.bag) === 'aluminum' ? 0.35 : S.bag === 'tote' ? 0.95 : 0.6); worn.push(bagSheets[S.bag]); }
      if (S.scarf === 'tie') { tieSheet.setLook(colorOf('tie'), materialOf('tie')); worn.push(tieSheet); }
      for (const id of [S.tee, S.shirt, S.mid, S.vest, S.outer, S.coat, S.scarf === 'scarf' ? 'scarf' as const : 'none' as const]) if (id !== 'none') {
        const rough = SHINE[materialOf(id)], collarSheetOf = id in collarSheets ? collarSheets[id as keyof typeof collarSheets] : null;
        for (const sheet of new Set([tops[id].body, tops[id].arm, collarSheetOf])) if (sheet) { sheet.setLook(colorOf(id), id === 'tee' ? `|${printOf(id)}${sheet === tops.tee.arm ? `|${sleevesOf(id)}` : lettering ? '|set' : ''}` : id === 'oxford' && sheet === tops.oxford.arm ? `${materialOf(id)}|${sleevesOf(id)}` : id === 'oxford' && sheet === collarSheetOf ? `${materialOf(id)}|${campCollar() ? 'camp' : 'down'}` : materialOf(id), rough, undefined, isShut(id)); worn.push(sheet); }
      }
      if (S.hat !== 'none') for (const sheet of hatSheets[S.hat]) { sheet.setLook(colorOf(S.hat), materialOf(S.hat)); worn.push(sheet); }
      if (S.shoe !== 'runner' && S.shoe !== 'sneaker') {
        const suede = materialOf(S.shoe) === 'suede';
        for (const sheet of [...upperLeather[S.shoe], ...(isBoot(S.shoe) ? [shaftLeather[S.shoe]] : [])]) { sheet.setLook(colorOf(S.shoe), materialOf(S.shoe), suede ? 0.98 : 0.46, suede ? 0.9 : 0.34); worn.push(sheet); }
      }
      return worn;
    };
    /** Repaints whatever is being worn to match the wear slider. */
    const ageAll = () => {
      ageExtras(); const worn = sheetsWorn(); for (const sheet of worn) sheet.age(S.wear); showing = new Set(worn.map(b => b.mat));
      const white = new THREE.Color('#ffffff');
      truckerLining.color.set(materialOf('trucker') === 'suede' ? '#b79a78' : '#7d93b5'); fleeceLining.color.set(colorOf('fleece')).multiplyScalar(0.85); choreLining.color.set(colorOf('chore')).lerp(white, 0.25); vestLining.color.set(colorOf('quilted')).multiplyScalar(0.8); suitLining.color.set(colorOf('suit')).lerp(white, 0.12); suitButtons.color.set(colorOf('suit')).multiplyScalar(0.45); fishingLining.color.set(colorOf('fishing')).multiplyScalar(0.8); vestSnaps.color.set(colorOf('quilted')).multiplyScalar(0.45); coatLining.color.set(colorOf('overcoat')).multiplyScalar(0.55); dusterLining.color.set(colorOf('duster')).multiplyScalar(0.6);
      fieldLining.color.set(colorOf('field')).multiplyScalar(0.75); fieldButtons.color.set(colorOf('field')).multiplyScalar(0.6);
      blazerLining.color.set(colorOf('blazer')).lerp(white, 0.12); blazerButtons.color.set(colorOf('blazer')).multiplyScalar(0.45); choreButtons.color.set(colorOf('chore')).multiplyScalar(0.5); coatButtons.color.set(colorOf('overcoat')).multiplyScalar(0.4); fringeMat.color.set(colorOf('scarf'));
      if (S.hat !== 'none') {
        ribbonMat.color.set(colorOf('fedora')).multiplyScalar(0.4);
      }
      if (S.shoe === 'runner') {
        const c = new THREE.Color(colorOf('runner')); runnerMesh.color.copy(c); runnerSuede.color.copy(c).multiplyScalar(0.8); runnerLining.color.copy(c).multiplyScalar(0.62); runnerPop.color.set(colorOf('runner') === ITEMS.runner.colors[3].color ? '#26262b' : '#e2602a');
      } else if (S.shoe === 'sneaker') { canvasMat.color.set(colorOf('sneaker')); canvasMat.roughness = { canvas: 0.85, leather: 0.32, suede: 1 }[materialOf('sneaker')] ?? 0.85; }
    };
    /** Camera framing in inches: [camera height, height it looks at, height in view, width in view]. */
    const FRAMES: Record<TabId | 'all' | 'allWithHat', number[]> = { all: [44, 35, 86, 46], allWithHat: [44, 36.5, 91, 46], hat: [66, 64, 19, 19], tee: [52, 47, 32, 26], shirt: [52, 47, 32, 26], mid: [52, 47, 32, 26], vest: [52, 47, 32, 26], outer: [50, 45, 36, 28], coat: [44, 38, 56, 34], scarf: [54, 50, 26, 22], pants: [30, 22, 52, 26], shoe: [16, 5.5, 17, 20], bag: [44, 40, 48, 40], glasses: [66.5, 65.5, 14, 14], chain: [56, 55, 18, 20] };
    let frame = FRAMES.all, frameGoal = FRAMES.all;
    const setFrame = () => { frameGoal = FRAMES[S.close && !(S.tab === 'bag' && heldBag()) ? S.tab : S.hat === 'none' ? 'all' : 'allWithHat']; };
    // Silhouette view paints every solid material one flat colour.
    const solid = new Map<InstanceType<typeof THREE.Mesh>, InstanceType<typeof THREE.Material>>();
    root.traverse(o => { const m = o as InstanceType<typeof THREE.Mesh>; if (m.isMesh && m.material !== ghostMat) solid.set(m, m.material as Mat); });
    const SILHOUETTE = PS2 ? '#a4d4fc' : '#1c0710', flat = new THREE.MeshBasicMaterial({ color: SILHOUETTE, side: THREE.DoubleSide });
    // The outline is rounded off by drawing him as a flat mask, blurring it, and cutting it sharp again at half strength. Small nicks fill in and long edges stay put.
    // Thin things such as brims, glasses and bag handles would be lost in the blur, so they are drawn again on top.
    const GHOST_LAYER = 1, FINE_LAYER = 2;
    camera.layers.enable(GHOST_LAYER); ghosts.forEach(g => g.layers.set(GHOST_LAYER));
    for (const g of [...Object.values(hatGroups), ...Object.values(glasses), tote, briefcase]) g.traverse(o => o.layers.enable(FINE_LAYER));
    const drawSilhouette = (() => {
      const BLUR_INCHES = 0.27, BLUR_PIXELS = 4; // how far the blur reaches, and how many mask pixels cover that distance
      const target = (samples: number) => new THREE.WebGLRenderTarget(1, 1, { samples, depthBuffer: samples > 0 }), mask = target(4), half = target(0), soft = target(0);
      const pass = (body: string, uniforms: Record<string, { value: unknown }>, transparent = false) => {
        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, transparent, depthTest: false, depthWrite: false, extensions: { derivatives: true },
          vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 at; uniform sampler2D map; ${body}` }));
        quad.frustumCulled = false; const holder = new THREE.Scene(); holder.add(quad); return holder;
      };
      const stepBy = { value: new THREE.Vector2() }, from = { value: mask.texture };
      const blur = pass(`uniform vec2 stepBy; void main() { float sum = 0.0, all = 0.0; for (int i = -10; i <= 10; i++) { float w = exp(-float(i * i) / ${(2 * BLUR_PIXELS * BLUR_PIXELS).toFixed(1)}); sum += w * texture2D(map, at + stepBy * float(i)).a; all += w; } gl_FragColor = vec4(sum / all); }`, { map: from, stepBy });
      const cut = pass(`void main() { float v = texture2D(map, at).a; gl_FragColor = vec4(${rgb(SILHOUETTE).map(v => (v / 255).toFixed(4)).join(', ')}, ${PS2 ? 'step(0.5, v)' : 'clamp((v - 0.5) / max(fwidth(v), 0.0001) + 0.5, 0.0, 1.0)'}); ${PS2 ? PS2_WRITE : ''} }`, { map: { value: soft.texture } }, true);
      const size = new THREE.Vector2();
      return () => {
        renderer.getDrawingBufferSize(size);
        const pixelsPerInch = size.y / (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)), scale = Math.min(1, BLUR_PIXELS / (BLUR_INCHES * pixelsPerInch)), w = Math.max(1, Math.round(size.x * scale)), h = Math.max(1, Math.round(size.y * scale));
        for (const t of [mask, half, soft]) t.setSize(w, h);
        // The floor first. He is left out, but still casts his shadow on it.
        camera.layers.set(0); flat.colorWrite = flat.depthWrite = false; renderer.render(scene, camera);
        flat.colorWrite = flat.depthWrite = true; renderer.shadowMap.autoUpdate = floor.visible = false;
        renderer.setRenderTarget(mask); renderer.render(scene, camera);
        from.value = mask.texture; stepBy.value.set(1 / w, 0); renderer.setRenderTarget(half); renderer.render(blur, camera);
        from.value = half.texture; stepBy.value.set(0, 1 / h); renderer.setRenderTarget(soft); renderer.render(blur, camera);
        renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(cut, camera);
        camera.layers.set(GHOST_LAYER); camera.layers.enable(FINE_LAYER); renderer.render(scene, camera);
        camera.layers.set(0); camera.layers.enable(GHOST_LAYER); renderer.autoClear = renderer.shadowMap.autoUpdate = floor.visible = true;
      };
    })();
    const applyLook = () => {
      setFrame();
      for (const [m, original] of solid) m.material = S.dark ? flat : original;
      garments.forEach(g => g.refresh()); // linings are hidden in silhouette
      ghostMat.color.set(S.dark ? '#ff3b57' : '#ffffff'); ghostMat.opacity = S.dark ? 0.5 : 0.34;
    };

    // ---------- Poses and idle animations ----------
    /** Offsets from standing still. Distances in inches, angles in radians. Foot and hand 0 is on the character's left. */
    const REST = {
      px: 0, py: -0.45, pz: 0, proll: 0, pyaw: 0, ppitch: 0, sroll: 0, spitch: 0.02, syaw: 0, hpitch: 0.02, hyaw: 0, hroll: 0,
      f0x: 0, f0y: 0, f0z: 0, f0yaw: 0.16, f0pitch: 0, f1x: 0, f1y: 0, f1z: 0, f1yaw: -0.16, f1pitch: 0,
      hips: 0, /** Fists up in front of the chest. */ guard: 0, /** Hands in pockets, his left and his right. */ pocket0: 0, pocket1: 0, /** Right hand at his left cuff. */ cuff: 0, crossed: 0, armOut: 0, armSwing: 0,
    };
    type Pose = typeof REST;
    type Clip = { length: number; pose: (t: number) => Partial<Pose> };
    /** Rises from 0 to 1 between a and b, falls back between c and d. */
    const hold = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));

    /** Always running: breathing, slowly shifting weight from leg to leg, glancing about. */
    const breathe = (t: number): Pose => {
      const shift = clamp(Math.sin(t * 0.62) * 1.9, -1, 1), breath = Math.sin(t * 1.9);
      return { ...REST, px: 1.35 * shift, py: REST.py - 0.12 * Math.abs(shift), proll: 0.05 * shift, sroll: -0.065 * shift, syaw: 0.05 * Math.sin(t * 0.4), spitch: 0.02 + 0.012 * breath,
        hyaw: 0.3 * Math.sin(t * 0.37) * Math.sin(t * 0.23), hroll: 0.03 * shift, hpitch: 0.03 - 0.015 * breath, armSwing: 0.35 * Math.sin(t * 0.62 - 0.5), armOut: 0.12 * breath };
    };
    /** The PS2 idle, as on a "choose your fighter" screen: side-on with knees bent and fists up, bouncing on his toes. */
    const fight = (t: number): Pose => {
      const BOUNCE = 7.4, beat = Math.sin(t * BOUNCE), up = 0.5 + 0.5 * beat, late = Math.sin(t * BOUNCE - 0.9), sway = Math.sin(t * BOUNCE / 4); // speeds in radians a second; the fists trail the body slightly
      return { ...REST, px: 0.5 * sway, py: -3 + 0.9 * up, pz: 0.5 * sway, pyaw: -0.32 + 0.03 * sway, ppitch: 0.04, spitch: 0.13 - 0.03 * up, syaw: -0.16 - 0.05 * sway, sroll: -0.03 * sway, hyaw: 0.42, hpitch: 0.02 - 0.03 * up,
        f0x: 1.4, f0z: 4.6, f0yaw: 0.12, f0pitch: 0.1 * up, f1x: -2.2, f1z: -4.6, f1yaw: -0.75, f1pitch: 0.16 + 0.14 * up, guard: 1, armOut: 0.55 * late, armSwing: 0.6 * sway };
    };
    let ready = PS2 ? 1 : 0; // how far into the fighting stance he is
    const CLIPS: Record<string, Clip> = {
      /** Kick a foot out and wiggle it, then twist round to see the back. */
      check: { length: 6.4, pose: t => {
        const kick = hold(t, 0.2, 0.9, 2.5, 3.1), twist = hold(t, 3.3, 4, 5.4, 6.1), wiggle = Math.sin(t * 7) * kick;
        return { px: -1.5 * kick, py: -0.45 - 0.35 * kick - 0.3 * twist, proll: -0.05 * kick, pyaw: 0.32 * twist, spitch: 0.02 + 0.16 * kick, syaw: 0.45 * twist, sroll: 0.08 * twist, hpitch: 0.42 * kick + 0.34 * twist, hyaw: 0.2 * kick + 0.75 * twist,
          f0x: 2 * kick, f0y: 3.4 * kick, f0z: 8.5 * kick, f0yaw: 0.16 + 0.35 * wiggle, f0pitch: -0.4 * kick, f1y: 0.8 * twist, f1pitch: 0.32 * twist, armOut: 2.2 * kick + 1.4 * twist };
      } },
    };
    /** Poses he stays in. Each builds on his usual breathing and glancing about, so he never freezes. */
    const POSES: Record<string, (t: number) => Partial<Pose>> = {
      pockets: () => ({ pocket0: 1, pocket1: 1, spitch: -0.02, f1x: -0.5, f1z: 2.2, f1yaw: -0.42 }),
      /** Tapping a toe now and then, looking a bit impatient. */
      hips: t => {
        const EVERY = 6, tap = hold(t % EVERY, 1.2, 1.5, 4.2, 4.5) * Math.max(0, Math.sin(t * 9));
        return { hips: 1, px: 1.7, proll: 0.075, sroll: -0.09, spitch: -0.03, hroll: 0.09, hyaw: 0.45 * Math.sin(t * 1.3) * Math.sin(t * 0.31), hpitch: 0, f1x: -1.4, f1z: 2.2, f1yaw: -0.46, f1pitch: -0.3 * tap };
      },
      crossed: () => ({ crossed: 1, spitch: -0.03, f0x: 0.7, f1x: -0.7, f0yaw: 0.3, f1yaw: -0.3 }),
      /** Looks down at the cuff and gives it a tug every so often. */
      cuff: t => { const EVERY = 3.4, tug = hold(t % EVERY, 0.9, 1.2, 1.5, 2) + 0.5 * hold(t % EVERY, 2, 2.2, 2.4, 2.8); return { cuff: 1, armSwing: 0.5 * tug, hpitch: 0.36, hyaw: 0.1 + 0.05 * Math.sin(t * 0.6), spitch: 0.05, f0z: 1.6, f1yaw: -0.32 }; },
      /** Back on the wall, one foot up behind him, hands in pockets. */
      lean: t => {
        const pz = WALL_Z + backOut, look = Math.sin(t * 0.33);
        return { px: 0.5, py: -1.1, pz, proll: 0.02, sroll: -0.02, ppitch: -0.05, spitch: -(LEAN_BACK - 0.05) + 0.01 * Math.sin(t * 1.9), hpitch: 0.14, hyaw: 0.42 * smooth(-0.5, 0.5, look) - 0.1, hroll: 0.02, pocket0: 1, pocket1: 1, f0x: -0.6, f0z: pz + 5.6, f0yaw: 0.14, f1x: 0.3, f1y: 4.4, f1z: WALL_Z + 3.7, f1yaw: -0.06, f1pitch: 1.2 };
      },
    };
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const BLEND_SECONDS = 0.35, FIRST_IDLE = 3, IDLE_GAP_MIN = 5, IDLE_GAP_SPREAD = 5;
    let clip: Clip | null = null, clipT = 0, nextIdle = FIRST_IDLE, lastIdle = '', yaw = -0.42, yawGoal = -0.42, time = 0;
    /** The pose picked with a button, which he keeps until another is picked, and one he has drifted into by himself for a while. */
    let chosen = '', drifted = '', driftLeft = 0;
    const mark = () => document.querySelectorAll<HTMLElement>('#bar [data-idle][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.idle === chosen)));
    const play = (name: string) => { lastIdle = name; drifted = ''; if (name in CLIPS) { clip = CLIPS[name]; clipT = 0; } else { clip = null; chosen = chosen === name ? '' : name; mark(); } };
    const scheduleIdle = () => { nextIdle = IDLE_GAP_MIN + Math.random() * IDLE_GAP_SPREAD; };
    /** Left alone, he picks something new to do every few seconds. The wall only comes out when asked for. */
    const wander = () => {
      const name = pick(['check', 'pockets', 'hips', 'crossed', 'cuff'].filter(k => k !== lastIdle)), STAY_MIN = 5, STAY_SPREAD = 5; lastIdle = name;
      if (name in CLIPS) { clip = CLIPS[name]; clipT = 0; } else { drifted = name; driftLeft = STAY_MIN + Math.random() * STAY_SPREAD; }
    };

    // ---------- Moving from pose to pose ----------
    type Channel = keyof Pose;
    const CHANNELS = Object.keys(REST) as Channel[], isWeight = (k: Channel) => k === 'hips' || k === 'guard' || k === 'cuff' || k === 'crossed' || k.startsWith('pocket');
    /** How quickly each part catches up with a new pose. His head turns first, the body follows, and one hand trails the other. */
    const QUICKNESS = (k: Channel) => k[0] === 'h' && k !== 'hips' ? 7.5 : k === 'pocket1' ? 3.9 : isWeight(k) ? 4.6 : /^f\d/.test(k) ? 8 : 5;
    const quick = Object.fromEntries(CHANNELS.map(k => [k, QUICKNESS(k)])) as Record<Channel, number>;
    const none = () => Object.fromEntries(CHANNELS.map(k => [k, 0])) as Pose;
    let doing = 'still', now: Pose = { ...REST }, speed = none(), away = none(), awaySpeed = none();
    /** When what he is doing changes, keeps the difference between where he is and where he should be, and lets it die away like a well-damped spring. So he never jumps, whatever he was in the middle of. */
    const glide = (name: string, goal: Pose, dt: number): Pose => {
      if (name !== doing) { doing = name; for (const k of CHANNELS) { away[k] = now[k] - goal[k]; awaySpeed[k] = speed[k]; } }
      const next = { ...goal };
      for (const k of CHANNELS) {
        const w = quick[k], push = awaySpeed[k] + w * away[k], fade = Math.exp(-w * dt); away[k] = calm.matches ? 0 : (away[k] + push * dt) * fade; awaySpeed[k] = calm.matches ? 0 : (awaySpeed[k] - w * push * dt) * fade;
        next[k] = isWeight(k) ? clamp(goal[k] + away[k]) : goal[k] + away[k]; if (dt > 0) speed[k] = (next[k] - now[k]) / dt;
      }
      now = next; return { ...next };
    };
    const feet = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, stepping: false, t: 0, long: 0, from: [0, 0, 0], high: 0 }));
    /** Feet stay planted until the pose wants them somewhere else. Then he picks them up and steps there, one at a time, shifting his weight onto the other. */
    const stepFeet = (p: Pose, dt: number) => {
      const CLOSE = 0.45, TURNED = 0.12, OFF_FLOOR = 0.05, FOLLOW = 11, at = (n: number) => { const i = n ? 1 : 0; return [p[`f${i}x`], p[`f${i}z`], p[`f${i}yaw`]]; };
      const off = feet.map((foot, n) => { const [x, z, turned] = at(n), far = Math.hypot(x - foot.x, z - foot.z); return far > CLOSE || Math.abs(turned - foot.yaw) > TURNED ? far + 0.1 : 0; }), busy = feet.some(foot => foot.stepping), next = off[0] >= off[1] ? 0 : 1;
      feet.forEach((foot, n) => {
        const [x, z, turned] = at(n), i = n ? 1 as const : 0 as const;
        if (calm.matches) Object.assign(foot, { x, z, yaw: turned, stepping: false });
        else if (p[`f${i}y`] > OFF_FLOOR) { const k = 1 - Math.exp(-FOLLOW * dt); foot.stepping = false; foot.x = lerp(foot.x, x, k); foot.z = lerp(foot.z, z, k); foot.yaw = lerp(foot.yaw, turned, k); }
        else {
          if (!busy && n === next && off[n]) Object.assign(foot, { stepping: true, t: 0, long: Math.min(0.46, 0.27 + 0.035 * off[n]), high: Math.min(2.2, 0.8 + 0.25 * off[n]), from: [foot.x, foot.z, foot.yaw] });
          if (foot.stepping) {
            foot.t = Math.min(1, foot.t + dt / foot.long); const k = smooth(0, 1, foot.t), up = Math.sin(Math.PI * foot.t), WEIGHT = 0.6, DIP = 0.2, HEEL = 0.22;
            foot.x = lerp(foot.from[0], x, k); foot.z = lerp(foot.from[1], z, k); foot.yaw = lerp(foot.from[2], turned, k);
            p[`f${i}y`] += foot.high * up; p[`f${i}pitch`] += HEEL * up * (1 - foot.t); p.px += (n ? 1 : -1) * WEIGHT * up; p.py -= DIP * up; if (foot.t >= 1) foot.stepping = false;
          }
        }
        p[`f${i}x`] = foot.x; p[`f${i}z`] = foot.z; p[`f${i}yaw`] = foot.yaw;
      });
    };

    // ---------- The wall ----------
    /** A piece of painted brick wall on the platform behind him. It turns with him, and rises out of the floor when he wants to lean. */
    const WALL_Z = -9.5, WALL = { w: 30, h: 76, d: 2.4 }, wall = new THREE.Group(); let wallUp = 0;
    const wallMats = (() => {
      const SCALE = 16, w = WALL.w * SCALE, h = WALL.h * SCALE, color = board(w, h), relief = board(w, h), c = color.getContext('2d')!, k = relief.getContext('2d')!, rnd = dice(WALL.h), BRICK = 7.5 * SCALE, COURSE = 2.5 * SCALE, JOINT = 0.32 * SCALE, base = PS2 ? '#3a5cab' : '#efc1cc';
      c.fillStyle = PS2 ? '#1f3674' : '#dba3b1'; c.fillRect(0, 0, w, h); k.fillStyle = '#000'; k.fillRect(0, 0, w, h);
      for (let row = 0; row * COURSE < h; row++) for (let x = row % 2 ? -BRICK / 2 : 0; x < w; x += BRICK) {
        const box4 = [x + JOINT / 2, row * COURSE + JOINT / 2, BRICK - JOINT, COURSE - JOINT] as const, shade = rnd(); c.fillStyle = base; c.fillRect(...box4); c.fillStyle = shade > 0.5 ? `rgba(255,255,255,${(shade - 0.5) * 0.3})` : `rgba(90,20,50,${(0.5 - shade) * 0.22})`; c.fillRect(...box4); k.fillStyle = `rgb(${Array(3).fill(Math.round(190 + 60 * rnd())).join(',')})`; k.fillRect(...box4);
      }
      const face = mat('#ffffff', 0.95), plain = mat(base, 0.95), map = new THREE.CanvasTexture(color), bump = new THREE.CanvasTexture(relief); map.encoding = THREE.sRGBEncoding; map.anisotropy = 8; Object.assign(face, { map, bumpMap: bump, bumpScale: 0.12 });
      for (const m of [face, plain]) m.side = THREE.FrontSide; return [plain, plain, plain, plain, face, face]; // the four edges, then front and back
    })();
    const bricks = new THREE.Mesh(new THREE.BoxGeometry(WALL.w, WALL.h, WALL.d), wallMats); bricks.position.set(0, WALL.h / 2, WALL_Z - WALL.d / 2); bricks.receiveShadow = !PS2; wall.add(bricks); wall.position.y = 0.82; wall.visible = false; floor.add(wall); // on the floor, so the silhouette view leaves it out
    const moveWall = (dt: number) => {
      const RISE = 1.7, CLEAR_Z = -1.2, SEE_THROUGH = 0.16, wanted = chosen === 'lean' || now.pz < CLEAR_Z ? 1 : 0; wallUp = calm.matches ? wanted : clamp(wallUp + Math.sign(wanted - wallUp) * dt * RISE);
      wall.visible = wallUp > 0; wall.rotation.y = yaw; const SPRING = 0.05; wall.scale.y = Math.max(0.001, smooth(0, 1, wallUp) + SPRING * Math.sin(Math.PI * wallUp) * wallUp);
      // Seen from behind, it fades so it doesn't hide him
      const solidity = lerp(SEE_THROUGH, 1, smooth(-0.2, 0.05, Math.cos(yaw))), clear = solidity < 1; for (const m of new Set(wallMats)) { if (m.transparent !== clear) { m.transparent = clear; m.depthWrite = !clear; m.needsUpdate = true; } m.opacity = solidity; } bricks.castShadow = !clear;
    };

    const UP = V(0, 1, 0), quat = () => new THREE.Quaternion(), euler = new THREE.Euler();
    const turn = (x: number, y: number, z: number) => quat().setFromEuler(euler.set(x, y, z, 'YXZ'));
    /** Rotation that points a bone (which hangs straight down at rest) along dir. */
    const aim = (dir: Vec, right: Vec) => { const y = dir.clone().negate().normalize(), z = right.clone().cross(y).normalize(); return quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
    /** Where the knee or elbow goes so a two-part limb reaches its target. */
    const bend = (from: Vec, to: Vec, a: number, b: number, pole: Vec) => {
      const dir = to.clone().sub(from), d = Math.min(dir.length(), (a + b) * 0.9995); dir.normalize();
      const s = (a * a - b * b + d * d) / (2 * d), side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
      return { mid: from.clone().addScaledVector(dir, s).addScaledVector(side, Math.sqrt(Math.max(0, a * a - s * s))), end: from.clone().addScaledVector(dir, d) };
    };
    const put = (n: string, p: Vec, q: ReturnType<typeof quat>) => { B[n].position.copy(p); B[n].quaternion.copy(q); };
    const attach = (parent: string, rest: Vec) => rest.clone().sub(J[parent]).applyQuaternion(B[parent].quaternion).add(B[parent].position);

    /** How far shorts can hang away from the line of his thigh before they touch it, as a slope. Set in dress(). */
    let shortsRoom = 0;
    const swing = [0, 1].map(() => ({ pos: V(0, -1, 0), vel: V() }));
    const pose = (p: Pose, dt: number) => {
      put('pelvis', V(p.px, PELVIS_Y + p.py, p.pz), turn(p.ppitch, p.pyaw, p.proll));
      const pq = B.pelvis.quaternion;
      put('spine', attach('pelvis', J.spine), pq.clone().multiply(turn(p.spitch, p.syaw, p.sroll)));
      const sq = B.spine.quaternion;
      put('head', attach('spine', J.head), sq.clone().multiply(turn(p.hpitch, p.hyaw, p.hroll)));
      const hipRight = V(1, 0, 0).applyQuaternion(pq), chestRight = V(1, 0, 0).applyQuaternion(sq);
      for (const n of [0, 1] as const) {
        const s = n ? -1 : 1, STANCE = 0.75; // feet stand slightly wider than the hip joints
        const foot = V(s * (HIP_X + STANCE) + p[`f${n}x`], ANKLE_Y + p[`f${n}y`], p[`f${n}z`]);
        const footTurn = turn(p[`f${n}pitch`], p[`f${n}yaw`], 0);
        if (p[`f${n}pitch`] > 0) foot.y += Math.sin(p[`f${n}pitch`]) * 5; // rising onto the toe lifts the ankle
        const hip = attach('pelvis', J['thigh' + n]);
        const leg = bend(hip, foot, HIP_Y - KNEE_Y, KNEE_Y - ANKLE_Y, V(s * 0.14 + p.pyaw, 0, 1));
        put('thigh' + n, hip, aim(leg.mid.clone().sub(hip), hipRight));
        // Shorts hang straight down from the hip until his thigh meets the cloth, so a roomy pair doesn't tip forward with his leg.
        const thighDir = leg.mid.clone().sub(hip).normalize(), lifted = smooth(0.25, 0.5, Math.abs(thighDir.z)), hang = clamp(-thighDir.z, -shortsRoom, shortsRoom) * (1 - lifted); // a raised thigh carries the cloth with it
        put('shorts' + n, hip, aim(thighDir.clone().setZ(thighDir.z + hang), hipRight));
        const shinDir = leg.end.clone().sub(leg.mid).normalize();
        put('shin' + n, leg.mid, aim(shinDir, hipRight));
        put('foot' + n, leg.end, footTurn);
        // Loose cloth below the knee swings on a spring and tries to hang straight down.
        const ease = Math.max(0, (S.cut.knee + S.cut.hem) / 2 / Math.PI - 2.1), w = swing[n];
        const goal = shinDir.clone().lerp(V(0, -1, 0), 0.6), STIFF = 90, DAMP = 9;
        w.vel.addScaledVector(goal.sub(w.pos), STIFF * dt).multiplyScalar(Math.max(0, 1 - DAMP * dt)); w.pos.addScaledVector(w.vel, dt);
        const lag = w.pos.clone().sub(shinDir).clampLength(0, (ease * 0.8) / (KNEE_Y - ANKLE_Y)); // never further than the room in the leg
        put('cloth' + n, leg.mid, aim(shinDir.clone().add(lag), hipRight));

        const shoulder = attach('spine', J['arm' + n]);
        const held = n === 1 ? heldBag() : null, satchel = n === 1 && S.bag === 'messenger', reach = held?.reach ?? (satchel ? overSatchel : 0); // holds a bag away from his side, so it can hang straighter
        const rest = V(s * (handRestX + p.armOut + reach), WRIST_Y + 0.25 + p.armOut * 0.35, 1.2 + s * p.armSwing);
        const onHip = held || satchel ? 0 : p.hips; // the hand holding a bag stays down
        const hand = attach('spine', rest.lerp(V(s * hipHandX, HIP_HAND_Y, 0.6), onHip));
        const onGuard = held || satchel ? 0 : p.guard; // the left fist leads
        hand.lerp(attach('spine', V(s * (n ? 5.2 : 4.8), (n ? 52.5 : 55) + p.armOut, (n ? 7.5 : 11.5) + s * p.armSwing)), onGuard);
        const pole = V(s * lerp(0.25, 1, onHip), 0, lerp(-1, -0.45, onHip)).lerp(V(s * 0.6, -1, -0.2), onGuard), aims: { way: Vec; side: Vec; by: number }[] = [];
        const inPocket = held ? 0 : p[`pocket${n}`]; // a bag on a strap needs no holding
        if (inPocket) {
          // Out over the opening first, then down into it. The pocket moves with his hips or his chest, depending on its height
          const { wrist, mouth, into, out } = pocketAt[n], high = smooth(PELVIS_Y, SPINE_Y + 4, wrist.y), carry = (v: Vec) => attach('pelvis', v).lerp(attach('spine', v), high), w = inPocket, over = carry(mouth), end = carry(wrist);
          hand.multiplyScalar((1 - w) ** 2).addScaledVector(over, 2 * w * (1 - w)).addScaledVector(end, w * w); pole.lerp(V(s * 0.85, 0, -0.75), w); aims.push({ way: into, side: out.clone().multiplyScalar(s), by: smooth(0.35, 0.95, w) });
        }
        /** Brings the hand round in front of him to a spot on the chest, clear of his clothes on the way. */
        const bring = (w: number, to: Vec, way: Vec, side: Vec, elbow: Vec) => { if (!w) return; const ROUND = 2.6, arc = Math.sin(Math.PI * w) * ROUND; hand.lerp(attach('spine', to), w).add(V(s * arc, 0, arc).applyQuaternion(sq)); pole.lerp(elbow, w); aims.push({ way, side, by: smooth(0.2, 0.9, w) }); };
        const tug = p.armSwing * p.cuff, front = chestOut + sleeveThick * 0.75;
        // His right fingertips land on the left cuff from above, higher for a thicker sleeve. His left hand hangs down out of the way, so the two never touch
        const THIN_SLEEVE = 1.9, FROM_ABOVE = 10, lift = (sleeveThick - THIN_SLEEVE) * 0.6 + (1 - p.cuff) * FROM_ABOVE;
        if (!held) bring(p.cuff, n ? V(-0.2 - tug, 47.85 + lift, front + 1.4) : V(2.8, 45, front + 0.2), n ? V(1, -0.5, -0.2) : V(-1, -0.45, 0), n ? V(-0.3, -0.85, -0.5) : V(-0.4, 1, 0.1), V(s * 0.8, -0.9, -0.3));
        if (!held) bring(p.crossed, n ? V(3, 45.2, front - 1) : V(-3.4, 47.7, front + sleeveThick * 0.55), n ? V(1, 0.1, -0.35) : V(-1, 0.22, -0.5), V(0, 0, n ? -1 : 1), V(s * 0.9, -0.8, -0.1));
        pole.applyQuaternion(sq);
        const closed = !!held || onGuard > 0.5; hands[n][0].visible = !closed; hands[n][1].visible = closed;
        const arm = bend(shoulder, hand, SHOULDER_Y - ELBOW_Y, ELBOW_Y - WRIST_Y, pole);
        put('arm' + n, shoulder, aim(arm.mid.clone().sub(shoulder), chestRight));
        const foreQ = aim(arm.end.clone().sub(arm.mid), chestRight);
        put('fore' + n, arm.mid, foreQ); const handQ = foreQ.clone().multiply(turn(0, 0, s * 0.5 * onHip)); const forearm = arm.end.clone().sub(arm.mid).normalize();
        for (const { way, side, by } of aims) {
          // A wrist only bends so far from the line of the forearm. In a pocket it may bend further, as the hand is out of sight
          const MOST_BEND = lerp(0.75, 1.6, inPocket), to = way.clone().applyQuaternion(sq).normalize(), bent = forearm.angleTo(to); if (bent > MOST_BEND) to.sub(forearm.clone().multiplyScalar(Math.cos(bent))).normalize().multiplyScalar(Math.sin(MOST_BEND)).addScaledVector(forearm, Math.cos(MOST_BEND));
          handQ.slerp(aim(to, side.clone().applyQuaternion(sq)), by);
        } put('hand' + n, arm.end, handQ);
      }
    };

    const step = (dt: number) => {
      time += dt;
      const still = calm.matches, life = still ? { ...REST, px: 1.1, proll: 0.04, sroll: -0.05 } : breathe(time), WALL_READY = 0.7;
      if (clip) { clipT += dt; if (clipT >= clip.length) { clip = null; scheduleIdle(); } }
      else if (drifted) { if ((driftLeft -= dt) < 0) { drifted = ''; scheduleIdle(); } }
      else if (!still && !PS2 && !chosen && (nextIdle -= dt) < 0) wander();
      const name = clip ? lastIdle : chosen === 'lean' && wallUp < WALL_READY && !still ? (doing === 'lean' ? 'lean' : 'still') : chosen || drifted || 'still'; // the wall comes up before he leans on it
      let goal: Pose = life;
      if (clip) goal = { ...REST, ...clip.pose(clipT) };
      else if (name !== 'still') goal = { ...life, armOut: 0, armSwing: 0, ...POSES[name](still ? 0 : time) };
      else if (PS2) { // stands easy in close-up, so his fists don't cover the clothes
        const guarded = S.close ? 0 : 1, EASE = 6, f = fight(still ? 0 : time); ready = still ? guarded : ready + (guarded - ready) * Math.min(1, dt * EASE);
        for (const k of CHANNELS) goal[k] = lerp(goal[k], f[k], ready);
      }
      const p = glide(name, goal, dt); stepFeet(p, dt);
      const TURN_SPEED = 9; yaw += (yawGoal - yaw) * Math.min(1, dt * TURN_SPEED);
      root.rotation.y = yaw; moveWall(dt);
      const BLINK_EVERY = 3.7, BLINK_SECONDS = 0.13, open = !calm.matches && time % BLINK_EVERY < BLINK_SECONDS ? 0.06 : 0.5;
      for (const e of eyes) e.scale.y = open;
      pose(p, dt); const held = heldBag(); if (held) holdBag(held);
    };

    // ---------- Stage input ----------
    const setView = (quarter: number) => {
      const goal = quarter * (Math.PI / 2), full = Math.PI * 2; // turn the short way round
      yawGoal = goal + Math.round((yawGoal - goal) / full) * full;
    };
    let drag: { x: number; yaw: number } | null = null;
    const DRAG_TURN = 0.011, KEY_TURN = 0.3; // radians per pixel dragged, and per key press
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, yaw: yawGoal }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (drag) yawGoal = drag.yaw + (e.clientX - drag.x) * DRAG_TURN; });
    for (const t of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(t, () => { drag = null; });
    canvas.addEventListener('keydown', e => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { yawGoal += d * KEY_TURN; e.preventDefault(); } });
    $('bar').addEventListener('click', e => {
      const d = (e.target as Element).closest('button')?.dataset;
      if (d?.view) setView(Number(d.view));
      if (d?.idle) play(d.idle);
    });

    let shownW = 0, shownH = 0, stageW = canvas.clientWidth, stageH = canvas.clientHeight;
    const resize = () => {
      if (!stageW || !stageH) return; const w = stageW, h = stageH;
      if (w !== shownW || h !== shownH) { renderer.setSize(w, h, false); shownW = w; shownH = h; }
      if (PS2) renderer.setDrawingBufferSize(Math.round((PS2_LINES * PS2_PIXEL * w) / h), PS2_LINES, 1);
      camera.aspect = w / h;
      // Fit the framed height, or its width on narrow stages, and leave space for the buttons underneath.
      const half = Math.tan((camera.fov * Math.PI) / 360), [from, at, tall, wide] = frame;
      const ONE_ROW = 60, SHIFT = 34, more = Math.min(h / 4, Math.max(0, $('bar').offsetHeight - ONE_ROW)); // in screen pixels: the height of one row of buttons, how far that moves him up, and the height of any further rows
      const dist = Math.max(tall / 2 / half / (1 - more / h), wide / 2 / half / camera.aspect);
      const sink = ((2 * dist * half) / h) * (SHIFT + more / 2);
      camera.position.set(0, from, dist); camera.lookAt(0, at - sink, 0); camera.updateProjectionMatrix();
    };
    const sizeWatcher = new ResizeObserver(() => { stageW = canvas.clientWidth; stageH = canvas.clientHeight; resize(); }); sizeWatcher.observe(canvas);

    // Changing clothes: paint what's missing first, a little each frame, and only then swap. He keeps moving in his old outfit until the new one is ready.
    let changing = false;
    const PAINT_FRAME_MS = 9;
    let planned = false;
    /** Does one more piece of work towards the next outfit. Returns false once only the swap itself is left. */
    const prepareNext = (until: number) => {
      const sheets = sheetsWorn(), blank = sheets.find(b => b.painted() < b.stages);
      if (blank) { if (blank.partly(until)) blank.paintNext(); return true; }
      const stale = sheets.find(b => !b.aged(S.wear)); if (stale) { stale.age(S.wear, true); return true; }
      if (!paintFades(S.fabric, fit(S.cut, S.shoe), true)) return true;
      if (!planned) { planned = true; planOutfit(); return true; }
      const next = toBuild.shift(); if (next) { built.set(next.id, { key: next.key, pieces: next.build() }); return true; }
      return false;
    };
    const changeClothes = () => {
      const start = performance.now(), ROOM_FOR_MORE = 0.4; // start another piece of work only early in the frame's share
      do if (!prepareNext(start + PAINT_FRAME_MS)) { if (performance.now() - start < 1) { changing = false; dress(); built.clear(); } return; }
      while (performance.now() - start < PAINT_FRAME_MS * ROOM_FOR_MORE);
    };
    onWear = () => { changing = true; planned = false; };
    onLook = applyLook;
    /** Behind him in the PS2 version: a field of light towers and a few drifting glass cubes, then a soft glow over the finished picture. */
    const ps2Stage = () => {
      const glow = (opacity: number) => ({ transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }), SEED = 2000, rnd = dice(SEED), between = (a: number, b: number) => lerp(a, b, rnd());
      // Everything hangs off the floor, which the silhouette view already knows to leave out of his outline
      const screen = (body: string, uniforms: Record<string, { value: unknown }>, more: object) => {
        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 at; uniform sampler2D map; void main() { ${body} ${PS2_WRITE} }`, ...more }));
        quad.frustumCulled = false; return quad;
      };
      const sky = screen('float far = length((at - vec2(0.5, 0.38)) * vec2(1.35, 1.7)); gl_FragColor = vec4(mix(vec3(0.06, 0.16, 0.42), vec3(0.008, 0.016, 0.05), smoothstep(0.0, 1.0, far)), 1.0);', {}, {});
      sky.renderOrder = -1; floor.add(sky);
      root.traverse(o => { o.receiveShadow = false; }); // shadows only ever fell on the ground
      const TOWERS = 90, towerMat = new THREE.MeshBasicMaterial({ ...glow(0.3), vertexColors: true });
      for (let i = 0; i < TOWERS; i++) {
        const tall = 10 + 75 * rnd() ** 2.5, wide = between(4, 8), g = new THREE.BoxGeometry(wide, tall, wide), at = g.getAttribute('position'), low = new THREE.Color('#020617'), high = new THREE.Color('#3f86ff').multiplyScalar(between(0.3, 1));
        g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, k) => (at.getY(k) > 0 ? high : low).toArray()).flat(), 3));
        const tower = new THREE.Mesh(g, towerMat); tower.position.set(between(-170, 170), tall / 2 - 14, between(-330, -70)); floor.add(tower);
      }
      const CUBES = 9, cube = new THREE.BoxGeometry(1, 1, 1), edges = new THREE.EdgesGeometry(cube), glass = new THREE.MeshBasicMaterial({ ...glow(0.13), color: '#7fb8ff' }), line = new THREE.LineBasicMaterial({ ...glow(0.6), color: '#a9d6ff' });
      const cubes = Array.from({ length: CUBES }, (_, i) => {
        const o = new THREE.Mesh(cube, glass), y = between(14, 78); o.add(new THREE.LineSegments(edges, line)); o.scale.setScalar(between(4, 9));
        o.position.set((i % 2 ? 1 : -1) * between(24, 62), y, between(-90, -30)); o.rotation.set(rnd() * TURN, rnd() * TURN, 0); floor.add(o); return { o, y, speed: between(0.12, 0.35) };
      });
      // The glow of the time: shrink the finished picture, then stretch its bright parts back over the top
      const GLOW_SHRINK = 8, small = document.createElement('canvas'), g = small.getContext('2d')!; let shrunkTo = new THREE.CanvasTexture(small);
      const map = { value: shrunkTo }, over = new THREE.Scene(); over.add(screen('gl_FragColor = vec4(max(texture2D(map, at).rgb - 0.42, 0.0) * 0.55, 0.0);', { map }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
      return {
        drift: (dt: number) => { if (!calm.matches) for (const { o, y, speed } of cubes) { o.rotation.x += dt * speed; o.rotation.y += dt * speed * 1.3; o.position.y = y + 2 * Math.sin(time * speed * 2); } },
        shine: () => {
          const w = Math.ceil(canvas.width / GLOW_SHRINK), h = Math.ceil(canvas.height / GLOW_SHRINK);
          if (small.width !== w || small.height !== h) { small.width = w; small.height = h; g.globalCompositeOperation = 'copy'; shrunkTo.dispose(); shrunkTo = map.value = new THREE.CanvasTexture(small); shrunkTo.generateMipmaps = false; shrunkTo.minFilter = THREE.LinearFilter; }
          g.drawImage(canvas, 0, 0, w, h); shrunkTo.needsUpdate = true;
          renderer.autoClear = false; renderer.render(over, camera); renderer.autoClear = true;
        },
      };
    };
    const ps2 = PS2 ? ps2Stage() : null;
    if (PS2) {
      // How far forward each layer is sorted, in inches, from the skin out. Collars sit well above their own garment, a coat's above a jacket's, and hoods above them all.
      const JACKET = 0.55, JACKET_COLLAR = 0.9, COAT = 0.7, COAT_COLLAR = 1.2, HOOD = 1.6;
      const garments = { tank: 0.05, tee: 0.05, oxford: 0.1, turtleneck: 0.1, crewneck: 0.2, fisherman: 0.2, hoodie: 0.2, suit: 0.25, cardigan: 0.3, quilted: 0.35, fishing: 0.35, scarf: SCARF_NUDGE, blazer: JACKET, trucker: JACKET, chore: JACKET, barn: JACKET, field: JACKET, bomber: JACKET, leather: JACKET, shell: JACKET, fleece: JACKET, puffer: JACKET, rain: JACKET, overcoat: COAT, duster: COAT };
      const collars = { turtleneck: 0.2, crewneck: 0.8, fisherman: 0.8, oxford: 0.6, blazer: JACKET_COLLAR, trucker: JACKET_COLLAR, chore: JACKET_COLLAR, barn: JACKET_COLLAR, field: JACKET_COLLAR, bomber: JACKET_COLLAR, leather: JACKET_COLLAR, shell: JACKET_COLLAR, fleece: JACKET_COLLAR, puffer: JACKET_COLLAR, overcoat: COAT_COLLAR, duster: COAT_COLLAR, hoodie: HOOD, rain: HOOD };
      const LAYERS: [number, Mat[]][] = [
        ...Object.entries(garments).map(([id, by]): [number, Mat[]] => [by, tops[id as keyof typeof tops].cloth.materials]),
        ...Object.entries(collars).map(([id, by]): [number, Mat[]] => [by, [collarSheets[id as keyof typeof collarSheets].mat]]),
        [0.08, [metal, pearlMat]], [0.15, [hairMat]], [0.22, [cordMat]], [0.3, [tieSheet.mat]], [SCARF_NUDGE, [fringeMat]], [0.75, collarButtons.map(b => b.material as Mat)],
        [0.85, [strapMat, ...Object.values(bagSheets).map(b => b.mat)]], // over every garment, under jacket collars
      ];
      for (const [by, mats] of LAYERS) for (const m of mats) { m.defines = { ...m.defines, NUDGE: by.toFixed(2), ...(by === HOOD ? { WRAPS: '0.75' } : {}) }; /* a hood also lies inside the collar: on the far side of the neck it goes between the scarf and the jacket's collar */ m.needsUpdate = true; }
    }
    let aging = false; onAge = () => { aging = true; }; // the slider can move several times a frame, but one repaint is enough
    dress(); applyLook(); resize(); renderer.compile(scene, camera); // get every material ready now rather than the first time it is worn
    document.fonts?.load('20px "Dela Gothic One"').then(() => { lettering = true; if (S.tee !== 'none' && printOf('tee') !== 'none') ageAll(); }, () => {});
    // Boots take about a second to paint, so do it in small steps before anyone asks for them.
    const PAINT_DELAY_MS = 24, PAINT_SLICE_MS = 3, bootSheets = [...BOOTS.flatMap(k => [...upperLeather[k], shaftLeather[k]]), ...loaferLeather];
    /** Uses only the time left over between frames, where the browser can say how much that is. */
    const whenIdle = (work: (ms: number) => void) => { if ('requestIdleCallback' in window) requestIdleCallback(d => work(d.timeRemaining() - 1)); else setTimeout(work, PAINT_DELAY_MS, PAINT_SLICE_MS); };
    const paintAhead = (ms: number) => {
      const next = bootSheets.find(b => b.painted() < b.stages); if (!next) return;
      if (!changing && ms > 1 && next.partly(performance.now() + Math.min(ms, PAINT_FRAME_MS))) next.paintNext();
      whenIdle(paintAhead);
    };
    whenIdle(paintAhead);
    // Slow graphics card: draw fewer pixels. If that doesn't help, something else is slow, so go back to full sharpness and leave it.
    let counted = 0, since = 0, slowBefore = 0, settledRatio = PS2;
    const keepUp = (now: number) => {
      const FRAMES = 90, SLOW_MS = 24, HELPED = 0.85, SOFTER = 0.75, LEAST = 1, ratio = renderer.getPixelRatio();
      if (settledRatio || changing || document.hidden) { counted = 0; return; }
      if (!counted++) { since = now; return; } if (counted <= FRAMES) return;
      const each = (now - since) / FRAMES, set = (r: number) => { renderer.setPixelRatio(r); }; counted = 0;
      if (slowBefore && each > slowBefore * HELPED) { set(Math.min(devicePixelRatio, MAX_PIXEL_RATIO)); settledRatio = true; return; }
      if (each < SLOW_MS || ratio <= LEAST) { slowBefore = 0; return; }
      slowBefore = each; set(Math.max(LEAST, ratio * SOFTER));
    };
    const MAX_STEP = 0.033; // keeps springs steady after a slow frame or a hidden tab
    let last = performance.now();
    renderer.setAnimationLoop(now => {
      const dt = clamp((now - last) / 1000, 0, MAX_STEP); last = now;
      if (changing) changeClothes(); else if (aging) { aging = false; paintFades(S.fabric, fit(S.cut, S.shoe)); showFades(); ageAll(); if (S.shirt !== 'none' && creased() !== shownCreases) onWear(); }
      keepUp(now);
      step(dt);
      simulate(dt);
      // If wrinkles take too long on this device, go back to the ready-made folds so everything keeps up.
      if (S.live && garments.some(g => g.tooSlow())) { S.live = false; paint(); }
      canvas.dataset.wrinkleMs = garments.map(g => g.ms.toFixed(1)).join(' ');
      if (frame.some((v, i) => Math.abs(v - frameGoal[i]) > 0.01)) { frame = calm.matches ? frameGoal : frame.map((v, i) => lerp(v, frameGoal[i], Math.min(1, dt * 7))); resize(); }
      ps2?.drift(dt);
      if (S.dark) drawSilhouette(); else renderer.render(scene, camera);
      ps2?.shine();
    });
  };

  $('bar').addEventListener('click', e => {
    const d = (e.target as Element).closest('button')?.dataset;
    if (!d) return;
    if ('dark' in d) { S.dark = !S.dark; onLook(); paint(); }
    if ('live' in d) { S.live = !S.live; onLook(); paint(); }
    if ('close' in d) { S.close = !S.close; onLook(); paint(); }
  });

  // ---------- Start, restoring choices if the page was just republished ----------
  const start = (saved: Partial<State>) => {
    if ((saved.shirt as string) === 'tee') Object.assign(saved, { tee: 'tee', shirt: 'none' });
    if (saved.shoe && saved.sockless === undefined) saved.sockless = saved.shoe === 'loafer';
    Object.assign(S, saved); if (S.preset in PRESETS) S.cut = { ...PRESETS[S.preset], ...legsOf(S.cut) }; // an untouched cut follows its current measurements
    if ((S.tab as string) === 'belt') S.tab = 'pants'; if (S.belt !== 'none' && !(S.belt in STYLES.belt)) S.belt = 'strap'; if (!(S.fabric in FABRICS)) S.fabric = 'raw'; S.close = S.close === true; // choices saved by an older version of the page
    paint();
    try { startScene(); } catch (err) { console.error(err); $('fail').hidden = false; }
  };
  interface Hot { data?: Partial<State>; ready?: (f: (d: Partial<State>) => void) => void; snapshot?: (f: () => State) => void }
  const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
  hot?.snapshot?.(() => S);
  if (hot?.ready) hot.ready(d => start(d ?? {})); else start(hot?.data ?? {});
}

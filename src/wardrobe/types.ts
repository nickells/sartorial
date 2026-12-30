// What he can wear, and everything chosen on the page.
export type Measure = 'rise' | 'thigh' | 'knee' | 'hem' | 'inseam';
export type Cut = Record<Measure, number> & { cuffed?: boolean; /** Cut off around the knee, at the shorts inseam in inches. */ short?: boolean; shorts?: number; /** Drawn in with a cord at the ankle. Cargo pants only. */ cinched?: boolean };
export type FabricId = 'raw' | 'washed' | 'chino' | 'wool' | 'corduroy' | 'cargo' | 'gym';
export type BootId = 'boot' | 'chelsea' | 'snow';
export type LeatherShoeId = BootId | 'loafer';
export type ShoeId = 'sneaker' | 'runner' | LeatherShoeId;
type BeltId = 'none' | 'strap' | 'web';
export type TeeId = 'none' | 'tee' | 'tank';
export type ShirtId = 'none' | 'oxford';
/** How the button-down is worn. Open, it hangs loose and shows the T-shirt. */
type FrontId = 'buttoned' | 'one' | 'two' | /** Open over a T-shirt with only the bottom button done up, and tucked in all round. */ 'ralph' | 'open';
export type MidId = 'none' | 'cardigan' | 'crewneck' | 'fisherman' | 'turtleneck' | 'hoodie';
export type OuterId = 'none' | 'blazer' | 'trucker' | 'chore' | 'barn' | 'field' | 'bomber' | 'leather' | 'shearling' | 'shell' | 'fleece' | 'puffer' | 'rain';
export type VestId = 'none' | 'quilted' | 'suit' | 'fishing';
export type CoatId = 'none' | 'overcoat' | 'duster' | 'parka' | 'mackinaw';
type BagId = 'none' | 'crossbody' | 'sling' | 'messenger' | 'tote' | 'backpack' | 'briefcase' | 'umbrella';
export type GlassesId = 'none' | 'round' | 'shades' | 'club' | 'aviator' | 'wrap';
export type LensId = 'clear' | 'dark' | 'green' | 'brown' | 'yellow' | 'rose' | 'blue' | 'mirror' | 'fire';
export type ChainId = 'none' | 'links' | 'pearls';
type ScarfId = 'none' | 'scarf' | 'tie';
export type HatId = 'none' | 'beanie' | 'cap' | 'fedora' | 'openroad' | 'widebrim' | 'cowboy' | 'bucket';
export type WatchId = 'none' | 'dress' | 'diver' | 'digital';
export type TopId = 'tucked' | 'cropped' | 'regular' | 'long';
export type TabId = 'hat' | 'tee' | 'shirt' | 'mid' | 'vest' | 'outer' | 'coat' | 'scarf' | 'pants' | 'shoe' | 'bag' | 'glasses' | 'chain' | 'watch';
/** Everything he can wear. The belt has no tab of its own: it is part of the pants. */
export type PieceId = TabId | 'belt';
export type FitId = 'slim' | 'regular' | 'boxy';
/** Choices made for one piece. Anything left out uses that piece's first option. */
export type PrintId = 'none' | 'stripe' | 'ringer' | 'pocket' | 'sun' | 'words' | 'daisy' | 'varsity' | 'mushroom' | 'wave';
export type CollarId = 'down' | 'camp';
export type SleevesId = 'long' | 'cuffed' | 'short';
/** How a scarf is worn: looped once with its ends hanging, wound up snug under the chin with its ends tucked in, hung round the neck without a loop, or crossed at the throat and tucked into the collar. */
export type WrapId = 'loose' | 'bundled' | 'draped' | 'tucked';
export interface Look { color?: string; fit?: FitId; material?: string; top?: TopId; print?: PrintId; collar?: CollarId; sleeves?: SleevesId; wrap?: WrapId }
/** A name for a random guy, and a line about him. */
export interface State { cut: Cut; preset: string; fabric: FabricId; shoe: ShoeId; belt: BeltId; tee: TeeId; shirt: ShirtId; front: FrontId; /** Whether jackets are done up. Shared, so it carries over from one jacket to the next. */ jacketShut: boolean; /** The same for vests, so a buttoned vest can go under an open jacket. */ vestShut: boolean; /** Whether a cardigan is worn open. */ knitOpen: boolean; mid: MidId; vest: VestId; outer: OuterId; coat: CoatId; scarf: ScarfId; hat: HatId; bag: BagId; glasses: GlassesId; chain: ChainId; watch: WatchId; dark: boolean; live: boolean; close: boolean; tab: TabId;
  /** What to put back on when a piece is switched on again. */
  last: Partial<Record<PieceId, string>>; looks: Record<string, Look>; wear: number; pinned: Cut | null; /** The ready-made outfit he has on, until something is changed by hand. */ outfit: string; /** How the randomizer chose its colors. */ scheme: string; /** Bare ankles. Loafers start this way. */ sockless: boolean }
export interface Fabric { name: string; color: string; stitch: string; rough: number; drape: number; crinkle: number;
  /** Depth of set-in creases, how much the colour fades with wear, and how strongly cloth resists folding. */
  crease: number; fade: number; stiff: number; pleats?: boolean; /** Has a big flap pocket on each thigh. */ pockets?: boolean; /** Pull-on shorts: elastic waist and drawstring, no fly, belt loops or back pockets. */ gym?: boolean }

/**
 * Hero types for Mage Knight
 *
 * HeroId is a string literal type representing the hero identifiers.
 * This is defined in shared (not core) so it can be imported by the client
 * for the setup screen without creating a core → client dependency.
 */

import {
  EXPANSION_KRANG,
  EXPANSION_LOST_LEGION,
  EXPANSION_SHADES_OF_TEZLA,
  type ExpansionId,
} from "./scenarios.js";

// Base game heroes
export const HERO_ARYTHEA = "arythea" as const;
export const HERO_TOVAK = "tovak" as const;
export const HERO_GOLDYX = "goldyx" as const;
export const HERO_NOROWAS = "norowas" as const;

// Lost Legion expansion hero
export const HERO_WOLFHAWK = "wolfhawk" as const;

// Krang expansion hero
export const HERO_KRANG = "krang" as const;

// Shades of Tezla expansion hero
export const HERO_BRAEVALAR = "braevalar" as const;

/** String literal type for hero identifiers */
export type HeroId =
  | typeof HERO_ARYTHEA
  | typeof HERO_TOVAK
  | typeof HERO_GOLDYX
  | typeof HERO_NOROWAS
  | typeof HERO_WOLFHAWK
  | typeof HERO_KRANG
  | typeof HERO_BRAEVALAR;

/** Array of base game heroes (always available) */
export const BASE_HEROES: readonly HeroId[] = [
  HERO_ARYTHEA,
  HERO_TOVAK,
  HERO_GOLDYX,
  HERO_NOROWAS,
] as const;

/** Array of Lost Legion expansion heroes */
export const LOST_LEGION_HEROES: readonly HeroId[] = [
  HERO_WOLFHAWK,
] as const;

/** Array of Krang expansion heroes */
export const KRANG_HEROES: readonly HeroId[] = [
  HERO_KRANG,
] as const;

/** Array of Shades of Tezla expansion heroes */
export const SHADES_OF_TEZLA_HEROES: readonly HeroId[] = [
  HERO_BRAEVALAR,
] as const;

/** All heroes (base + all expansions) */
export const ALL_HEROES: readonly HeroId[] = [
  ...BASE_HEROES,
  ...LOST_LEGION_HEROES,
  ...KRANG_HEROES,
  ...SHADES_OF_TEZLA_HEROES,
] as const;

/** Expansion required for each hero, or null for base-game heroes. */
export const HERO_EXPANSION: Record<HeroId, ExpansionId | null> = {
  [HERO_ARYTHEA]: null,
  [HERO_TOVAK]: null,
  [HERO_GOLDYX]: null,
  [HERO_NOROWAS]: null,
  [HERO_WOLFHAWK]: EXPANSION_LOST_LEGION,
  [HERO_KRANG]: EXPANSION_KRANG,
  [HERO_BRAEVALAR]: EXPANSION_SHADES_OF_TEZLA,
};

/** Return the expansion required for a hero, or null for base-game heroes. */
export function getHeroExpansion(heroId: HeroId): ExpansionId | null {
  return HERO_EXPANSION[heroId];
}

/** Return whether a hero is available when the given expansions are enabled. */
export function isHeroAvailable(
  heroId: HeroId,
  enabledExpansions: readonly ExpansionId[]
): boolean {
  const required = HERO_EXPANSION[heroId];
  return required === null || enabledExpansions.includes(required);
}

/** Return all heroes available when the given expansions are enabled. */
export function getAvailableHeroes(
  enabledExpansions: readonly ExpansionId[]
): readonly HeroId[] {
  return ALL_HEROES.filter((heroId) => isHeroAvailable(heroId, enabledExpansions));
}

/** Display names for heroes (for UI) */
export const HERO_NAMES: Record<HeroId, string> = {
  [HERO_ARYTHEA]: "艾丽丝娅",
  [HERO_TOVAK]: "托瓦克",
  [HERO_GOLDYX]: "戈尔迪克斯",
  [HERO_NOROWAS]: "诺罗瓦斯",
  [HERO_WOLFHAWK]: "狼鹰",
  [HERO_KRANG]: "克兰",
  [HERO_BRAEVALAR]: "布雷瓦拉",
};

/** Flavor/lore text for hero detail surfaces. */
export interface HeroLore {
  title: string;
  flavorText: string;
}

export const HERO_LORE = {
  [HERO_ARYTHEA]: {
    title: "艾丽丝娅，血腥狂信者",
    flavorText:
      "大崩裂的起源笼罩在迷雾之中，人们压低嗓音交换着意味深长的眼神，窃窃私语：是血腥狂信者制造了那场浩劫，随之而来的混乱也由他们引发。有证据表明，狂信者终于在唤醒黑暗之神阿玛拉的古老追求中得逞——阿玛拉则以将神威倾泻于这片土地回报追随者。被认为是最强大的已知法师骑士，艾丽丝娅从混乱中崛起，比以往任何时候都更强大；她踏上了传播阿玛拉血腥教义的征途，以钉跟之靴碾碎脚下的敌人。在她的领导下，血腥狂信者挣脱了暗色十字军中旧主的束缚，自成一股力量——为众人所畏，为所有人所敬。无人知晓艾丽丝娅下一次会向何处出手，但有一件事是确定的：血腥之神阿玛拉已指示她参与虚空议会的计划，并将为她的征服与教义的扩散而欣喜。",
  },
  [HERO_TOVAK]: {
    title: "托瓦克，灭龙者，第九环教团首领",
    flavorText:
      "第九环教团所剩的最强存在，灭龙者托瓦克与其说是这个新生派系的领袖，不如说是一股令人敬畏并愿追随的自然之力。第九环教团最初为其他派系卖刀效力，但在灭龙者托瓦克的铁腕之下，他们已成为自成一体的力量。这片土地上根基更深的各派系，也无疑开始留意教团的动向。构成第九环教团的法师裔民仅凭对其他派系自命尊贵的共同鄙夷而勉强维系在一起，而灭龙者托瓦克所求，正是彻底击溃其他派系及其称霸的野心。在教团前后两任首领突然身亡之后，灭龙者托瓦克接受了自己作为教团事业牧羊人的新角色，不眠不休，直到所有法师裔民都能自行决定自己的道路。虚空议会当前的计划是征服压迫他族人民的土地——这对他而言正中下怀。",
  },
  [HERO_GOLDYX]: {
    title: "戈尔迪克斯，龙裔之最",
    flavorText:
      "From the day they are hatched until the day they are killed, Draconum seek only two things; combat and evolution. As they wander the land, Draconum look for worthy opponents strong enough to challenge their brutally honed martial abilities with only one goal in mind; personal augmentation. Draconum have never been closely tied to any one faction and since The Breaking they are even more likely to distrust others, even their own kind. After undergoing the \"Surge\", the most powerful of Draconum evolutions, Goldyx has arisen as the mightiest of his kind. He seeks personal wealth and power and The Council of the Void has promised both beyond anything he had previously dreamed of. That his own brethren may get in his way in his current assignment only makes him more interested in the riches that lie ahead and the foes that are worthy of his attentions.",
  },
  [HERO_NOROWAS]: {
    title: "诺罗瓦斯，精灵领主之最",
    flavorText:
      "如同所有伟大的精灵战士，诺罗瓦斯花费数百年精通法术与剑术两方面的战斗艺术。大崩裂之前，诺罗瓦斯以自己的影响力与精灵自由军换取在高等精灵议会中的席位——那是一个不惜一切手段要以自己的秩序理念整顿王国的组织。诺罗瓦斯完全接受这些理念，也不屑于为达成目标而回避使用毁灭性的战术。他近期与虚空议会的接触，更坚定了他此刻正是行动之时的决心，而虚空议会也为他提供了所需的手段：就此出征，不留情面、不带犹豫地终结他在这片土地上所见的一切混乱。",
  },
  [HERO_WOLFHAWK]: {
    title: "狼鹰",
    flavorText:
      "狼鹰自幼成为孤儿，由卡伊努斯山森林中最强的女战士抚养长大。她展现出非凡的剑术天赋，年轻时便加入科雷拉女王的军队。她在涅法鲁斯山战役中的英勇事迹引起了注意，很快被提拔为科雷拉的贴身卫队。此后数年，狼鹰成为女王最亲近、最受信任的伙伴之一。后来狼鹰向神秘的索洛纳维宣誓效忠，据说这是女王本人的命令。不管缘由为何，狼鹰开始在夜色掩护下独自执行秘密任务，一走就是数月，有时甚至数年。大崩裂期间她失踪时无人追问，也是情理之中——人们认定她死在了某次危险的旅途中。但如今，她已作为法师骑士归来，比以往更致命、更迅捷，剑锋劈开任何挡路者。是什么让最忠诚的仆从背弃女王、抛下对索洛纳维的誓约？我们只能猜测；狼鹰依旧如往，沉默、专注而孤独。",
  },
  [HERO_KRANG]: {
    title: "克兰",
    flavorText:
      "Krang remembers little about the time before the breaking. Only flashes of memories, images, words here and there, and feelings of confusion and pain. There was the time he was a chaos shaman; the memory of the magestone dust entering his lungs still lingered. There were the words of the council of the void imploring him to give up those ways. Individually, the words were forgotten but collectively the argument was convincing, wasn't it? The painful memories of his purging certainly remain. He was fortunate however, as otherwise the breaking would have destroyed him. Very fortunate. In the years that followed, he was taught other magics by the best the council had to offer. The most was made of his powerful Orcish frame as his blunt but effective martial skills were perfected. Now he has been sent forth to bring order to the lands of the Atlantean Empire. He has turned his back on his Orcish brethren. His true nature has been disguised from locals with help from the council, masters of deceit and trickery. For the first time in years, he has a certainty within him. This he is sure about. This he can do.",
  },
  [HERO_BRAEVALAR]: {
    title: "布雷瓦拉",
    flavorText:
      "布雷瓦拉曾是风暴德鲁伊，属于元素论者派系——这个派系的动机，既来自对那些蹂躏大地之人的愤怒，也来自保护土地的渴望。因元素论者不愿主动出击，布雷瓦拉深感幻灭，开始寻找另一条路。某夜，森林深处的黑暗中有声音对他说话，宣告他的寻找就此终结。那声音告诉他，对于那些意志坚定、不惜一切代价击败敌人的人，确实还有另一条路——虚空议会的道路。尽管训练艰苦，布雷瓦拉始终不曾动摇。他的机敏、对如何运用周遭地形的了解都是极大的资本，他对自然界的掌控力亦然。然而在某个时刻，他失去了对保护自然之重要性的认知，如今他的动机变得……并不清晰。他服务于议会。",
  },
} as const satisfies Record<HeroId, HeroLore>;

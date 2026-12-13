import type { SoundEvent } from "../../utils/audioManager";
import type { TrackCategory, LayerType } from "../../utils/ambientMusicManager";

export const SOUND_EVENT_LABELS: Record<SoundEvent, string> = {
  cardHover: "卡牌悬停",
  cardDeal: "发牌",
  cardPlay: "出牌",
};

export const CATEGORY_LABELS: Record<TrackCategory, string> = {
  pad: "Pads",
  strings: "弦乐",
  piano: "钢琴",
  guitar: "吉他",
  mallets: "木槌",
  nature: "自然",
};

export const LAYER_LABELS: Record<LayerType, string> = {
  music: "音乐",
  nature: "自然",
};

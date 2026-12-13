/**
 * Landing screen for Mage Knight: Solo Game, Create Game (online), Join Game,
 * and Local Hotseat, listed beside the castle from the game's own day board.
 */

import { MenuScene } from "./MenuScene";

interface MainMenuProps {
  readonly onSelectSolo: () => void;
  readonly onSelectCreate: () => void;
  readonly onSelectJoin: () => void;
  readonly onSelectHotseat: () => void;
}

export function MainMenu({
  onSelectSolo,
  onSelectCreate,
  onSelectJoin,
  onSelectHotseat,
}: MainMenuProps) {
  const choices = [
    {
      title: "单人游戏",
      description: "独自对战 Dummy 玩家。",
      onSelect: onSelectSolo,
    },
    {
      title: "创建房间",
      description: "为 2–4 名玩家开一个在线房间。",
      onSelect: onSelectCreate,
    },
    {
      title: "加入房间",
      description: "输入房间码或粘贴邀请链接。",
      onSelect: onSelectJoin,
    },
    {
      title: "本地热座",
      description: "2–4 人在同一设备上轮流玩。",
      onSelect: onSelectHotseat,
    },
  ];

  return (
    <MenuScene title="魔法骑士">
      <ul className="setup-menu__choices" aria-label="游戏模式">
        {choices.map(({ title, description, onSelect }) => (
          <li key={title}>
            <button type="button" className="setup-menu__choice" onClick={onSelect}>
              <span className="setup-menu__choice-title">{title}</span>
              <span className="setup-menu__choice-desc">{description}</span>
            </button>
          </li>
        ))}
      </ul>
    </MenuScene>
  );
}

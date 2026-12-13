import { HERO_NAMES, type HeroId } from "@mage-knight/shared";
import "./HotseatPassScreen.css";

interface HotseatPassScreenProps {
  readonly playerId: string;
  readonly hero?: HeroId;
  readonly onContinue: () => void;
}

export function HotseatPassScreen({
  playerId,
  hero,
  onContinue,
}: HotseatPassScreenProps) {
  const heroName = hero ? HERO_NAMES[hero] : "Next player";
  const seatLabel = playerId.replace("_", " ");

  return (
    <div className="hotseat-pass" role="dialog" aria-modal="true" aria-labelledby="hotseat-pass-title">
      <div className="hotseat-pass__panel">
        <p className="hotseat-pass__eyebrow">热座交接</p>
        <h2 id="hotseat-pass-title" className="hotseat-pass__title">
          交给 {heroName}
        </h2>
        <p className="hotseat-pass__copy">
          私有手牌在下一位玩家就绪前保持盖住。
        </p>
        <div className="hotseat-pass__seat" aria-label={`当前座位 ${seatLabel}`}>
          {seatLabel}
        </div>
        <button type="button" className="hotseat-pass__button" onClick={onContinue} autoFocus>
          亮出回合
        </button>
      </div>
    </div>
  );
}

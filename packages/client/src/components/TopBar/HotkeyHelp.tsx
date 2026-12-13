/**
 * HotkeyHelp - Modal overlay showing keyboard shortcuts
 */

import { useEffect } from "react";
import "./HotkeyHelp.css";

interface HotkeyHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HotkeyHelp({ isOpen, onClose }: HotkeyHelpProps) {
  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="hotkey-help__overlay" onClick={onClose}>
      <div className="hotkey-help__modal" onClick={(e) => e.stopPropagation()}>
        <div className="hotkey-help__header">
          <h2 className="hotkey-help__title">键盘快捷键</h2>
          <button className="hotkey-help__close" onClick={onClose}>
            &times;
          </button>
        </div>

        <div className="hotkey-help__content">
          <section className="hotkey-help__section">
            <h3 className="hotkey-help__section-title">视图模式</h3>
            <div className="hotkey-help__grid">
              <div className="hotkey-help__key">1</div>
              <div className="hotkey-help__desc">专注视图（大手牌）</div>
              <div className="hotkey-help__key">2</div>
              <div className="hotkey-help__desc">备战视图（偷看手牌）</div>
              <div className="hotkey-help__key">3</div>
              <div className="hotkey-help__desc">地图视图（完整地图，隐藏手牌）</div>
              <div className="hotkey-help__key">4</div>
              <div className="hotkey-help__desc">报价视图（单位、法术、进阶行动）</div>
            </div>
          </section>

          <section className="hotkey-help__section">
            <h3 className="hotkey-help__section-title">手牌轮盘</h3>
            <div className="hotkey-help__grid">
              <div className="hotkey-help__key">Q</div>
              <div className="hotkey-help__desc">战术面板</div>
              <div className="hotkey-help__key">W</div>
              <div className="hotkey-help__desc">卡牌面板</div>
              <div className="hotkey-help__key">E</div>
              <div className="hotkey-help__desc">单位面板</div>
            </div>
          </section>

          <section className="hotkey-help__section">
            <h3 className="hotkey-help__section-title">报价轮盘</h3>
            <div className="hotkey-help__grid">
              <div className="hotkey-help__key">Q</div>
              <div className="hotkey-help__desc">单位报价</div>
              <div className="hotkey-help__key">W</div>
              <div className="hotkey-help__desc">法术报价</div>
              <div className="hotkey-help__key">E</div>
              <div className="hotkey-help__desc">进阶行动报价</div>
            </div>
          </section>

          <section className="hotkey-help__section">
            <h3 className="hotkey-help__section-title">视角</h3>
            <div className="hotkey-help__grid">
              <div className="hotkey-help__key">方向键</div>
              <div className="hotkey-help__desc">平移视角</div>
              <div className="hotkey-help__key">滚动</div>
              <div className="hotkey-help__desc">缩放</div>
              <div className="hotkey-help__key">右键拖拽</div>
              <div className="hotkey-help__desc">平移视角</div>
            </div>
          </section>

          <section className="hotkey-help__section">
            <h3 className="hotkey-help__section-title">操作</h3>
            <div className="hotkey-help__grid">
              <div className="hotkey-help__key">Ctrl+Z</div>
              <div className="hotkey-help__desc">撤销上一步</div>
              <div className="hotkey-help__key">Esc</div>
              <div className="hotkey-help__desc">关闭菜单/对话框</div>
            </div>
          </section>
        </div>

        <div className="hotkey-help__footer">
          Press <span className="hotkey-help__key hotkey-help__key--inline">Esc</span> or click outside to close
        </div>
      </div>
    </div>
  );
}

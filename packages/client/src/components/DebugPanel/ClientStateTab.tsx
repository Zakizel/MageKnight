import { useMemo, useState } from "react";
import { useGame } from "../../hooks/useGame";
import { useReplay } from "../../hooks/useReplay";
import { SESSION_MODE_ONLINE } from "../../rust";
import { writeToClipboard } from "../../utils/clipboard";
import { DebugFeedbackBanner } from "./DebugFeedbackBanner";
import {
  buildDebugReport,
  describeDebugLegalAction,
  formatClipboardFeedback,
  type DebugFeedbackState,
  type FormattedDebugAction,
} from "./debugReport";

interface GroupedActionItem {
  readonly index: number;
  readonly formatted: FormattedDebugAction;
}

export function ClientStateTab() {
  const {
    state,
    legalActions,
    events,
    actionLog,
    epoch,
    myPlayerId,
    sessionMode,
    connectionStatus,
    scenarioId,
    launchMode,
    seed,
  } = useGame();
  const replay = useReplay();
  const [actionFilter, setActionFilter] = useState("");
  const [feedback, setFeedback] = useState<DebugFeedbackState | null>(null);

  const viewerPlayerId = state?.viewerPlayerId ?? null;
  const totalRounds = state?.totalRounds;

  const activePlayer = useMemo(() => {
    if (!state) return undefined;
    const targetId = viewerPlayerId ?? myPlayerId;
    return (
      state.players.find((p) => p.id === targetId) ??
      state.players.find((p) => p.id === state.currentPlayerId) ??
      state.players[0]
    );
  }, [state, myPlayerId, viewerPlayerId]);

  const { groupedActions, filteredCount } = useMemo(() => {
    const query = actionFilter.trim().toLowerCase();
    const groups = new Map<string, GroupedActionItem[]>();
    let matched = 0;

    for (let i = 0; i < legalActions.length; i++) {
      const entry = legalActions[i];
      const formatted = describeDebugLegalAction(entry);
      if (query.length > 0) {
        const haystack = [
          formatted.variant,
          formatted.label,
          formatted.rawData ? JSON.stringify(formatted.rawData) : "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          continue;
        }
      }
      matched++;
      const existing = groups.get(formatted.variant);
      const item: GroupedActionItem = { index: i, formatted };
      if (existing) {
        existing.push(item);
      } else {
        groups.set(formatted.variant, [item]);
      }
    }

    return { groupedActions: groups, filteredCount: matched };
  }, [legalActions, actionFilter]);

  if (!state) {
    return null;
  }

  const createReport = () =>
    buildDebugReport({
      state,
      legalActions,
      events,
      actionLog,
      epoch,
      myPlayerId,
      sessionMode,
      connectionStatus,
      scenarioId,
      launchMode,
      seed,
      replay,
    });

  const handleCopyBugReport = async () => {
    const json = JSON.stringify(createReport(), null, 2);
    const result = await writeToClipboard(json);
    setFeedback(
      formatClipboardFeedback(
        result,
        "错误报告 JSON 已复制到剪贴板。",
        "请改用「下载 JSON」或「输出到控制台」。"
      )
    );
  };

  const handleDownloadReport = () => {
    const formatted = JSON.stringify(createReport(), null, 2);
    const blob = new Blob([formatted], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mage-knight-debug-report-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback({ isError: false, message: "已下载 DebugReportV1 JSON。" });
  };

  const handleLogToConsole = () => {
    const report = createReport();
    console.log("=== DEBUG REPORT ===", report);
    console.log("=== RUST CLIENT STATE ===", state);
    console.log("=== LEGAL ACTIONS ===", legalActions);
    console.log("=== EPOCH ===", epoch);
    setFeedback({
      isError: false,
      message: "已把 DebugReportV1、state、legalActions 和 epoch 输出到控制台。",
    });
  };

  const pending = activePlayer?.pending ?? null;
  const pendingSummary = pending
    ? `${pending.kind}${pending.phase ? ` (${pending.phase})` : ""}: ${pending.label}${
        pending.options.length > 0 ? ` [${pending.options.length} opts]` : ""
      }`
    : "None";

  const combat = state.combat;
  const combatSummary = combat
    ? `${combat.phase} (${combat.enemies.length} enemy, ${combat.woundsThisCombat} wounds${
        combat.isAtFortifiedSite ? ", fortified" : ""
      })`
    : "None";

  const seedLabel =
    seed !== null
      ? String(seed)
      : sessionMode === SESSION_MODE_ONLINE
        ? "已隐去（联机）"
        : "Unavailable";

  const roundLabel =
    totalRounds != null
      ? `${state.round} / ${totalRounds}`
      : String(state.round);

  return (
    <div className="debug-panel__client-state">
      <section className="debug-panel__section">
        <h4>Rust 状态摘要</h4>
        <dl className="debug-panel__summary-grid">
          <dt>模式</dt>
          <dd>
            {sessionMode}
            {launchMode && launchMode !== sessionMode ? ` (${launchMode})` : ""}
          </dd>

          <dt>{replay ? "回放帧" : "连接"}</dt>
          <dd>
            {replay
              ? `${replay.frameIndex + 1} / ${replay.totalFrames} (${replay.runMetadata.outcome})`
              : (connectionStatus ?? "N/A")}
          </dd>

          <dt>纪元</dt>
          <dd data-testid="debug-epoch">{epoch}</dd>

          <dt>轮次</dt>
          <dd data-testid="debug-round">{roundLabel}</dd>

          <dt>阶段</dt>
          <dd data-testid="debug-phase">
            {state.phase} / {state.roundPhase} / {state.timeOfDay}
          </dd>

          <dt>当前玩家</dt>
          <dd data-testid="debug-current-player">{state.currentPlayerId}</dd>

          <dt>我的玩家</dt>
          <dd>
            {myPlayerId}
            {viewerPlayerId && viewerPlayerId !== myPlayerId ? ` (viewer: ${viewerPlayerId})` : ""}
          </dd>

          <dt>种子</dt>
          <dd data-testid="debug-seed">{seedLabel}</dd>

          {scenarioId && (
            <>
              <dt>剧本</dt>
              <dd data-testid="debug-scenario">{scenarioId}</dd>
            </>
          )}

          <dt>待处理</dt>
          <dd data-testid="debug-pending">{pendingSummary}</dd>

          <dt>战斗</dt>
          <dd data-testid="debug-combat">{combatSummary}</dd>
        </dl>
      </section>

      <section className="debug-panel__section">
        <h4>诊断导出</h4>
        <div className="debug-panel__row">
          <button
            type="button"
            onClick={() => {
              void handleCopyBugReport();
            }}
            title="复制 DebugReportV1 JSON 到剪贴板"
          >
            复制错误报告
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            title="下载 DebugReportV1 JSON 快照"
          >
            下载 JSON
          </button>
          <button
            type="button"
            onClick={handleLogToConsole}
            title = "将 Rust 状态、legalActions 和 epoch 输出到浏览器控制台"
          >
            Log to Console
          </button>
        </div>
        <DebugFeedbackBanner feedback={feedback} testId="bug-report-feedback" />
      </section>

      <section className="debug-panel__section">
        <h4>
          Legal Actions (
          {actionFilter.trim() ? `${filteredCount} / ${legalActions.length}` : legalActions.length})
        </h4>
        <div className="debug-panel__row">
          <input
            type="search"
            className="debug-panel__filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="过滤合法行动……"
            aria-label="过滤合法行动"
          />
        </div>

        <div className="debug-panel__actions-list" data-testid="debug-legal-actions">
          {legalActions.length === 0 ? (
            <div className="debug-panel__empty">没有可用的合法行动。</div>
          ) : filteredCount === 0 ? (
            <div className="debug-panel__empty">无匹配的合法行动。</div>
          ) : (
            Array.from(groupedActions.entries()).map(([variant, items]) => (
              <div key={variant} className="debug-panel__action-group">
                <div className="debug-panel__action-group-header">
                  <span>{variant}</span>
                  <span className="debug-panel__badge">{items.length}</span>
                </div>
                {items.map(({ index, formatted }) => (
                  <div key={index} className="debug-panel__action-item">
                    <div className="debug-panel__action-main">
                      <span className="debug-panel__action-index">#{index}</span>
                      <span className="debug-panel__action-label">{formatted.label}</span>
                      {!formatted.isWire && (
                        <span className="debug-panel__badge debug-panel__badge--replay">
                          Display-only (replay)
                        </span>
                      )}
                    </div>
                    {formatted.rawData && Object.keys(formatted.rawData).length > 0 && (
                      <code className="debug-panel__action-data">
                        {JSON.stringify(formatted.rawData)}
                      </code>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

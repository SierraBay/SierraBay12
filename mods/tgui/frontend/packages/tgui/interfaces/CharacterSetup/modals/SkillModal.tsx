import { useEffect, useMemo, useRef, useState } from 'react';
import { classes } from 'tgui-core/react';

import { useBackend } from '../../../backend';
import { CsButton } from '../components/Common';
import {
  getLevelName,
  localizeCategory,
  parseSkillLevelDesc,
} from '../skillUtils';
import type {
  CharacterSetupData,
  SkillButton,
  SkillModalData,
  SkillRow,
} from '../types';
import { OverlayModal } from './OverlayModal';

const MAX_COLUMNS = 5;
const MAX_TOOLTIP_EFFECTS = 4;

type HoverPreview = {
  skillRef: string;
  targetLevel: number;
  direction: 'buy' | 'refund';
  delta: number; // positive = spent, negative = refunded
  cascadedRefs: string[];
  cascadedNames: string[];
};

const computeHoverPreview = (
  row: SkillRow,
  btn: SkillButton,
  allRows: SkillRow[],
): HoverPreview | null => {
  if (!btn.clickable || btn.level === row.currentLevel) {
    return null;
  }

  const direction: 'buy' | 'refund' =
    btn.level > row.currentLevel ? 'buy' : 'refund';
  let delta = btn.pathDelta;
  const cascadedRefs: string[] = [];
  const cascadedNames: string[] = [];

  if (direction === 'refund') {
    const newLevels = new Map<string, number>();
    for (const r of allRows) {
      newLevels.set(r.ref, r.ref === row.ref ? btn.level : r.currentLevel);
    }

    let changed = true;
    while (changed) {
      changed = false;
      for (const candidate of allRows) {
        if (
          candidate.ref === row.ref ||
          cascadedRefs.includes(candidate.ref) ||
          !candidate.prereqs?.length
        ) {
          continue;
        }
        const stillMet = candidate.prereqs.every(
          (req) => (newLevels.get(req.ref) ?? 0) >= req.level,
        );
        if (!stillMet && candidate.spent > 0) {
          cascadedRefs.push(candidate.ref);
          cascadedNames.push(candidate.name);
          delta -= candidate.spent;
          newLevels.set(candidate.ref, candidate.minLevel);
          changed = true;
        }
      }
    }
  }

  return {
    skillRef: row.ref,
    targetLevel: btn.level,
    direction,
    delta,
    cascadedRefs,
    cascadedNames,
  };
};

const truncateText = (text: string, maxLen: number) =>
  text.length > maxLen ? `${text.slice(0, maxLen - 1).trimEnd()}…` : text;

const buildButtonTooltip = (
  row: SkillRow,
  btn: SkillButton,
  pointsRemaining: number,
  preview: HoverPreview | null,
) => {
  const lines: string[] = [`${btn.label} (${btn.cost})`];
  let blocked = false;

  if (btn.state === 'below_min') {
    blocked = true;
    lines.push(
      `Старт профессии: ${getLevelName(row, row.minLevel)}`,
    );
  } else if (btn.state === 'prereq_locked') {
    blocked = true;
    const missing = row.prereqs
      .filter((p) => !p.met)
      .map((p) => `${p.name} (${p.levelName})`);
    lines.push(
      missing.length > 0
        ? `Требуется: ${missing.join(', ')}`
        : 'Требование не выполнено',
    );
  } else if (btn.state === 'role_locked') {
    blocked = true;
    lines.push(
      `Потолок профессии: ${getLevelName(row, row.maxLevel)}`,
    );
  } else if (btn.state === 'too_expensive') {
    blocked = true;
    lines.push(
      `Недостаточно очков: нужно ${btn.pathDelta}, осталось ${pointsRemaining}`,
    );
  } else if (btn.state === 'current') {
    lines.push(
      btn.isMin && row.minLevel > 1
        ? 'Текущий уровень (старт профессии)'
        : 'Текущий уровень',
    );
  }

  if (!blocked) {
    const levelDesc = row.levelDescs.find((ld) => ld.level === btn.level);
    if (levelDesc?.desc) {
      const parsed = parseSkillLevelDesc(levelDesc.desc);
      if (parsed.effects.length > 0) {
        const shown = parsed.effects.slice(0, MAX_TOOLTIP_EFFECTS);
        for (const ef of shown) {
          const text = ef.label ? `${ef.label} ${ef.text}` : ef.text;
          lines.push(`— ${truncateText(text, 120)}`);
        }
        if (parsed.effects.length > MAX_TOOLTIP_EFFECTS) {
          lines.push(`Ещё эффектов: ${parsed.effects.length - MAX_TOOLTIP_EFFECTS}`);
        }
      } else if (parsed.flavor.length > 0) {
        lines.push(truncateText(parsed.flavor[0], 140));
      }
    }
  }

  if (btn.state === 'below_current') {
    const refund = preview
      ? Math.abs(preview.delta)
      : Math.abs(btn.pathDelta);
    lines.push(`Возврат: +${refund} очк.`);
    if (preview && preview.cascadedNames.length > 0) {
      lines.push(`Сбросит также: ${preview.cascadedNames.join(', ')}`);
    }
  } else if (btn.state === 'selectable') {
    lines.push(`Переход: -${btn.pathDelta} очк.`);
  }

  return lines.join('\n');
};

export const SkillModal = (props: { data: SkillModalData }) => {
  const { act } = useBackend<CharacterSetupData>();
  const { data } = props;

  const [hoveredBtn, setHoveredBtn] = useState<{
    skillRef: string;
    level: number;
  } | null>(null);
  const [hoveredRowRef, setHoveredRowRef] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const allRows = useMemo(
    () => data.categories.flatMap((cat) => cat.rows),
    [data.categories],
  );

  const rowByRef = useMemo(() => {
    const map = new Map<string, SkillRow>();
    for (const row of allRows) {
      map.set(row.ref, row);
    }
    return map;
  }, [allRows]);

  const totalSpent = useMemo(
    () => allRows.reduce((sum, row) => sum + (row.spent || 0), 0),
    [allRows],
  );

  const totalPoints = data.totalPoints ?? data.pointsRemaining + totalSpent;

  const hoveredPreview = useMemo(() => {
    if (!hoveredBtn) return null;
    const row = rowByRef.get(hoveredBtn.skillRef);
    if (!row) return null;
    const btn = row.buttons.find((b) => b && b.level === hoveredBtn.level);
    if (!btn) return null;
    return computeHoverPreview(row, btn, allRows);
  }, [hoveredBtn, rowByRef, allRows]);

  // Parent rank highlights when hovering a dependent row.
  const prereqHighlights = useMemo(() => {
    const map = new Map<string, { level: number; unmet: boolean }[]>();
    if (!hoveredRowRef) return map;
    const row = rowByRef.get(hoveredRowRef);
    if (!row || !row.prereqs?.length) return map;
    for (const req of row.prereqs) {
      const list = map.get(req.ref) || [];
      list.push({ level: req.level, unmet: !req.met });
      map.set(req.ref, list);
    }
    return map;
  }, [hoveredRowRef, rowByRef]);

  const clearResetTimer = () => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearResetTimer();
  }, []);

  useEffect(() => {
    if (totalSpent <= 0 && confirmReset) {
      clearResetTimer();
      setConfirmReset(false);
    }
  }, [totalSpent, confirmReset]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        act('close_skills');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act]);

  const handleResetAllClick = () => {
    if (totalSpent <= 0) return;
    if (!confirmReset) {
      setConfirmReset(true);
      clearResetTimer();
      resetTimerRef.current = setTimeout(() => {
        resetTimerRef.current = null;
        setConfirmReset(false);
      }, 3000);
      return;
    }
    clearResetTimer();
    setConfirmReset(false);
    act('reset_skills', { job: data.jobTitle });
  };

  const previewRemaining = hoveredPreview
    ? data.pointsRemaining - hoveredPreview.delta
    : null;
  const barBase = Math.max(1, totalPoints);
  const currentPct = Math.max(
    0,
    Math.min(100, (data.pointsRemaining / barBase) * 100),
  );
  const previewPct =
    previewRemaining !== null
      ? Math.max(0, Math.min(100, (previewRemaining / barBase) * 100))
      : currentPct;

  const renderRow = (row: SkillRow) => {
    const compactButtons = row.buttons.filter((b): b is SkillButton =>
      Boolean(b),
    );
    const hasPrereqs = Boolean(row.prereqs && row.prereqs.length > 0);
    const isDependent = hasPrereqs;
    const isCascaded = hoveredPreview?.cascadedRefs.includes(row.ref) ?? false;
    const hasUnmetPrereq = hasPrereqs && !row.prereqOk;
    const prereqNote = hasPrereqs
      ? `треб. ${row.prereqs.map((p) => `${p.name}: ${p.levelName}`).join(', ')}`
      : null;
    const parentHighlights = prereqHighlights.get(row.ref) || [];

    return (
      <div
        key={row.ref}
        className={classes([
          'CsSkillRow',
          isDependent && 'CsSkillRow--dependent',
          hasUnmetPrereq && 'CsSkillRow--locked',
          isCascaded && 'CsSkillRow--cascaded',
        ])}
        onMouseEnter={() => setHoveredRowRef(row.ref)}
        onMouseLeave={() => {
          setHoveredRowRef((prev) => (prev === row.ref ? null : prev));
          setHoveredBtn((prev) => (prev?.skillRef === row.ref ? null : prev));
        }}
      >
        <button
          type="button"
          className="CsSkillNameBtn"
          title={prereqNote ? `${row.name} (${prereqNote})` : row.name}
          onClick={() =>
            act('open_skill_info', {
              job: data.jobTitle,
              skill: row.ref,
            })
          }
        >
          <span className="CsSkillNameBtn__top">
            <span className="CsSkillNameBtn__label">
              {isDependent ? (
                <span className="CsSkillNameBtn__branch">↳ </span>
              ) : null}
              {row.name}
            </span>
            {row.spent > 0 ? (
              <span className="CsSkillNameBtn__spent">{row.spent}</span>
            ) : null}
          </span>
          {prereqNote ? (
            <span
              className={classes([
                'CsSkillNameBtn__prereq',
                hasUnmetPrereq && 'CsSkillNameBtn__prereq--unmet',
              ])}
            >
              {prereqNote}
            </span>
          ) : null}
        </button>

        {Array.from({ length: MAX_COLUMNS }).map((_, idx) => {
          const btn = compactButtons[idx];
          if (!btn) {
            return <div key={`empty-${idx}`} className="CsSkillEmptyCell" />;
          }

          const isCurrent = btn.state === 'current';
          const isBelowMin = btn.state === 'below_min';
          const isPurchasedCurrent = isCurrent && btn.level > row.minLevel;
          const isPurchasedStep =
            btn.state === 'below_current' && btn.level > row.minLevel;
          const isMinFloor = Boolean(btn.isMin) && row.minLevel > 1;
          const isDefaultNeutral =
            isCurrent && Boolean(btn.isMin) && row.minLevel <= 1;
          const isExpensive = btn.state === 'too_expensive';
          const isRoleLocked = btn.state === 'role_locked';
          const isPrereqLocked = btn.state === 'prereq_locked';

          const isPreviewBuy =
            hoveredPreview?.skillRef === row.ref &&
            hoveredPreview.direction === 'buy' &&
            btn.level > row.currentLevel &&
            btn.level <= hoveredPreview.targetLevel;
          const isPreviewRefund =
            hoveredPreview?.skillRef === row.ref &&
            hoveredPreview.direction === 'refund' &&
            btn.level > hoveredPreview.targetLevel &&
            btn.level <= row.currentLevel;

          const prereqMark = parentHighlights.find(
            (h) => h.level === btn.level,
          );

          const btnPreview =
            hoveredBtn?.skillRef === row.ref && hoveredBtn.level === btn.level
              ? hoveredPreview
              : null;

          return (
            <button
              key={btn.level}
              type="button"
              aria-disabled={!btn.clickable}
              className={classes([
                'CsSkillLvlBtn',
                isBelowMin && 'CsSkillLvlBtn--floor',
                isMinFloor && 'CsSkillLvlBtn--floor',
                isMinFloor && isCurrent && 'CsSkillLvlBtn--floorCurrent',
                isMinFloor && !isCurrent && 'CsSkillLvlBtn--floorReset',
                isDefaultNeutral && 'CsSkillLvlBtn--neutralCurrent',
                isPurchasedStep && 'CsSkillLvlBtn--purchased',
                isPurchasedCurrent && 'CsSkillLvlBtn--purchasedCurrent',
                btn.state === 'selectable' && 'CsSkillLvlBtn--selectable',
                btn.state === 'below_current' &&
                  !isPurchasedStep &&
                  !isMinFloor &&
                  'CsSkillLvlBtn--resetFloor',
                isExpensive && 'CsSkillLvlBtn--expensive',
                (isRoleLocked || isPrereqLocked) && 'CsSkillLvlBtn--locked',
                !btn.clickable && !isCurrent && 'CsSkillLvlBtn--disabled',
                isPreviewBuy && 'CsSkillLvlBtn--previewBuy',
                isPreviewRefund && 'CsSkillLvlBtn--previewRefund',
                prereqMark &&
                  (prereqMark.unmet
                    ? 'CsSkillLvlBtn--prereqTargetUnmet'
                    : 'CsSkillLvlBtn--prereqTargetMet'),
              ])}
              title={buildButtonTooltip(
                row,
                btn,
                data.pointsRemaining,
                btnPreview,
              )}
              onMouseEnter={() => {
                setHoveredBtn({ skillRef: row.ref, level: btn.level });
              }}
              onMouseLeave={() => {
                setHoveredBtn((prev) =>
                  prev?.skillRef === row.ref && prev.level === btn.level
                    ? null
                    : prev,
                );
              }}
              onClick={() => {
                if (btn.clickable) {
                  act('set_skill', {
                    job: data.jobTitle,
                    skill: row.ref,
                    value: btn.level,
                  });
                }
              }}
            >
              <span className="CsSkillLvlBtn__label">{btn.label}</span>
              <span className="CsSkillLvlBtn__cost">({btn.cost})</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <OverlayModal
      title={`Выбор навыков: ${data.jobTitle}`}
      width="100%"
      height="100%"
      flush
      backdropClassName="CsSkillBackdrop"
      className="CsSkillModal"
      onClose={() => act('close_skills')}
    >
      <div className="CsSkillToolbar">
        <div className="CsSkillBudget">
          <span className="CsSkillBudget__text">
            Осталось очков:{' '}
            <strong
              className={classes([
                'CsSkillNum',
                data.pointsRemaining === 0 && 'CsSkillNum--zero',
              ])}
            >
              {data.pointsRemaining}
            </strong>
            <span className="CsSkillBudget__total"> / {totalPoints}</span>
            {previewRemaining !== null ? (
              <span
                className={classes([
                  'CsSkillBudget__preview',
                  hoveredPreview?.direction === 'buy'
                    ? 'CsSkillBudget__preview--spend'
                    : 'CsSkillBudget__preview--refund',
                ])}
              >
                {' '}
                → {previewRemaining}
                {hoveredPreview && hoveredPreview.cascadedNames.length > 0
                  ? ` (сброс: ${hoveredPreview.cascadedNames.join(', ')})`
                  : ''}
              </span>
            ) : null}
          </span>

          <div className="CsSkillBar" aria-hidden="true">
            {hoveredPreview?.direction === 'refund' ? (
              <>
                <div
                  className="CsSkillBar__refundPreview"
                  style={{ width: `${previewPct}%` }}
                />
                <div
                  className="CsSkillBar__fill"
                  style={{ width: `${currentPct}%` }}
                />
              </>
            ) : hoveredPreview?.direction === 'buy' ? (
              <>
                <div
                  className="CsSkillBar__spendPreview"
                  style={{ width: `${currentPct}%` }}
                />
                <div
                  className="CsSkillBar__fill"
                  style={{ width: `${previewPct}%` }}
                />
              </>
            ) : (
              <div
                className="CsSkillBar__fill"
                style={{ width: `${currentPct}%` }}
              />
            )}
          </div>
        </div>

        <div className="CsSkillControls">
          <CsButton
            compact
            disabled={totalSpent <= 0}
            variant={confirmReset ? 'warn' : 'default'}
            className={classes([
              'CsSkillResetBtn',
              !confirmReset && 'CsSkillResetBtn--calm',
            ])}
            onClick={handleResetAllClick}
          >
            {confirmReset ? 'Точно?' : 'Сбросить всё'}
          </CsButton>
        </div>
      </div>

      <div className="CsSkillTablePane">
        {data.categories.map((cat) => {
          const catSpent = cat.rows.reduce(
            (sum, r) => sum + (r.spent || 0),
            0,
          );
          return (
            <section key={cat.name} className="CsSkillCategory">
              <div className="CsSkillCatHead">
                <span className="CsSkillCatHead__name">
                  {localizeCategory(cat.name)}
                </span>
                <span
                  className={classes([
                    'CsSkillCatHead__spent',
                    catSpent > 0 && 'CsSkillCatHead__spent--active',
                  ])}
                >
                  {catSpent > 0 ? `${catSpent} очк.` : '0'}
                </span>
              </div>
              {cat.rows.map(renderRow)}
            </section>
          );
        })}
      </div>
    </OverlayModal>
  );
};

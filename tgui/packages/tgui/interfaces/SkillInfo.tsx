import { useEffect } from 'react';
import { classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { CsButton } from './CharacterSetup/components/Common';
import { getLevelName, parseSkillLevelDesc } from './CharacterSetup/skillUtils';
import type { SkillButton, SkillRow } from './CharacterSetup/types';

export type SkillInfoData = SkillRow & {
  jobTitle: string;
  pointsRemaining: number;
};

export const SkillInfo = () => {
  const { act, data } = useBackend<SkillInfoData>();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        act('close');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act]);

  const buttons = (data.buttons || []).filter((b): b is SkillButton =>
    Boolean(b),
  );
  const buttonByLevel = new Map<number, SkillButton>();
  for (const btn of buttons) {
    buttonByLevel.set(btn.level, btn);
  }

  const totalLevels = data.levelDescs?.length || 0;
  const hasMinOverride = data.minLevel > 1;
  const hasMaxOverride = totalLevels > 0 && data.maxLevel < totalLevels;
  const prereqs = data.prereqs || [];
  const hasPrereqs = prereqs.length > 0;
  const hasSpent = data.spent > 0;
  const showMeta = hasMinOverride || hasMaxOverride || hasPrereqs || hasSpent;

  const getLockedReason = (btn: SkillButton) => {
    switch (btn.state) {
      case 'below_min':
        return 'Ниже старта';
      case 'role_locked':
        return 'Недоступно для роли';
      case 'prereq_locked':
        return 'Требование не выполнено';
      case 'too_expensive':
        return `Нужно ${btn.pathDelta}, осталось ${data.pointsRemaining}`;
      default:
        return null;
    }
  };

  const showHead = Boolean(data.desc) || showMeta;

  return (
    <Window
      width={640}
      height={620}
      title={data.name || 'Описание навыка'}
      theme="character_setup"
    >
      <Window.Content fitted className="CharacterSetup SkillInfoWindow">
        <div className="SkillInfo">
          {showHead ? (
            <div className="SkillInfo__head">
              {data.desc ? (
                <p className="SkillInfo__desc">{data.desc}</p>
              ) : null}

              {showMeta ? (
                <div className="SkillInfo__meta">
                  {hasMinOverride ? (
                    <div className="SkillInfo__metaLine">
                      <span className="SkillInfo__metaKey">
                        Старт профессии:
                      </span>
                      <span className="SkillInfo__metaVal">
                        {getLevelName(data, data.minLevel)}
                      </span>
                    </div>
                  ) : null}
                  {hasMaxOverride ? (
                    <div className="SkillInfo__metaLine">
                      <span className="SkillInfo__metaKey">
                        Потолок профессии:
                      </span>
                      <span className="SkillInfo__metaVal">
                        {getLevelName(data, data.maxLevel)}
                      </span>
                    </div>
                  ) : null}
                  {hasPrereqs ? (
                    <div
                      className={classes([
                        'SkillInfo__metaLine',
                        data.prereqOk
                          ? 'SkillInfo__metaLine--ok'
                          : 'SkillInfo__metaLine--warn',
                      ])}
                    >
                      <span className="SkillInfo__metaKey">Требуется:</span>
                      <span className="SkillInfo__metaVal">
                        {prereqs
                          .map((p) => `${p.name} (${p.levelName})`)
                          .join(', ')}
                      </span>
                    </div>
                  ) : null}
                  {hasSpent ? (
                    <div className="SkillInfo__metaLine SkillInfo__metaLine--spent">
                      <span className="SkillInfo__metaKey">Вложено:</span>
                      <span className="SkillInfo__metaVal SkillInfo__num">
                        {data.spent}
                      </span>
                      <button
                        type="button"
                        className="CsSkillInlineReset"
                        onClick={() =>
                          act('set_skill', { value: data.minLevel })
                        }
                      >
                        Сбросить
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="SkillInfo__body">
            {(data.levelDescs || []).map((ld) => {
              const btn = buttonByLevel.get(ld.level);
              const isCurrent = ld.level === data.currentLevel;
              const isBoughtCurrent = isCurrent && ld.level > data.minLevel;
              const isBelowMin = ld.level < data.minLevel;
              const isOverMax = ld.level > data.maxLevel;
              const isClickable = Boolean(btn?.clickable);
              const lockedReason = isOverMax
                ? 'Недоступно для роли'
                : btn && !isCurrent && !isClickable
                  ? getLockedReason(btn)
                  : null;
              const parsed = parseSkillLevelDesc(ld.desc);
              const isUpgrade = Boolean(btn && btn.level > data.currentLevel);
              const btnCost = btn?.cost ?? ld.cost;
              const actionLabel = isUpgrade
                ? btnCost > 0
                  ? `Выбрать (${btnCost})`
                  : 'Выбрать'
                : 'Вернуть';

              return (
                <section
                  key={ld.level}
                  className={classes([
                    'SkillInfo__level',
                    isCurrent && 'SkillInfo__level--current',
                    isBoughtCurrent && 'SkillInfo__level--bought',
                    isBelowMin && 'SkillInfo__level--muted',
                    isOverMax && 'SkillInfo__level--roleLocked',
                  ])}
                >
                  <div className="SkillInfo__levelHead">
                    <div className="SkillInfo__levelTitle">
                      <span className="SkillInfo__levelName">{ld.name}</span>
                    </div>

                    <div className="SkillInfo__levelAction">
                      {isCurrent ? (
                        <span className="SkillInfo__currentTag">Текущий</span>
                      ) : isClickable && btn ? (
                        <CsButton
                          compact
                          className="SkillInfo__selectBtn"
                          onClick={() =>
                            act('set_skill', { value: btn.level })
                          }
                        >
                          {actionLabel}
                        </CsButton>
                      ) : lockedReason ? (
                        <span
                          className={classes([
                            'SkillInfo__reason',
                            btn?.state === 'too_expensive' &&
                              'SkillInfo__reason--expensive',
                            isOverMax && 'SkillInfo__reason--roleLocked',
                          ])}
                        >
                          {lockedReason}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {parsed.flavor.map((line, i) => (
                    <p key={`f-${i}`} className="SkillInfo__flavor">
                      {line}
                    </p>
                  ))}

                  {parsed.effects.length > 0 ? (
                    <ul className="SkillInfo__effects">
                      {parsed.effects.map((ef, i) => (
                        <li key={`e-${i}`}>
                          <span className="SkillInfo__dash">—</span>
                          <span>
                            {ef.label ? (
                              <strong className="SkillInfo__effectLabel">
                                {ef.label}{' '}
                              </strong>
                            ) : null}
                            {ef.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
      </Window.Content>
    </Window>
  );
};

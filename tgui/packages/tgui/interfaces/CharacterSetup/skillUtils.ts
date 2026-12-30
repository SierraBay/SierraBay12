import type { SkillRow } from './types';

export const CATEGORY_LABELS: Record<string, string> = {
  Organizational: 'Организационные',
  General: 'Общие',
  Service: 'Обслуживание',
  Security: 'Безопасность',
  Engineering: 'Инженерия',
  Research: 'Исследования',
  Medical: 'Медицина',
};

export const localizeCategory = (name: string) =>
  CATEGORY_LABELS[name] || name;

export type ParsedDesc = {
  flavor: string[];
  effects: { label?: string; text: string }[];
};

const KNOWN_LABEL_RE =
  /^((?:Общее|Механика|Кто может|Биобаллистическая система доставки(?:\s*\([^)]+\))?|Лизис-изоляционная центрифуга(?:\s*\([^)]+\))?):)\s*(.*)$/i;

const BULLET_PREFIX_RE = /^(?:[—–]|-(?!\s*\d))\s*/;
const EFFECT_LABEL_RE =
  /^([А-ЯЁA-Za-z0-9][^\n:.!?()]{1,42}(?:\s*\([^)]{1,24}\))?:)\s+(.+)$/;

const splitEffectLabel = (text: string): { label?: string; text: string } => {
  const match = EFFECT_LABEL_RE.exec(text);
  if (!match) {
    return { text };
  }
  return {
    label: match[1],
    text: match[2].trim(),
  };
};

export const parseSkillLevelDesc = (raw: string): ParsedDesc => {
  const flavor: string[] = [];
  const effects: { label?: string; text: string }[] = [];
  if (!raw) {
    return { flavor, effects };
  }

  // Handle malformed "<br." tags and inline " — Вы ..." breaks in source descriptions.
  const normalized = raw
    .replace(/<br\.\s*/gi, '\n')
    .replace(/\r/g, '')
    .replace(/([.!?])\s+[—–]\s+(?=[А-ЯЁA-Z])/g, '$1\n— ');

  const lines = normalized
    .split('\n')
    .map((line) => line.replace(/\t+/g, ' ').trim())
    .filter(Boolean);

  for (const line of lines) {
    if (BULLET_PREFIX_RE.test(line)) {
      const cleaned = line.replace(BULLET_PREFIX_RE, '').trim();
      if (cleaned) {
        effects.push(splitEffectLabel(cleaned));
      }
      continue;
    }

    const labelMatch = KNOWN_LABEL_RE.exec(line);
    if (labelMatch) {
      effects.push({
        label: labelMatch[1],
        text: labelMatch[2].trim(),
      });
      continue;
    }

    const inlineIdx = line.search(/\s+[—–]\s+(?=[А-ЯЁ])/);
    if (inlineIdx > 0) {
      const left = line.slice(0, inlineIdx).trim();
      const right = line
        .slice(inlineIdx)
        .replace(/^\s+[—–]\s+/, '')
        .trim();
      if (left) {
        flavor.push(left);
      }
      if (right) {
        effects.push({ text: right });
      }
      continue;
    }

    flavor.push(line);
  }

  return { flavor, effects };
};

export const getLevelName = (
  row: Pick<SkillRow, 'buttons' | 'levelDescs'>,
  level: number,
) => {
  const fromButtons = row.buttons.find((b) => b && b.level === level);
  if (fromButtons) return fromButtons.label;
  const fromDescs = row.levelDescs.find((ld) => ld.level === level);
  if (fromDescs) return fromDescs.name;
  return String(level);
};

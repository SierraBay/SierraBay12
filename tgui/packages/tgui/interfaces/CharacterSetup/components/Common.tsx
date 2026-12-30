import { classes } from 'tgui-core/react';

import type { TweakDesc } from '../types';

export type CsButtonVariant =
  | 'default'
  | 'active'
  | 'amber'
  | 'blue'
  | 'good'
  | 'bad'
  | 'warn'
  | 'gold';

export const CsButton = (props: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onContextMenu?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: CsButtonVariant;
  compact?: boolean;
  fluid?: boolean;
  disabled?: boolean;
  title?: string;
  className?: string;
}) => {
  const {
    children,
    onClick,
    onContextMenu,
    variant = 'default',
    compact,
    fluid,
    disabled,
    title,
    className,
  } = props;
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      onContextMenu={onContextMenu}
      className={classes([
        'CsBtn',
        variant !== 'default' && `CsBtn--${variant}`,
        compact && 'CsBtn--compact',
        fluid && 'CsBtn--fluid',
        className,
      ])}
    >
      {children}
    </button>
  );
};

export const CsColorSwatch = (props: {
  color: string;
  title?: string;
  onClick?: () => void;
}) => {
  const { color, title, onClick } = props;
  return (
    <span
      className="CsSwatch"
      title={title || color}
      style={{ backgroundColor: color || '#000000' }}
      onClick={onClick}
    />
  );
};

export const TweakInlineButton = (props: {
  tweak: TweakDesc;
  onApply: () => void;
  disabled?: boolean;
}) => {
  const { tweak, onApply, disabled } = props;

  return (
    <CsButton
      compact
      disabled={disabled}
      onClick={() => {
        if (!disabled) onApply();
      }}
    >
      {tweak.color ? (
        <>
          <span>{tweak.label}:</span>
          <span
            style={{
              display: 'inline-block',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: tweak.color,
              border: '1px solid rgba(255,255,255,0.35)',
            }}
          />
        </>
      ) : (
        tweak.display || `${tweak.label}: ${tweak.value}`
      )}
    </CsButton>
  );
};

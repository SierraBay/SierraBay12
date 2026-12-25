import { classes } from 'tgui-core/react';

import { CsButton } from '../components/Common';

export const OverlayModal = (props: {
  title: string;
  onClose: () => void;
  width?: string;
  height?: string;
  flush?: boolean;
  backdropClassName?: string;
  className?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => {
  const {
    title,
    onClose,
    width = '460px',
    height,
    flush = false,
    backdropClassName,
    className,
    children,
    footer,
  } = props;
  return (
    <div
      className={classes(['CharacterSetup__modalBackdrop', backdropClassName])}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={classes(['CharacterSetup__modal', className])}
        style={{ width, height: height || 'auto' }}
      >
        <div className="CharacterSetup__modalHead">
          <span>{title}</span>
          <CsButton compact onClick={onClose}>
            X
          </CsButton>
        </div>
        <div
          className={`CharacterSetup__modalBody${flush ? ' CharacterSetup__modalBody--flush' : ''}`}
        >
          {children}
        </div>
        {footer ? (
          <div className="CharacterSetup__modalFoot">{footer}</div>
        ) : null}
      </div>
    </div>
  );
};

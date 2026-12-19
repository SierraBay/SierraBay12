import { pureComponentHooks } from 'common/react';
import { InfernoNode } from 'inferno';
import { BoxProps } from './Box';
import { Image } from './Image';

export enum Direction {
  NORTH = 1,
  SOUTH = 2,
  EAST = 4,
  WEST = 8,
  NORTHEAST = NORTH | EAST,
  NORTHWEST = NORTH | WEST,
  SOUTHEAST = SOUTH | EAST,
  SOUTHWEST = SOUTH | WEST,
}

export type DmIconProps = BoxProps & {
  /** Required: The path of the icon */
  icon: string;
  /** Required: The state of the icon */
  icon_state: string;
} & Partial<{
    className: string;
    /** Facing direction. See direction enum. Default is South */
    direction: Direction;
    /** Fallback icon. */
    fallback: InfernoNode;
    /** Frame number. Default is 1 */
    frame: number;
    /** Movement state. Default is false */
    movement: any;
  }>;

/**
 * ## DmIcon
 *
 * Displays an icon from the BYOND icon reference map. Requires BYOND 515+.
 * A much faster alternative to base64 icons.
 */
export const DmIcon = (props: DmIconProps) => {
  const {
    direction = Direction.SOUTH,
    fallback = null,
    frame = 1,
    icon_state,
    icon,
    movement = false,
    ...rest
  } = props;

  const iconRef = Byond.iconRefMap?.[icon];

  if (!iconRef) {
    return fallback as any;
  }

  const query = `${iconRef}?state=${icon_state}&dir=${direction}&movement=${!!movement}&frame=${frame}`;

  return <Image fixErrors src={query} {...rest} />;
};

DmIcon.defaultHooks = pureComponentHooks;

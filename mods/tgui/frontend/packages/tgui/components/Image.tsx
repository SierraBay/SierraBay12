import { classes } from 'common/react';
import { Component } from 'inferno';
import { BoxProps, computeBoxClassName, computeBoxProps } from './Box';

export type ImageProps = BoxProps &
  Partial<{
    className: string;
    /** True is default, this fixes DM icon rendering issues */
    fixBlur: boolean;
    /**
     * False by default. Good if you're fetching images on UIs that do not auto
     * update. This will attempt to fix the 'x' icon 5 times.
     */
    fixErrors: boolean;
    /** Fill is default. */
    objectFit: 'contain' | 'cover' | 'fill';
    /**
     * The image source.
     *
     * Use transparent base64 pixel if there is no src so we don't get a broken
     * image icon when using assets.
     */
    src: string;
  }>;

const maxAttempts = 5;

type RetryState = {
  /** The src that failed */
  base: string;
  /** The url we last put on the element */
  written: string;
  /** How many retries this src has had */
  attempts: number;
};

/** Adds the attempt number to a url, keeping its query and fragment */
const withAttempt = (url: string, attempt: number): string => {
  const hash = url.indexOf('#');
  const head = hash < 0 ? url : url.slice(0, hash);
  const fragment = hash < 0 ? '' : url.slice(hash);
  const separator = head.indexOf('?') !== -1 ? '&' : '?';
  return `${head}${separator}attempt=${attempt}${fragment}`;
};

const transparentImg =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

/**
 * ## Image
 *
 * A wrapper for the `<img>` element.
 *
 * It can attempt to fix broken images by fetching them again with `fixErrors`.
 *
 * It will also try to fix blurry images by rendering them pixelated.
 */
export class Image extends Component<ImageProps> {
  private retry: RetryState | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  componentWillUnmount() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /**
   * Retries a failed src a second later, up to maxAttempts times, without ever
   * writing over a newer src.
   */
  handleError = (event: Event) => {
    const imgElement = event.currentTarget as HTMLImageElement | null;
    if (!imgElement) {
      return;
    }
    const current = imgElement.getAttribute('src') || '';

    let state = this.retry;
    if (!state || (current !== state.base && current !== state.written)) {
      if (this.timer) {
        clearTimeout(this.timer);
      }
      this.timer = null;
      state = { base: current, written: current, attempts: 0 };
      this.retry = state;
    }

    if (!this.props.fixErrors || state.attempts >= maxAttempts) {
      if (this.timer) {
        clearTimeout(this.timer);
      }
      this.timer = null;
      return;
    }

    if (this.timer) {
      return;
    }

    this.timer = setTimeout(() => {
      this.timer = null;
      if (imgElement.getAttribute('src') !== state.written) {
        return;
      }
      state.written = withAttempt(state.base, state.attempts);
      state.attempts++;
      imgElement.src = state.written;
    }, 1000);
  };

  render() {
    const {
      className,
      fixBlur = true,
      fixErrors,
      objectFit = 'fill',
      src = transparentImg,
      style,
      ...rest
    } = this.props;

    const mergedStyle: Record<string, string | number> = {
      ...(typeof style === 'object' && style ? style : {}),
      'image-rendering': fixBlur ? 'pixelated' : 'auto',
      '-ms-interpolation-mode': fixBlur ? 'nearest-neighbor' : 'bicubic',
      'object-fit': objectFit,
    };

    const computedProps = computeBoxProps({
      ...rest,
      style: mergedStyle,
    });

    return (
      <img
        alt="dm icon"
        className={classes(['Image', className, computeBoxClassName(rest)])}
        onError={this.handleError}
        src={src}
        {...computedProps}
      />
    );
  }
}

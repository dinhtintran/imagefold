import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useMemo } from 'react';
import FormatConvertWorkspace, { type FormatSource } from './FormatConvertWorkspace';
import { convertGifBmp, loadGifBmpImage, type GifBmpImage } from '../../lib/image/gif-bmp';

export default function GifWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale } = useToolLocale();
  const source = useMemo<FormatSource<GifBmpImage>>(
    () => ({
      accept: 'image/gif,image/bmp,.gif,.bmp',
      formatsHint: t('gifFormatsHint'),
      readingStatus: t('gifReadingOnYourDevice'),
      load: loadGifBmpImage,
      describe: (image) => ({
        label: image.source,
        // Say it before converting: JPG and PNG cannot hold the animation.
        notice:
          image.frames > 1
            ? t('gifAnimatedNotice', { frames: image.frames.toLocaleString(locale) })
            : undefined,
      }),
      convert: (image, format, quality, background) =>
        convertGifBmp(image, format, quality, background),
      release: (image) => image.bitmap.close(),
      background: true,
    }),
    [t, locale],
  );
  return <FormatConvertWorkspace source={source} />;
}

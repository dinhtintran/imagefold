import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useMemo } from 'react';
import FormatConvertWorkspace, { type FormatSource } from './FormatConvertWorkspace';
import { convertHeic, loadHeicImage, type HeicImage } from '../../lib/image/heic';

export default function HeicWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t } = useToolLocale();
  const source = useMemo<FormatSource<HeicImage>>(
    () => ({
      accept: 'image/heic,image/heif,.heic,.heif,.hif',
      formatsHint: t('heicFormatsHint'),
      readingStatus: t('heicDecodingOnYourDevice'),
      load: loadHeicImage,
      describe: () => ({ label: 'HEIC' }),
      // HEIC photos are never transparent, so JPG keeps the default white background.
      convert: (image, format, quality) => convertHeic(image, format, quality),
      release: (image) => image.bitmap.close(),
    }),
    [t],
  );
  return <FormatConvertWorkspace source={source} />;
}

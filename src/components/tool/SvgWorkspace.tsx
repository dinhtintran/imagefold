import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useMemo } from 'react';
import FormatConvertWorkspace, { type FormatSource } from './FormatConvertWorkspace';
import {
  convertSvg,
  defaultSvgWidth,
  loadSvgImage,
  maxSvgWidth,
  svgOutputHeight,
  type SvgImage,
} from '../../lib/image/svg';

export default function SvgWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t } = useToolLocale();
  const source = useMemo<FormatSource<SvgImage>>(
    () => ({
      accept: 'image/svg+xml,.svg',
      formatsHint: t('svgFormatsHint'),
      readingStatus: t('svgReadingOnYourDevice'),
      load: loadSvgImage,
      describe: () => ({ label: 'SVG' }),
      convert: convertSvg,
      // The SVG markup is plain text; there is no decoded bitmap to release.
      release: () => undefined,
      scalable: { defaultWidth: defaultSvgWidth, maxWidth: maxSvgWidth, height: svgOutputHeight },
      background: true,
      // SVG is mostly logos and icons, where transparency matters more than file size.
      defaultFormat: 'image/png',
    }),
    [t],
  );
  return <FormatConvertWorkspace source={source} />;
}

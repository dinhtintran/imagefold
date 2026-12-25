import { useToolLocale } from '../../i18n/ToolLocale';
import type { RefObject } from 'react';
import FileDetails from './FileDetails';
import { primaryButton, secondaryButton } from './ImageFileWorkspace';
import type { ImageFormat } from '../../lib/image/image';
import { compressedFilename } from '../../lib/image/compress';
import { rotatedFilename } from '../../lib/image/rotate';

export interface CompressionResult {
  edited: boolean;
  /** Null when the original is offered because no smaller file was needed or made. */
  url: string | null;
  previewUrl: string | null;
  size: number;
  savedPercent: number;
  format: ImageFormat;
  /** Set in file-size mode: the limit, and what was changed to meet it. */
  target: { limit: string; summary: string; lowQuality: boolean } | null;
}

interface Props {
  result: CompressionResult;
  name: string;
  originalUrl: string;
  isPng: boolean;
  downloadLink: RefObject<HTMLAnchorElement | null>;
}

/** Rotating can leave the file as large as before; the download is then about the rotation. */
export function isOnlyRotated(result: CompressionResult | null) {
  return !!result?.edited && result.savedPercent === 0;
}

/** What the compression did, and the download. */
export default function CompressResult({ result, name, originalUrl, isPng, downloadLink }: Props) {
  const { t } = useToolLocale();
  const onlyRotated = isOnlyRotated(result);
  return (
    <div className="mt-5">
      <p className="rounded-lg bg-accent-soft px-3 py-3 text-sm leading-6">
        {result.target ? (
          <>
            <strong className="font-semibold text-accent">
              {result.url
                ? t('targetReached', { limit: result.target.limit })
                : t('targetAlreadyUnder', { limit: result.target.limit })}
            </strong>{' '}
            {result.url ? result.target.summary : t('yourOriginalHasBeenKept')}
            {result.target.lowQuality && (
              <span className="mt-1 block text-xs leading-5 text-muted">
                {t('targetLowQuality')}
              </span>
            )}
          </>
        ) : onlyRotated ? (
          <> {t('rotationAppliedTheFileDidNotGetSmaller')} </>
        ) : result.url ? (
          <>
            <strong className="font-semibold text-accent">
              {result.savedPercent < 1 ? t('lessThan1') : Math.floor(result.savedPercent)}{' '}
              {t('smaller')}{' '}
            </strong>{' '}
            {result.edited ? t('fullResolutionKept') : t('dimensionsUnchanged')}
          </>
        ) : (
          <>
            <strong className="font-medium"> {t('noSmallerFileAtThisSetting')} </strong>{' '}
            {t('yourOriginalHasBeenKept')}{' '}
            {isPng ? t('thisPngMayNeedADifferentFormatTo') : t('tryLoweringTheQuality')}
          </>
        )}
      </p>
      <a
        ref={downloadLink}
        className={`${result.url ? primaryButton : secondaryButton} mt-4 w-full`}
        href={result.url ?? originalUrl}
        download={
          onlyRotated
            ? rotatedFilename(name, result.format, t('fileSuffixRotated'))
            : result.url
              ? compressedFilename(name, result.format, t('fileSuffixCompressed'))
              : name
        }
      >
        {onlyRotated
          ? t('downloadRotatedImage')
          : result.url
            ? t('downloadCompressedImage')
            : t('downloadOriginal')}
      </a>
      <FileDetails>
        {result.url
          ? t('reEncodingRemovesExifMetadataIncludingGpsColor')
          : t('theOriginalDownloadIsUnchangedIncludingAnyMetadata')}
      </FileDetails>
    </div>
  );
}

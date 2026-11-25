import { ToolLocaleProvider, type ToolLocaleProps, useToolLocale } from '../../i18n/ToolLocale';
import { useEffect, useRef, useState } from 'react';
import FileDetails from './FileDetails';
import ImageFileWorkspace, { primaryButton } from './ImageFileWorkspace';
import { ImageProcessingError, formatBytes, formatLabel } from '../../lib/image/image';
import { exifDisplay, exifSummary } from '../../lib/image/exif';
import {
  cleanFilename,
  readMetadata,
  removableBlocks,
  stripMetadata,
  type BlockKind,
  type MetadataReport,
} from '../../lib/image/metadata';

interface SelectedImage {
  file: File;
  url: string;
  report: MetadataReport;
}
interface CleanResult {
  url: string;
  size: number;
}

export default function MetadataWorkspace(props: ToolLocaleProps) {
  return (
    <ToolLocaleProvider {...props}>
      <Workspace />
    </ToolLocaleProvider>
  );
}
function Workspace() {
  const { t, locale, errorText } = useToolLocale();
  const operation = useRef(0);
  const urls = useRef(new Set<string>());
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [result, setResult] = useState<CleanResult | null>(null);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (result) downloadLink.current?.focus({ preventScroll: true });
  }, [result]);
  useEffect(() => {
    const owned = urls.current;
    return () => {
      operation.current++;
      for (const url of owned) URL.revokeObjectURL(url);
    };
  }, []);

  function keep(url: string) {
    urls.current.add(url);
    return url;
  }
  function reset() {
    operation.current++;
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current.clear();
    setSelected(null);
    setResult(null);
    setError('');
    setBusy(null);
  }
  const failure = (cause: unknown, fallback: string) =>
    cause instanceof ImageProcessingError ? errorText(cause) : fallback;

  async function selectFiles(files: File[]) {
    if (files.length !== 1) {
      setError(t('metaOneImage'));
      return;
    }
    const file = files[0]!;
    reset();
    const request = operation.current;
    setBusy('reading');
    try {
      const report = await readMetadata(file);
      if (request !== operation.current) return;
      setSelected({ file, url: keep(URL.createObjectURL(file)), report });
    } catch (cause) {
      if (request === operation.current)
        setError(failure(cause, t('thisImageCouldNotBeReadTryAnother')));
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  async function removeMetadata() {
    if (!selected || busy) return;
    const request = ++operation.current;
    setBusy('saving');
    setError('');
    try {
      const { file, report } = selected;
      const clean = stripMetadata(new Uint8Array(await file.arrayBuffer()), report);
      // Read the clean file again: offer it only if nothing removable is left.
      const check = await readMetadata(new File([clean], file.name, { type: report.format }));
      if (removableBlocks(check).length) throw new Error('metadata left');
      if (request !== operation.current) return;
      setResult({ url: keep(URL.createObjectURL(clean)), size: clean.size });
    } catch (cause) {
      if (request === operation.current) setError(failure(cause, t('metaCheckFailed')));
    } finally {
      if (request === operation.current) setBusy(null);
    }
  }

  const report = selected?.report;
  const summary = exifSummary(report?.exif ?? null);
  const location = summary.location;
  const rows = [
    [t('metaCamera'), summary.camera],
    [t('metaLens'), summary.lens],
    [t('metaDateTaken'), summary.dateTaken],
    [t('metaSettings'), summary.settings],
    [
      t('metaLocation'),
      location
        ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` +
          (location.altitude === undefined ? '' : ` · ${Math.round(location.altitude)} m`)
        : '',
    ],
    [t('metaSerial'), summary.serial],
    [t('metaOwner'), summary.owner],
    [t('metaAuthor'), summary.author],
    [t('metaCopyright'), summary.copyright],
    [t('metaDescription'), summary.description],
    [t('metaSoftware'), summary.software],
    [t('metaModified'), summary.modified],
    [
      t('metaThumbnail'),
      report?.exif?.thumbnailBytes ? formatBytes(report.exif.thumbnailBytes, locale) : '',
    ],
  ].filter(([, value]) => value);
  const blockNames: Record<BlockKind, string> = {
    exif: t('metaBlockExif'),
    xmp: t('metaBlockXmp'),
    iptc: t('metaBlockIptc'),
    icc: t('metaBlockIcc'),
    comment: t('metaBlockComment'),
    text: t('metaBlockText'),
    time: t('metaBlockTime'),
    embedded: t('metaBlockEmbedded'),
    trailing: t('metaBlockTrailing'),
    other: t('metaBlockOther'),
  };
  const removable = report ? removableBlocks(report) : [];
  const kept = report
    ? [
        ...(report.blocks.some((block) => block.kind === 'icc') ? [t('metaKeptProfile')] : []),
        ...(report.orientation !== 1 ? [t('metaKeptOrientation')] : []),
      ]
    : [];
  const fields = report?.exif?.fields ?? [];
  const status =
    busy === 'reading'
      ? t('metadataReading')
      : busy === 'saving'
        ? t('metaRemoving')
        : result
          ? t('metaReady')
          : '';

  return (
    <ImageFileWorkspace
      selected={
        selected && report
          ? {
              name: selected.file.name,
              details: `${formatLabel(report.format)} · ${report.width.toLocaleString(locale)} × ${report.height.toLocaleString(locale)} px · ${formatBytes(selected.file.size, locale)}`,
            }
          : null
      }
      reading={busy === 'reading'}
      onFiles={(files) => void selectFiles(files)}
      onReset={reset}
      formatsHint={t('metadataFormatsHint')}
    >
      {(imageActions, imageInfo) => (
        <>
          {selected && report && (
            <>
              <div className="grid md:grid-cols-[1fr_1.2fr]">
                <div className="min-w-0 border-b border-line p-5 sm:p-6 md:border-r md:border-b-0">
                  <figure>
                    <h3 className="mb-2 text-sm font-semibold">{t('imagePreview')}</h3>
                    <div className="relative h-64 overflow-hidden rounded-lg border border-line bg-checker sm:h-80">
                      {imageActions}
                      <img
                        src={selected.url}
                        alt={t('originalImagePreview')}
                        width={report.width}
                        height={report.height}
                        className="size-full object-contain p-3"
                      />
                    </div>
                    <figcaption className="mt-3">{imageInfo}</figcaption>
                  </figure>
                </div>
                <div className="min-w-0 p-5 sm:p-6">
                  <h3 className="text-sm font-semibold">{t('metaFoundHeading')}</h3>
                  {location && (
                    <p className="mt-4 flex gap-2 rounded-lg border border-accent bg-accent-soft p-3 text-sm leading-6 font-medium">
                      <svg
                        aria-hidden="true"
                        className="mt-0.5 size-5 shrink-0 text-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" />
                        <circle cx="12" cy="9" r="2.5" />
                      </svg>
                      {t('metaLocationWarning')}
                    </p>
                  )}
                  {rows.length > 0 && (
                    <dl className="mt-4 divide-y divide-line text-sm">
                      {rows.map(([label, value]) => (
                        <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 py-2">
                          <dt className="text-muted">{label}</dt>
                          <dd className="min-w-0 break-words">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {report.blocks.length > 0 && (
                    <>
                      <h4 className="mt-5 text-xs font-medium text-muted">
                        {t('metaBlocksHeading')}
                      </h4>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {report.blocks.map((block, index) => (
                          <li key={index} className="flex flex-wrap gap-x-2">
                            <span className="font-medium">{blockNames[block.kind]}</span>
                            <span className="font-mono text-xs leading-5 text-muted">
                              {formatBytes(block.bytes, locale)}
                            </span>
                            {block.kind === 'icc' && (
                              <span className="rounded bg-accent-soft px-1.5 text-xs leading-5 text-accent">
                                {t('metaKeptTag')}
                              </span>
                            )}
                            {(block.label || block.text) && (
                              <span className="w-full min-w-0 text-xs leading-5 break-words text-muted">
                                {[block.label, block.text].filter(Boolean).join(': ')}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {!removable.length ? (
                    <p className="mt-6 rounded-lg bg-canvas p-4 text-sm leading-6">
                      {t('metaNothingToRemove')}
                    </p>
                  ) : result ? (
                    <div className="mt-6 border-t border-line pt-5">
                      <p className="text-sm font-medium">
                        {t('metaRemovedHeading')} · {formatBytes(selected.file.size, locale)} →{' '}
                        {formatBytes(result.size, locale)}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-muted">{t('metaChecked')}</p>
                      {kept.length > 0 && (
                        <p className="mt-1 text-xs leading-5 text-muted">
                          {t('metaKeptList', {
                            items: new Intl.ListFormat(locale).format(kept),
                          })}
                        </p>
                      )}
                      <a
                        ref={downloadLink}
                        className={`${primaryButton} mt-4 w-full`}
                        href={result.url}
                        download={cleanFilename(selected.file.name, t('metaFileSuffix'))}
                      >
                        {t('metaDownload')}
                      </a>
                      <FileDetails>{t('metaLosslessDetails')}</FileDetails>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!!busy}
                        className={`${primaryButton} mt-6 w-full`}
                        onClick={() => void removeMetadata()}
                      >
                        {busy === 'saving' ? t('metaRemoving') : t('metaRemoveButton')}
                      </button>
                      <p className="mt-3 text-xs leading-6 text-muted">{t('metaRemoveHint')}</p>
                    </>
                  )}
                </div>
              </div>
              {(fields.length > 0 || report.xmp) && (
                <details className="border-t border-line px-5 py-3 text-sm sm:px-6">
                  <summary className="disclosure flex min-h-11 cursor-pointer items-center gap-2 font-medium">
                    {t('metaAllFields', { count: fields.length.toLocaleString(locale) })}
                  </summary>
                  {fields.length > 0 && (
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left text-xs leading-5">
                        <thead className="text-muted">
                          <tr>
                            <th scope="col" className="py-1 pr-3 font-medium">
                              {t('metaColGroup')}
                            </th>
                            <th scope="col" className="py-1 pr-3 font-medium">
                              {t('metaColField')}
                            </th>
                            <th scope="col" className="py-1 font-medium">
                              {t('metaColValue')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {fields.map((field, index) => (
                            <tr key={index}>
                              <td className="py-1 pr-3 font-mono text-muted">{field.group}</td>
                              <td className="py-1 pr-3 font-mono">{field.name}</td>
                              <td className="max-w-md py-1 break-words">{exifDisplay(field)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {report.xmp && (
                    <>
                      <h4 className="mt-4 text-xs font-medium text-muted">{t('metaBlockXmp')}</h4>
                      <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-canvas p-3 font-mono text-xs leading-5 whitespace-pre-wrap">
                        {report.xmp}
                      </pre>
                    </>
                  )}
                </details>
              )}
            </>
          )}
          <p
            role="status"
            aria-label={t('metaStatus')}
            aria-live="polite"
            aria-atomic="true"
            className={
              busy ? 'border-t border-line px-5 py-4 text-sm text-muted sm:px-6' : 'sr-only'
            }
          >
            {status}
          </p>
          {error && (
            <div role="alert" className="border-t border-line px-5 py-4 text-sm leading-6 sm:px-6">
              <strong>{t('couldnTFinish')}</strong> {error}
            </div>
          )}
        </>
      )}
    </ImageFileWorkspace>
  );
}

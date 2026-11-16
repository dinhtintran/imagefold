import { getTranslator } from '../i18n/server';
import type { Locale } from './locales';
import { localePath, routes } from './routes';
export type ToolId =
  'compress' | 'resize' | 'crop' | 'convert' | 'rotate' | 'watermark' | 'meme' | 'heic';

export type ToolCategory = 'optimize' | 'edit' | 'convert' | 'create';

export interface ToolStep {
  title: string;
  text: string;
}

export interface Tool {
  id: ToolId;
  /** Group used by the Home category filter. */
  category: ToolCategory;
  /** Task-style name, used as the page heading and card title. */
  name: string;
  seoTitle: string;
  /** One-word label for compact navigation. */
  shortName: string;
  /** Route with leading and trailing slash. */
  path: string;
  /** One-line summary shown on tool cards. */
  summary: string;
  /** Page intro and meta description. */
  description: string;
  /** The three steps from choosing an image to saving the result. */
  steps: readonly ToolStep[];
  plannedFeatures: readonly string[];
  /**
   * False while the tool is a placeholder. Unavailable tools are labeled
   * "Coming soon", marked noindex, and left out of the sitemap.
   */
  isAvailable: boolean;
}

export function getTools(locale: Locale = 'en'): readonly Tool[] {
  const t = getTranslator(locale);
  const localized: Tool[] = [
    {
      id: 'compress',
      category: 'optimize',
      name: t('compressImage'),
      seoTitle: t('compressJpgPngWebpOnline'),
      shortName: t('compress'),
      path: routes.compress,
      summary: t('reduceFileSizeKeepTheSameDimensions'),
      description: t('compressJpgPngAndWebpImagesForFree'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseAJpgPngOrWebpFileFrom') },
        { title: t('setTheQuality'), text: t('compareTheOriginalAndCompressedFileSizes') },
        { title: t('download'), text: t('saveTheSmallerFileTheDimensionsStayThe') },
      ],
      plannedFeatures: [
        t('jpgPngAndWebpInput'),
        t('adjustableQualityWhereTheFormatSupportsIt'),
        t('originalAndCompressedSizeSideBySide'),
        t('originalDimensionsPreservedByDefault'),
      ],
      isAvailable: true,
    },
    {
      id: 'resize',
      category: 'optimize',
      name: t('resizeImage'),
      seoTitle: t('resizeImagesByPixelsOnline'),
      shortName: t('resize'),
      path: routes.resize,
      summary: t('setTheWidthAndHeightInPixels'),
      description: t('resizeJpgPngAndWebpImagesToExact'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseAJpgPngOrWebpFileFrom') },
        { title: t('enterASize'), text: t('typeAWidthOrHeightTheOtherSide') },
        { title: t('download'), text: t('previewTheResultAndSaveTheResizedImage') },
      ],
      plannedFeatures: [
        t('resizeByWidthAndHeight'),
        t('aspectRatioLockedByDefault'),
        t('independentWidthAndHeightWhenUnlocked'),
        t('previewBeforeDownload'),
      ],
      isAvailable: true,
    },
    {
      id: 'crop',
      category: 'edit',
      name: t('cropImage'),
      seoTitle: t('cropImagesOnlineFreePrivate'),
      shortName: t('crop2'),
      path: routes.crop,
      summary: t('keepJustThePartYouNeed'),
      description: t('cropJpgPngAndWebpImagesOnlineFor'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseAJpgPngOrWebpFileFrom') },
        { title: t('adjustTheCrop'), text: t('dragTheAreaFreelyOrPick11') },
        { title: t('download'), text: t('previewTheResultAndSaveTheCroppedImage') },
      ],
      plannedFeatures: [
        t('interactiveCropArea'),
        t('freeformCropping'),
        t('1143And169Presets'),
        t('previewBeforeDownload'),
      ],
      isAvailable: true,
    },
    {
      id: 'convert',
      category: 'convert',
      name: t('convertImage'),
      seoTitle: t('convertJpgPngWebpOnline'),
      shortName: t('convert'),
      path: routes.convert,
      summary: t('switchBetweenJpgPngAndWebp'),
      description: t('convertJpgPngAndWebpImagesOnlineFor'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseAJpgPngOrWebpFileFrom') },
        { title: t('pickAFormat'), text: t('chooseJpgPngOrWebpAsTheOutput') },
        { title: t('download'), text: t('previewTheResultAndSaveTheConvertedFile') },
      ],
      plannedFeatures: [
        t('jpgPngAndWebpOutput'),
        t('automaticDetectionOfTheOriginalFormat'),
        t('backgroundColorChoiceWhenConvertingTransparentImagesTo'),
        t('previewBeforeDownload'),
      ],
      isAvailable: true,
    },
    {
      id: 'rotate',
      category: 'edit',
      name: t('rotateImage'),
      seoTitle: t('rotateFlipImagesOnlineFreePrivate'),
      shortName: t('rotate'),
      path: routes.rotate,
      summary: t('turnOrMirrorYourImageInAFew'),
      description: t('rotateJpgPngAndWebpImagesBy90'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseOneStillJpgPngOrWebpFrom') },
        {
          title: t('rotateOrFlip'),
          text: t('turnLeftRightOrUpsideDownOrMirror'),
        },
        {
          title: t('applyAndDownload'),
          text: t('applyYourChangesAndSaveTheFullResolution'),
        },
      ],
      plannedFeatures: [
        t('quarterTurnRotation'),
        t('horizontalAndVerticalFlips'),
        t('livePreviewAndReset'),
        t('fullResolutionDownloadInTheOriginalFormat'),
      ],
      isAvailable: true,
    },
    {
      id: 'watermark',
      category: 'edit',
      name: t('watermarkImage'),
      seoTitle: t('addTextLogoWatermarksOnlineFreePrivate'),
      shortName: t('watermark'),
      path: routes.watermark,
      summary: t('addYourTextOrLogoMakeItYours'),
      description: t('addATextOrLogoWatermarkToJpg'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseOneStillJpgPngOrWebpFrom') },
        {
          title: t('addYourWatermark'),
          text: t('typeYourTextOrChooseALogoDrag'),
        },
        {
          title: t('applyAndDownload'),
          text: t('saveTheFullResolutionImageInItsOriginal'),
        },
      ],
      plannedFeatures: [
        t('oneTextOrLogoWatermark'),
        t('dragAndKeyboardPositioning'),
        t('sizeColorAndOpacityControls'),
        t('fullResolutionDownload'),
      ],
      isAvailable: true,
    },
    {
      id: 'meme',
      category: 'create',
      name: t('memeToolName'),
      seoTitle: t('memeSeoTitle'),
      shortName: t('memeShortName'),
      path: routes.meme,
      summary: t('memeSummary'),
      description: t('memeDescription'),
      steps: [
        { title: t('memeStepChoose'), text: t('memeStepChooseText') },
        { title: t('memeStepCaption'), text: t('memeStepCaptionText') },
        { title: t('download'), text: t('memeStepDownloadText') },
      ],
      plannedFeatures: [
        t('memeFeatureCaptions'),
        t('memeFeatureLayouts'),
        t('memeFeatureTemplates'),
        t('memeFeaturePrivacy'),
      ],
      isAvailable: true,
    },
    {
      id: 'heic',
      category: 'convert',
      name: t('heicToJpg'),
      seoTitle: t('heicSeoTitle'),
      shortName: t('heicShortName'),
      path: routes.heic,
      summary: t('heicSummary'),
      description: t('heicDescription'),
      steps: [
        { title: t('heicStepSelectTitle'), text: t('heicStepSelectText') },
        { title: t('pickAFormat'), text: t('heicStepFormatText') },
        { title: t('download'), text: t('previewTheResultAndSaveTheConvertedFile') },
      ],
      plannedFeatures: [
        t('heicFeatureInput'),
        t('heicFeatureOutput'),
        t('heicFeatureQuality'),
        t('previewBeforeDownload'),
      ],
      isAvailable: true,
    },
  ];
  return localized.map((tool) => ({ ...tool, path: localePath(tool.path, locale) }));
}
export const tools = getTools();

export function getTool(id: ToolId, locale: Locale = 'en'): Tool {
  const tool = getTools(locale).find((candidate) => candidate.id === id);
  if (!tool) {
    throw new Error(`Unknown tool id: ${id}`);
  }
  return tool;
}

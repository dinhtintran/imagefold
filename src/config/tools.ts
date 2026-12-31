import { getTranslator } from '../i18n/server';
import type { Locale } from './locales';
import { localePath, routes } from './routes';
export type ToolId =
  | 'compress'
  | 'resize'
  | 'crop'
  | 'convert'
  | 'rotate'
  | 'watermark'
  | 'meme'
  | 'heic'
  | 'svg'
  | 'gif'
  | 'screenshot'
  | 'metadata'
  | 'mockup'
  | 'merge'
  | 'blur';

export type ToolCategory = 'optimize' | 'edit' | 'convert' | 'create';

export interface ToolStep {
  title: string;
  text: string;
}

export interface ToolQuestion {
  question: string;
  answer: string;
}

export interface Tool {
  id: ToolId;
  /** Group used by the Home category filter. */
  category: ToolCategory;
  /** Task-style name, used as the card title and the page heading unless `heading` is set. */
  name: string;
  /** Page heading when it should carry more search terms than the card title. */
  heading?: string;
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
  /** Label of the steps disclosure when it should name the task people search for. */
  stepsHeading?: string;
  plannedFeatures: readonly string[];
  /** Shown as the page's common questions and its FAQPage data. */
  faq?: readonly ToolQuestion[];
  /**
   * False while the tool is a placeholder. Unavailable tools are labeled
   * "Coming soon", marked noindex, and left out of the sitemap.
   */
  isAvailable: boolean;
  /** Marks the most recent tool with a "New" badge on cards and in the header menu. */
  isNew?: boolean;
}

export function getTools(locale: Locale = 'en'): readonly Tool[] {
  const t = getTranslator(locale);
  const localized: Tool[] = [
    {
      id: 'compress',
      category: 'optimize',
      name: t('compressImage'),
      heading: t('compressHeading'),
      seoTitle: t('compressJpgPngWebpOnline'),
      shortName: t('compress'),
      path: routes.compress,
      summary: t('reduceFileSizeKeepTheSameDimensions'),
      description: t('compressJpgPngAndWebpImagesForFree'),
      steps: [
        { title: t('compressStepSelect'), text: t('compressStepSelectText') },
        { title: t('setTheQuality'), text: t('compareTheOriginalAndCompressedFileSizes') },
        { title: t('download'), text: t('saveTheSmallerFileTheDimensionsStayThe') },
      ],
      plannedFeatures: [
        t('jpgPngAndWebpInput'),
        t('adjustableQualityWhereTheFormatSupportsIt'),
        t('originalAndCompressedSizeSideBySide'),
        t('originalDimensionsPreservedByDefault'),
        t('compressBatchFeature'),
      ],
      faq: [
        { question: t('faqCompressQ5'), answer: t('faqCompressA5') },
        { question: t('faqCompressQ6'), answer: t('faqCompressA6') },
        { question: t('faqCompressQ1'), answer: t('faqCompressA1') },
        { question: t('faqCompressQ2'), answer: t('faqCompressA2') },
        { question: t('faqCompressQ3'), answer: t('faqCompressA3') },
        { question: t('faqCompressQ4'), answer: t('faqCompressA4') },
      ],
      isAvailable: true,
    },
    {
      id: 'resize',
      category: 'optimize',
      name: t('resizeImage'),
      heading: t('resizeHeading'),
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
      faq: [
        { question: t('faqResizeQ1'), answer: t('faqResizeA1') },
        { question: t('faqResizeQ2'), answer: t('faqResizeA2') },
        { question: t('faqResizeQ3'), answer: t('faqResizeA3') },
        { question: t('faqResizeQ4'), answer: t('faqResizeA4') },
        { question: t('faqResizeQ5'), answer: t('faqResizeA5') },
        { question: t('faqResizeQ6'), answer: t('faqResizeA6') },
        { question: t('faqResizeQ7'), answer: t('faqResizeA7') },
      ],
      isAvailable: true,
    },
    {
      id: 'crop',
      category: 'edit',
      name: t('cropImage'),
      heading: t('cropHeading'),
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
      faq: [
        { question: t('faqCropQ1'), answer: t('faqCropA1') },
        { question: t('faqCropQ2'), answer: t('faqCropA2') },
        { question: t('faqCropQ3'), answer: t('faqCropA3') },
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
        { title: t('selectAnImage'), text: t('convertStepSelectText') },
        { title: t('pickAFormat'), text: t('chooseJpgPngOrWebpAsTheOutput') },
        { title: t('download'), text: t('previewTheResultAndSaveTheConvertedFile') },
      ],
      plannedFeatures: [
        t('jpgPngAndWebpOutput'),
        t('automaticDetectionOfTheOriginalFormat'),
        t('backgroundColorChoiceWhenConvertingTransparentImagesTo'),
        t('previewBeforeDownload'),
        t('convertBatchFeature'),
      ],
      faq: [
        { question: t('faqConvertQ1'), answer: t('faqConvertA1') },
        { question: t('faqConvertQ2'), answer: t('faqConvertA2') },
        { question: t('faqConvertQ3'), answer: t('faqConvertA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'rotate',
      category: 'edit',
      name: t('rotateImage'),
      heading: t('rotateHeading'),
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
      faq: [
        { question: t('faqRotateQ5'), answer: t('faqRotateA5') },
        { question: t('faqRotateQ1'), answer: t('faqRotateA1') },
        { question: t('faqRotateQ2'), answer: t('faqRotateA2') },
        { question: t('faqRotateQ3'), answer: t('faqRotateA3') },
        { question: t('faqRotateQ4'), answer: t('faqRotateA4') },
      ],
      isAvailable: true,
    },
    {
      id: 'watermark',
      category: 'edit',
      name: t('watermarkImage'),
      heading: t('watermarkHeading'),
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
      faq: [
        { question: t('faqWatermarkQ1'), answer: t('faqWatermarkA1') },
        { question: t('faqWatermarkQ2'), answer: t('faqWatermarkA2') },
        { question: t('faqWatermarkQ3'), answer: t('faqWatermarkA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'meme',
      category: 'create',
      name: t('memeToolName'),
      heading: t('memeHeading'),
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
      faq: [
        { question: t('faqMemeQ1'), answer: t('faqMemeA1') },
        { question: t('faqMemeQ2'), answer: t('faqMemeA2') },
        { question: t('faqMemeQ3'), answer: t('faqMemeA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'heic',
      category: 'convert',
      name: t('heicToJpg'),
      heading: t('heicHeading'),
      seoTitle: t('heicSeoTitle'),
      shortName: t('heicShortName'),
      path: routes.heic,
      summary: t('heicSummary'),
      description: t('heicDescription'),
      stepsHeading: t('heicStepsHeading'),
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
      faq: [
        { question: t('faqHeicQ4'), answer: t('faqHeicA4') },
        { question: t('faqHeicQ1'), answer: t('faqHeicA1') },
        { question: t('faqHeicQ2'), answer: t('faqHeicA2') },
        { question: t('faqHeicQ3'), answer: t('faqHeicA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'svg',
      category: 'convert',
      name: t('svgToPng'),
      seoTitle: t('svgSeoTitle'),
      shortName: t('svgShortName'),
      path: routes.svg,
      summary: t('svgSummary'),
      description: t('svgDescription'),
      stepsHeading: t('svgStepsHeading'),
      steps: [
        { title: t('svgStepSelectTitle'), text: t('svgStepSelectText') },
        { title: t('svgStepSizeTitle'), text: t('svgStepSizeText') },
        { title: t('download'), text: t('previewTheResultAndSaveTheConvertedFile') },
      ],
      plannedFeatures: [
        t('svgFeatureInput'),
        t('svgFeatureOutput'),
        t('svgFeatureSize'),
        t('previewBeforeDownload'),
      ],
      faq: [
        { question: t('faqSvgQ4'), answer: t('faqSvgA4') },
        { question: t('faqSvgQ5'), answer: t('faqSvgA5') },
        { question: t('faqSvgQ1'), answer: t('faqSvgA1') },
        { question: t('faqSvgQ2'), answer: t('faqSvgA2') },
        { question: t('faqSvgQ3'), answer: t('faqSvgA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'gif',
      category: 'convert',
      name: t('gifToJpg'),
      seoTitle: t('gifSeoTitle'),
      shortName: t('gifShortName'),
      path: routes.gif,
      summary: t('gifSummary'),
      description: t('gifDescription'),
      steps: [
        { title: t('gifStepSelectTitle'), text: t('gifStepSelectText') },
        { title: t('pickAFormat'), text: t('gifStepFormatText') },
        { title: t('download'), text: t('previewTheResultAndSaveTheConvertedFile') },
      ],
      plannedFeatures: [
        t('gifFeatureInput'),
        t('gifFeatureOutput'),
        t('gifFeatureAnimated'),
        t('previewBeforeDownload'),
      ],
      faq: [
        { question: t('faqGifQ1'), answer: t('faqGifA1') },
        { question: t('faqGifQ2'), answer: t('faqGifA2') },
        { question: t('faqGifQ3'), answer: t('faqGifA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'screenshot',
      category: 'create',
      name: t('screenshotToolName'),
      seoTitle: t('screenshotSeoTitle'),
      shortName: t('screenshotShortName'),
      path: routes.screenshot,
      summary: t('screenshotSummary'),
      description: t('screenshotDescription'),
      steps: [
        { title: t('screenshotStepAdd'), text: t('screenshotStepAddText') },
        { title: t('screenshotStepStyle'), text: t('screenshotStepStyleText') },
        { title: t('screenshotStepSave'), text: t('screenshotStepSaveText') },
      ],
      plannedFeatures: [
        t('screenshotFeatureBackgrounds'),
        t('screenshotFeatureFrames'),
        t('screenshotFeatureSizes'),
        t('screenshotFeaturePrivacy'),
      ],
      faq: [
        { question: t('faqScreenshotQ1'), answer: t('faqScreenshotA1') },
        { question: t('faqScreenshotQ2'), answer: t('faqScreenshotA2') },
        { question: t('faqScreenshotQ3'), answer: t('faqScreenshotA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'metadata',
      category: 'edit',
      name: t('metadataToolName'),
      heading: t('metadataHeading'),
      seoTitle: t('metadataSeoTitle'),
      shortName: t('metadataShortName'),
      path: routes.metadata,
      summary: t('metadataSummary'),
      description: t('metadataDescription'),
      steps: [
        { title: t('metadataStepSelectTitle'), text: t('metadataStepSelectText') },
        { title: t('metadataStepReviewTitle'), text: t('metadataStepReviewText') },
        { title: t('download'), text: t('metadataStepSaveText') },
      ],
      plannedFeatures: [
        t('metadataFeatureView'),
        t('metadataFeatureLossless'),
        t('metadataFeatureKeeps'),
        t('metadataFeaturePrivate'),
      ],
      faq: [
        { question: t('faqMetadataQ4'), answer: t('faqMetadataA4') },
        { question: t('faqMetadataQ1'), answer: t('faqMetadataA1') },
        { question: t('faqMetadataQ2'), answer: t('faqMetadataA2') },
        { question: t('faqMetadataQ3'), answer: t('faqMetadataA3') },
      ],
      isAvailable: true,
      isNew: true,
    },
    {
      id: 'mockup',
      category: 'create',
      name: t('mockupToolName'),
      seoTitle: t('mockupSeoTitle'),
      shortName: t('mockupShortName'),
      path: routes.mockup,
      summary: t('mockupSummary'),
      description: t('mockupDescription'),
      steps: [
        { title: t('mockupStepWriteTitle'), text: t('mockupStepWriteText') },
        { title: t('mockupStepStyleTitle'), text: t('mockupStepStyleText') },
        { title: t('screenshotStepSave'), text: t('mockupStepSaveText') },
      ],
      plannedFeatures: [
        t('mockupFeatureWindow'),
        t('mockupFeatureText'),
        t('mockupFeatureSizes'),
        t('mockupFeaturePrivate'),
      ],
      faq: [
        { question: t('faqMockupQ1'), answer: t('faqMockupA1') },
        { question: t('faqMockupQ2'), answer: t('faqMockupA2') },
        { question: t('faqMockupQ3'), answer: t('faqMockupA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'merge',
      category: 'create',
      name: t('mergeToolName'),
      heading: t('mergeHeading'),
      seoTitle: t('mergeSeoTitle'),
      shortName: t('mergeShortName'),
      path: routes.merge,
      summary: t('mergeSummary'),
      description: t('mergeDescription'),
      stepsHeading: t('mergeStepsHeading'),
      steps: [
        { title: t('mergeStepSelectTitle'), text: t('mergeStepSelectText') },
        { title: t('mergeStepArrangeTitle'), text: t('mergeStepArrangeText') },
        { title: t('download'), text: t('mergeStepSaveText') },
      ],
      plannedFeatures: [
        t('mergeFeatureDirection'),
        t('mergeFeatureOrder'),
        t('mergeFeatureSizes'),
        t('previewBeforeDownload'),
      ],
      faq: [
        { question: t('faqMergeQ1'), answer: t('faqMergeA1') },
        { question: t('faqMergeQ2'), answer: t('faqMergeA2') },
        { question: t('faqMergeQ3'), answer: t('faqMergeA3') },
      ],
      isAvailable: true,
    },
    {
      id: 'blur',
      category: 'edit',
      name: t('blurToolName'),
      heading: t('blurHeading'),
      seoTitle: t('blurSeoTitle'),
      shortName: t('blurShortName'),
      path: routes.blur,
      summary: t('blurSummary'),
      description: t('blurDescription'),
      stepsHeading: t('blurStepsHeading'),
      steps: [
        { title: t('selectAnImage'), text: t('chooseAJpgPngOrWebpFileFrom') },
        { title: t('blurStepAreaTitle'), text: t('blurStepAreaText') },
        { title: t('download'), text: t('blurStepSaveText') },
      ],
      plannedFeatures: [
        t('blurFeatureEffects'),
        t('blurFeatureAreas'),
        t('previewBeforeDownload'),
        t('fullResolutionDownload'),
      ],
      faq: [
        { question: t('faqBlurQ1'), answer: t('faqBlurA1') },
        { question: t('faqBlurQ2'), answer: t('faqBlurA2') },
        { question: t('faqBlurQ3'), answer: t('faqBlurA3') },
        { question: t('faqBlurQ4'), answer: t('faqBlurA4') },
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

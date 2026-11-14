export type ToolId = 'compress' | 'resize' | 'crop' | 'convert' | 'rotate' | 'watermark';

export interface ToolStep {
  title: string;
  text: string;
}

export interface Tool {
  id: ToolId;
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

export const tools: readonly Tool[] = [
  {
    id: 'compress',
    name: 'Compress image',
    seoTitle: 'Compress JPG, PNG & WebP Online',
    shortName: 'Compress',
    path: '/compress-image/',
    summary: 'Reduce file size. Keep the same dimensions.',
    description:
      'Compress JPG, PNG, and WebP on your device. Compare file sizes and adjust quality while keeping the same dimensions.',
    steps: [
      { title: 'Select an image', text: 'Choose a JPG, PNG, or WebP file from your device.' },
      { title: 'Set the quality', text: 'Compare the original and compressed file sizes.' },
      { title: 'Download', text: 'Save the smaller file. The dimensions stay the same.' },
    ],
    plannedFeatures: [
      'JPG, PNG, and WebP input',
      'Adjustable quality where the format supports it',
      'Original and compressed size, side by side',
      'Original dimensions preserved by default',
    ],
    isAvailable: true,
  },
  {
    id: 'resize',
    name: 'Resize image',
    seoTitle: 'Resize Images by Pixels Online',
    shortName: 'Resize',
    path: '/resize-image/',
    summary: 'Set the width and height in pixels.',
    description:
      'Resize JPG, PNG and WebP images to exact pixel dimensions in your browser. Keep the aspect ratio or set width and height independently. No uploads.',
    steps: [
      { title: 'Select an image', text: 'Choose a JPG, PNG, or WebP file from your device.' },
      { title: 'Enter a size', text: 'Type a width or height. The other side follows the ratio.' },
      { title: 'Download', text: 'Preview the result and save the resized image.' },
    ],
    plannedFeatures: [
      'Resize by width and height',
      'Aspect ratio locked by default',
      'Independent width and height when unlocked',
      'Preview before download',
    ],
    isAvailable: true,
  },
  {
    id: 'crop',
    name: 'Crop image',
    seoTitle: 'Crop Images Online — Free & Private',
    shortName: 'Crop',
    path: '/crop-image/',
    summary: 'Keep just the part you need.',
    description:
      'Crop JPG, PNG and WebP images online for free. Drag to crop freely or choose an aspect ratio, then download. Your images stay on your device.',
    steps: [
      { title: 'Select an image', text: 'Choose a JPG, PNG, or WebP file from your device.' },
      { title: 'Adjust the crop', text: 'Drag the area freely or pick 1:1, 4:3, or 16:9.' },
      { title: 'Download', text: 'Preview the result and save the cropped image.' },
    ],
    plannedFeatures: [
      'Interactive crop area',
      'Freeform cropping',
      '1:1, 4:3, and 16:9 presets',
      'Preview before download',
    ],
    isAvailable: true,
  },
  {
    id: 'convert',
    name: 'Convert image',
    seoTitle: 'Convert JPG, PNG & WebP Online',
    shortName: 'Convert',
    path: '/convert-image/',
    summary: 'Switch between JPG, PNG and WebP.',
    description: 'Convert images between JPG, PNG, and WebP directly in your browser.',
    steps: [
      { title: 'Select an image', text: 'Choose a JPG, PNG, or WebP file from your device.' },
      { title: 'Pick a format', text: 'Choose JPG, PNG, or WebP as the output.' },
      { title: 'Download', text: 'Preview the result and save the converted file.' },
    ],
    plannedFeatures: [
      'JPG, PNG, and WebP output',
      'Automatic detection of the original format',
      'Background color choice when converting transparent images to JPG',
      'Preview before download',
    ],
    isAvailable: true,
  },
  {
    id: 'rotate',
    name: 'Rotate image',
    seoTitle: 'Rotate & Flip Images Online — Free & Private',
    shortName: 'Rotate',
    path: '/rotate-image/',
    summary: 'Turn or mirror your image in a few clicks.',
    description:
      'Rotate JPG, PNG and WebP images by 90 or 180 degrees, or flip horizontally and vertically. Preview and download privately in your browser.',
    steps: [
      { title: 'Select an image', text: 'Choose one still JPG, PNG or WebP from your device.' },
      {
        title: 'Rotate or flip',
        text: 'Turn left, right or upside down, or mirror the image. Preview updates immediately.',
      },
      {
        title: 'Apply and download',
        text: 'Apply your changes and save the full-resolution image in its original format.',
      },
    ],
    plannedFeatures: [
      'Quarter-turn rotation',
      'Horizontal and vertical flips',
      'Live preview and reset',
      'Full-resolution download in the original format',
    ],
    isAvailable: true,
  },
  {
    id: 'watermark',
    name: 'Watermark image',
    seoTitle: 'Add Text & Logo Watermarks Online — Free & Private',
    shortName: 'Watermark',
    path: '/watermark-image/',
    summary: 'Add your text or logo. Make it yours.',
    description:
      'Add a text or logo watermark to JPG, PNG and WebP images. Adjust position, size and opacity, then download at full resolution. No uploads.',
    steps: [
      { title: 'Select an image', text: 'Choose one still JPG, PNG or WebP from your device.' },
      {
        title: 'Add your watermark',
        text: 'Type your text or choose a logo. Drag to position it and adjust size and opacity.',
      },
      {
        title: 'Apply and download',
        text: 'Save the full-resolution image in its original format.',
      },
    ],
    plannedFeatures: [
      'One text or logo watermark',
      'Drag and keyboard positioning',
      'Size, color and opacity controls',
      'Full-resolution download',
    ],
    isAvailable: true,
  },
];

export function getTool(id: ToolId): Tool {
  const tool = tools.find((candidate) => candidate.id === id);
  if (!tool) {
    throw new Error(`Unknown tool id: ${id}`);
  }
  return tool;
}

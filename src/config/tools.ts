export type ToolId = 'compress' | 'resize' | 'crop' | 'convert';

export interface ToolStep {
  title: string;
  text: string;
}

export interface Tool {
  id: ToolId;
  /** Task-style name, used as the page heading and card title. */
  name: string;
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
    shortName: 'Resize',
    path: '/resize-image/',
    summary: 'Set the width and height in pixels.',
    description:
      'Set a new width and height for any image, with the aspect ratio locked by default.',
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
    shortName: 'Crop',
    path: '/crop-image/',
    summary: 'Keep just the part you need.',
    description: 'Crop images freely or to common aspect ratios, with mouse and touch support.',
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
    isAvailable: false,
  },
  {
    id: 'convert',
    name: 'Convert image',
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
];

export function getTool(id: ToolId): Tool {
  const tool = tools.find((candidate) => candidate.id === id);
  if (!tool) {
    throw new Error(`Unknown tool id: ${id}`);
  }
  return tool;
}

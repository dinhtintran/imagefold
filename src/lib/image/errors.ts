export const imageErrorMessages = {
  choose_a_different_output_format_your_image:
    'Choose a different output format. Your image already uses this format.',
  use_whole_pixels_x_and_y_can:
    'Use whole pixels. X and Y can be 0; width and height must be positive.',
  width_and_height_must_be_at_least: 'Width and height must be at least 1 pixel.',
  keep_the_crop_inside_your_image_reduce:
    'Keep the crop inside your image. Reduce its size or move X and Y.',
  this_image_is_damaged_or_incomplete_try: 'This image is damaged or incomplete. Try another file.',
  this_image_exceeds_the_supported_size_use:
    'This image exceeds the supported size. Use an image up to 64 megapixels, with each side no longer than 16,383 pixels.',
  '16_bit_png_is_not_supported_choose':
    '16-bit PNG is not supported. Choose an 8-bit PNG, JPG, or WebP image.',
  animated_png_is_not_supported_choose_a:
    'Animated PNG is not supported. Choose a still JPG, PNG, or WebP image.',
  animated_webp_is_not_supported_choose_a:
    'Animated WebP is not supported. Choose a still JPG, PNG, or WebP image.',
  this_file_is_empty_choose_a_jpg: 'This file is empty. Choose a JPG, PNG, or WebP image.',
  this_file_exceeds_25_mb_choose_a: 'This file exceeds 25 MiB. Choose a smaller image.',
  this_file_is_not_a_supported_image:
    'This file is not a supported image. Choose a still JPG, PNG, or WebP file.',
  your_browser_cannot_process_this_image_try:
    'Your browser cannot process this image. Try a recent version of Safari, Chrome, or Firefox.',
  this_image_could_not_be_opened_it:
    'This image could not be opened. It may be damaged or use an unsupported encoding. Try another image.',
  choose_a_quality_between_1_and_100: 'Choose a quality between 1 and 100.',
  there_is_not_enough_memory_to_process:
    'There is not enough memory to process this image. Try a smaller image or close other tabs.',
  choose_a_valid_background_color: 'Choose a valid background color.',
  your_browser_could_not_save_this_image:
    'Your browser could not save this image. Try a smaller image.',
  your_browser_cannot_encode_format_images_try:
    'Your browser cannot encode {format} images. Try the same image in another browser. No format has been changed.',
  your_device_does_not_have_enough_memory:
    'Your device does not have enough memory to preview this image. Try closing other tabs or using a desktop browser.',
  your_browser_could_not_create_a_preview:
    'Your browser could not create a preview. Try another browser or a smaller image.',
  enter_a_positive_whole_number_for_both:
    'Enter a positive whole number for both width and height.',
  each_side_must_be_16_383_pixels: 'Each side must be 16,383 pixels or less.',
  the_resized_image_must_be_64_megapixels:
    'The resized image must be 64 megapixels or less. Reduce the width or height.',
  choose_a_different_size_your_image_already:
    'Choose a different size. Your image already has these dimensions.',
  resize_percentage_invalid: 'Enter a percentage greater than 0 with up to two decimal places.',
  resize_percentage_exceeds_limits:
    'This percentage exceeds 64 megapixels or 16,383 pixels per side. Choose a smaller percentage.',
  choose_a_valid_rotation: 'Choose a valid rotation.',
  rotate_or_flip_your_image_first: 'Rotate or flip your image first.',
  there_is_not_enough_memory_to_rotate:
    'There is not enough memory to rotate this image. Try a smaller image.',
  the_watermark_font_could_not_load_check:
    'The watermark font could not load. Check your connection and try again.',
  choose_valid_watermark_settings: 'Choose valid watermark settings.',
  this_text_is_too_long_for_this:
    'This text is too long for this image. Shorten it or choose a larger image.',
  your_device_could_not_create_a_preview:
    'Your device could not create a preview. Try a smaller image.',
  your_device_could_not_display_this_image:
    'Your device could not display this image. Try a smaller image.',
  add_text_or_choose_a_logo_first: 'Add text or choose a logo first.',
  meme_font_unavailable: 'The caption font could not load. Check your connection and try again.',
  meme_invalid_settings: 'Choose valid meme settings and keep each caption within 240 characters.',
  meme_output_exceeds_limits:
    'This layout exceeds 64 megapixels or 16,383 pixels per side. Use on-image captions or a smaller image.',
  meme_caption_too_long:
    'These captions do not fit this image. Shorten the text or choose a larger image.',
  meme_add_caption: 'Add a top or bottom caption first.',
  meme_template_unavailable:
    'This template could not be loaded. Try again or choose your own image.',
  heic_unsupported_file:
    'This file is not a HEIC or HEIF photo. Choose a .heic, .heif or .hif file.',
  heic_decode_failed:
    'This HEIC photo could not be decoded. It may be damaged or use an unsupported encoding. Try another photo.',
  heic_decoder_unavailable: 'The HEIC decoder could not load. Check your connection and try again.',
  svg_unsupported_file: 'This file is not a valid SVG image. Choose an .svg file.',
  svg_no_size:
    'This SVG has no size. Add a width and height or a viewBox to the file, then try again.',
  svg_external_reference:
    'This SVG loads images, fonts or styles from other files or websites, which are not supported. Embed them in the SVG and try again.',
  svg_foreign_object:
    'This SVG contains embedded HTML (foreignObject), which is not supported. Export it again without HTML content.',
  svg_render_failed:
    'This SVG could not be drawn. It may use features your browser does not support. Try another file.',
  gif_bmp_unsupported_file: 'This file is not a GIF or BMP image. Choose a .gif or .bmp file.',
  convert_unsupported_file:
    'This file is not a supported image. Choose a JPG, PNG, WebP, HEIC, SVG, GIF or BMP file.',
  bmp_decode_failed:
    'This BMP image could not be opened. It may use a rare variant; save it again as a 24-bit BMP or PNG and try again.',
  target_size_invalid: 'Enter a size between 1 KB and 25 MB.',
  target_size_png_choice:
    'PNG keeps every pixel, so the smallest file is {smallest}, over your {limit} limit. Allow JPG or smaller dimensions, or raise the limit.',
  target_size_quality_limit:
    'At the lowest quality this image is still {smallest}, over your {limit} limit. Allow a smaller width and height, or raise the limit.',
  target_size_unreachable:
    'This image could not get under {limit}. The smallest result was {smallest}. Raise the limit.',
  merge_needs_two_images: 'Add at least two images to merge.',
  hide_add_area: 'Add an area to hide first.',
} as const;
export type ImageErrorCode = keyof typeof imageErrorMessages;

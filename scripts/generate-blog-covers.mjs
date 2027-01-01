// Builds the blog covers in every language, and the tool screenshots for translated articles.
// Covers are 1200×630 PNGs: the article header and its sharing image. English screenshots and
// all measurements come from the per-article generate-blog-*.mjs scripts; this script measures
// nothing. Screenshots are taken from the live site, or SITE if set, with the same input files.
// The HEIC file is made by Apple's encoder through `sips`, so screenshots need macOS.
//   node scripts/generate-blog-covers.mjs              covers for every language
//   node scripts/generate-blog-covers.mjs --screenshots  covers and translated screenshots
import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import sharp from 'sharp';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const site = process.env.SITE ?? 'https://imagefold.site';
const asset = (folder, name) => new URL(`src/assets/blog/${folder}/${name}`, root).pathname;
const json = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const pixelWidth = (await json('src/assets/blog/reduce-pixels/measurements.json')).photo.width;

/** Cover text per article and language. Titles shrink to fit three lines. */
const covers = {
  'compress-to-kb': {
    en: [
      'STEP-BY-STEP GUIDE',
      'How to compress an image to 100 KB',
      'Get under an upload form’s limit, or 50 or 20 KB, and keep the photo sharp enough to use.',
    ],
    fr: [
      'GUIDE PAS À PAS',
      'Compresser une image à 100 ko',
      'Passer sous la limite d’un formulaire, ou 50 ou 20 ko, sans rendre la photo inutilisable.',
    ],
    es: [
      'GUÍA PASO A PASO',
      'Cómo reducir una imagen a 100 KB',
      'Pasa el límite de un formulario, o 50 o 20 KB, y mantén la foto lo bastante nítida.',
    ],
    'pt-br': [
      'GUIA PASSO A PASSO',
      'Como diminuir uma imagem para 100 KB',
      'Passe no limite de um formulário, ou 50 ou 20 KB, e mantenha a foto nítida o bastante.',
    ],
  },
  blur: {
    en: [
      'PRIVACY GUIDE',
      'How to blur a face or part of a photo',
      'On iPhone, Android, Windows, Mac or online, and why a solid cover is the only safe choice for text.',
    ],
    fr: [
      'GUIDE CONFIDENTIALITÉ',
      'Flouter un visage ou une partie d’une photo',
      'Sur iPhone, Android, Windows, Mac ou en ligne, et pourquoi seul un cache plein protège un texte.',
    ],
    es: [
      'GUÍA DE PRIVACIDAD',
      'Cómo desenfocar una cara o parte de una foto',
      'En iPhone, Android, Windows, Mac u online, y por qué solo un recuadro sólido protege un texto.',
    ],
    'pt-br': [
      'GUIA DE PRIVACIDADE',
      'Como desfocar um rosto ou parte de uma foto',
      'No iPhone, Android, Windows, Mac ou online, e por que só uma caixa sólida protege um texto.',
    ],
  },
  'side-by-side': {
    en: [
      'STEP-BY-STEP GUIDE',
      'How to put two photos side by side',
      'Online or on iPhone, Android, Windows and Mac, without stretching or cutting off either photo.',
    ],
    fr: [
      'GUIDE PAS À PAS',
      'Mettre deux photos côte à côte',
      'En ligne ou sur iPhone, Android, Windows et Mac, sans déformer ni couper les photos.',
    ],
    es: [
      'GUÍA PASO A PASO',
      'Cómo poner dos fotos juntas, lado a lado',
      'Online o en iPhone, Android, Windows y Mac, sin deformar ni recortar ninguna foto.',
    ],
    'pt-br': [
      'GUIA PASSO A PASSO',
      'Como juntar duas fotos lado a lado',
      'Online ou no iPhone, Android, Windows e Mac, sem esticar nem cortar nenhuma foto.',
    ],
  },
  watermark: {
    en: [
      'STEP-BY-STEP GUIDE',
      'How to add a watermark to a photo',
      'Text or logo, online or with the apps you already have, and what a watermark protects.',
    ],
    fr: [
      'GUIDE PAS À PAS',
      'Ajouter un filigrane sur une photo',
      'Texte ou logo, en ligne ou avec vos apps, et ce qu’un filigrane protège vraiment.',
    ],
    es: [
      'GUÍA PASO A PASO',
      'Cómo poner una marca de agua a una foto',
      'Texto o logotipo, online o con tus apps, y qué protege de verdad una marca de agua.',
    ],
    'pt-br': [
      'GUIA PASSO A PASSO',
      'Como colocar marca d’água em uma foto',
      'Texto ou logotipo, online ou com seus apps, e o que a marca d’água protege de verdade.',
    ],
  },
  'flip-image': {
    en: [
      'STEP-BY-STEP GUIDE',
      'How to flip or mirror a photo',
      'Where the flip button is on iPhone, Android, Windows and Mac, and why selfies look reversed.',
    ],
    fr: [
      'GUIDE PAS À PAS',
      'Retourner une photo en miroir',
      'Où se trouve le bouton sur iPhone, Android, Windows et Mac, et pourquoi les selfies sont inversés.',
    ],
    es: [
      'GUÍA PASO A PASO',
      'Cómo voltear una foto en espejo',
      'Dónde está el botón en iPhone, Android, Windows y Mac, y por qué los selfies salen invertidos.',
    ],
    'pt-br': [
      'GUIA PASSO A PASSO',
      'Como espelhar uma foto',
      'Onde fica o botão no iPhone, Android, Windows e Mac, e por que as selfies saem invertidas.',
    ],
  },
  'instagram-image-sizes': {
    en: [
      'SIZE GUIDE 2026',
      'Instagram image sizes',
      'Every post, Story and Reels size in pixels, and how to crop and resize your photo to fit.',
    ],
    fr: [
      'GUIDE DES TAILLES 2026',
      'Taille des images Instagram',
      'Toutes les tailles de posts, stories et Reels en pixels, et comment recadrer votre photo.',
    ],
    es: [
      'GUÍA DE TAMAÑOS 2026',
      'Tamaño de imágenes de Instagram',
      'Todos los tamaños de posts, historias y Reels en píxeles, y cómo recortar tu foto.',
    ],
    'pt-br': [
      'GUIA DE TAMANHOS 2026',
      'Tamanho de imagens do Instagram',
      'Todos os tamanhos de posts, stories e Reels em pixels, e como recortar sua foto.',
    ],
  },
  'webp-to-jpg': {
    en: [
      'STEP-BY-STEP GUIDE',
      'How to convert WebP to JPG',
      'Why images save as WebP, and how to get a JPG on Windows, Mac, iPhone or online.',
    ],
    fr: [
      'GUIDE PAS À PAS',
      'Convertir un WebP en JPG',
      'Pourquoi les images s’enregistrent en WebP, et comment obtenir un JPG sur Windows, Mac, iPhone ou en ligne.',
    ],
    es: [
      'GUÍA PASO A PASO',
      'Cómo convertir WebP a JPG',
      'Por qué las imágenes se guardan en WebP y cómo obtener un JPG en Windows, Mac, iPhone o en línea.',
    ],
    'pt-br': [
      'GUIA PASSO A PASSO',
      'Como converter WebP para JPG',
      'Por que as imagens são salvas em WebP e como ter um JPG no Windows, Mac, iPhone ou online.',
    ],
  },
  'heic-to-jpg': {
    en: [
      'STEP-BY-STEP GUIDE',
      'How to convert HEIC to JPG',
      'Open iPhone photos anywhere: on iPhone, Windows, Mac or in the browser.',
    ],
    fr: [
      'GUIDE PAS À PAS',
      'Convertir un HEIC en JPG',
      'Ouvrez vos photos d’iPhone partout : sur iPhone, Windows, Mac ou dans le navigateur.',
    ],
    es: [
      'GUÍA PASO A PASO',
      'Cómo convertir HEIC a JPG',
      'Abre las fotos del iPhone en cualquier sitio: en iPhone, Windows, Mac o en el navegador.',
    ],
    'pt-br': [
      'GUIA PASSO A PASSO',
      'Como converter HEIC para JPG',
      'Abra fotos do iPhone em qualquer lugar: no iPhone, no Windows, no Mac ou no navegador.',
    ],
  },
  'reduce-pixels': {
    en: [
      'MEASURED GUIDE',
      'How to reduce the pixel size of an image',
      'Fewer pixels, a much smaller file, and no visible loss at the size people see.',
    ],
    fr: [
      'GUIDE AVEC MESURES',
      'Réduire la taille en pixels d’une image',
      'Moins de pixels, un fichier bien plus léger, sans perte visible à la taille où on la regarde.',
    ],
    es: [
      'GUÍA CON MEDICIONES',
      'Cómo reducir los píxeles de una imagen',
      'Menos píxeles, un archivo mucho más pequeño y sin pérdida visible al tamaño en que se ve.',
    ],
    'pt-br': [
      'GUIA COM MEDIÇÕES',
      'Como reduzir os pixels de uma imagem',
      'Menos pixels, um arquivo muito menor e nenhuma perda visível no tamanho em que a imagem é vista.',
    ],
  },
  'image-formats': {
    en: [
      'THE COMPLETE GUIDE',
      'Image file formats, explained',
      'What each format is for, how it works, and which to choose.',
    ],
    fr: [
      'LE GUIDE COMPLET',
      'Les formats d’image expliqués',
      'À quoi sert chaque format, comment il fonctionne et lequel choisir.',
    ],
    es: [
      'LA GUÍA COMPLETA',
      'Formatos de imagen, explicados',
      'Para qué sirve cada formato, cómo funciona y cuál elegir.',
    ],
    'pt-br': [
      'O GUIA COMPLETO',
      'Formatos de imagem explicados',
      'Para que serve cada formato, como funciona e qual escolher.',
    ],
  },
  'remove-metadata': {
    en: [
      'PRIVACY GUIDE',
      'How to remove metadata from photos',
      'Hide where a photo was taken: in the browser, on iPhone, Android, Windows and Mac.',
    ],
    fr: [
      'GUIDE CONFIDENTIALITÉ',
      'Supprimer les métadonnées d’une photo',
      'Cachez où une photo a été prise : navigateur, iPhone, Android, Windows ou Mac.',
    ],
    es: [
      'GUÍA DE PRIVACIDAD',
      'Cómo borrar los metadatos de una foto',
      'Oculta dónde se tomó una foto: en el navegador, en iPhone, Android, Windows y Mac.',
    ],
    'pt-br': [
      'GUIA DE PRIVACIDADE',
      'Como remover os metadados de uma foto',
      'Esconda onde a foto foi tirada: no navegador, no iPhone, no Android, no Windows e no Mac.',
    ],
  },
};

/** The picture on the right of each cover; the text column is the same for all three. */
const art = {
  'compress-to-kb': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 36px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">Photo</div><div class="arrow">↓</div><div class="file to">Under 100 KB</div>
      <div class="platforms"><span>100 KB</span><span>50 KB</span><span>20 KB</span></div></div>`,
  },
  blur: {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 38px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">Photo</div><div class="arrow">↓</div><div class="file to">Face hidden</div>
      <div class="platforms"><span>Blur</span><span>Pixelate</span><span>Cover</span></div></div>`,
  },
  'side-by-side': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 38px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">2 photos</div><div class="arrow">↓</div><div class="file to">1 picture</div>
      <div class="platforms"><span>Side by side</span><span>Stacked</span><span>Gap</span></div></div>`,
  },
  watermark: {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 34px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">Photo</div><div class="arrow">↓</div><div class="file to">Watermarked</div>
      <div class="platforms"><span>Text</span><span>Logo</span><span>Opacity</span></div></div>`,
  },
  'flip-image': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 40px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">Photo</div><div class="arrow">↓</div><div class="file to">Mirrored</div>
      <div class="platforms"><span>iPhone</span><span>Android</span><span>Windows</span><span>Mac</span></div></div>`,
  },
  'instagram-image-sizes': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 34px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">Photo</div><div class="arrow">↓</div><div class="file to">1080 × 1350</div>
      <div class="platforms"><span>1:1</span><span>4:5</span><span>3:4</span><span>9:16</span></div></div>`,
  },
  'webp-to-jpg': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 46px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">WebP</div><div class="arrow">↓</div><div class="file to">JPG</div>
      <div class="platforms"><span>Windows</span><span>Mac</span><span>iPhone</span><span>Android</span></div></div>`,
  },
  'heic-to-jpg': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 46px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">HEIC</div><div class="arrow">↓</div><div class="file to">JPG</div>
      <div class="platforms"><span>iPhone</span><span>Windows</span><span>Mac</span></div></div>`,
  },
  'reduce-pixels': {
    columns: '1.25fr 1fr',
    css: `body { gap: 40px; } h1 { font-size: 64px; }
      .frames { position: relative; height: 330px; }
      .frame { position: absolute; left: 0; bottom: 0; border-radius: 18px; border: 2px solid #1f4fe0; display: flex; align-items: flex-start; justify-content: flex-end; padding: 12px 14px; box-sizing: border-box; font: 700 19px Geist; }
      .big { width: 400px; height: 330px; background: #fff; border-color: #dfe3ea; color: #5b6475; }
      .small { width: 200px; height: 165px; background: #1f4fe0; color: #fff; }`,
    html: `<div class="frames"><div class="frame big">${pixelWidth} px</div><div class="frame small">${Math.round(pixelWidth / 2)} px</div></div>`,
  },
  'image-formats': {
    columns: '1.15fr 1fr',
    css: `* { box-sizing: border-box; } body { gap: 56px; } h1 { font-size: 70px; letter-spacing: -2.6px; } p { max-width: 520px; }
      .blob { right: -140px; top: -170px; width: 560px; height: 560px; }
      .chips { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; position: relative; }
      .chip { height: 92px; border-radius: 18px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 32px Jakarta; letter-spacing: -0.6px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .chip:nth-child(even) { transform: translateY(18px); }
      .chip.hot { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }`,
    html: `<div class="chips">${['JPG', 'PNG', 'WebP', 'AVIF', 'GIF', 'SVG', 'HEIC', 'JXL']
      .map((name, i) => `<div class="chip${i === 0 ? ' hot' : ''}">${name}</div>`)
      .join('')}</div>`,
  },
  'remove-metadata': {
    columns: '1.2fr 1fr',
    css: `p { max-width: 540px; }
      .flow { position: relative; display: grid; gap: 18px; justify-items: center; }
      .file { width: 250px; height: 112px; border-radius: 20px; background: #fff; border: 1px solid #dfe3ea; display: flex; align-items: center; justify-content: center; font: 800 40px Jakarta; letter-spacing: -1px; box-shadow: 0 14px 26px -22px rgb(17 26 46 / 0.6); }
      .file.to { background: #1f4fe0; border-color: #1f4fe0; color: #fff; }
      .arrow { font: 700 44px Jakarta; color: #1f4fe0; line-height: 1; }
      .platforms { display: flex; gap: 10px; margin-top: 6px; }
      .platforms span { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #dfe3ea; font: 600 18px Geist; color: #5b6475; }`,
    html: `<div class="flow"><div class="file">JPG + GPS</div><div class="arrow">↓</div><div class="file to">JPG</div>
      <div class="platforms"><span>iPhone</span><span>Android</span><span>Windows</span><span>Mac</span></div></div>`,
  },
};

const font = async (name) =>
  (await readFile(new URL(`node_modules/@fontsource-variable/${name}`, root))).toString('base64');
const fonts = `
  @font-face { font-family: Jakarta; src: url(data:font/woff2;base64,${await font('plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2')}) format('woff2'); font-weight: 200 800; }
  @font-face { font-family: Geist; src: url(data:font/woff2;base64,${await font('geist/files/geist-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }`;
const logoMark = (await readFile(new URL('src/assets/branding/logo-mark.png', root))).toString(
  'base64',
);

async function renderCover(page, folder, locale) {
  const [eyebrow, title, subtitle] = covers[folder][locale];
  const { columns, css, html } = art[folder];
  await page.setContent(`<!doctype html><html lang="${locale}"><head><style>${fonts}
    body { margin: 0; width: 1200px; height: 630px; padding: 56px 72px; box-sizing: border-box; background: #f6f7f9; color: #111a2e; font-family: Geist, sans-serif; display: grid; grid-template-columns: ${columns}; gap: 48px; align-items: center; position: relative; overflow: hidden; }
    .blob { position: absolute; right: -150px; top: -180px; width: 580px; height: 580px; border-radius: 50%; background: #e7ecfc; }
    .brand { position: absolute; left: 72px; top: 52px; display: flex; align-items: center; gap: 12px; font: 700 26px Jakarta; }
    .brand img { width: 38px; height: 38px; }
    .eyebrow { font: 600 20px Geist; color: #1f4fe0; letter-spacing: 0.4px; margin-bottom: 18px; }
    h1 { margin: 0; font: 800 66px/1.06 Jakarta; letter-spacing: -2.4px; }
    p { margin: 22px 0 0; font-size: 25px; line-height: 1.4; color: #5b6475; max-width: 560px; }
    .url { position: absolute; left: 72px; bottom: 44px; font-size: 20px; color: #5b6475; }
    ${css}
  </style></head><body>
    <div class="blob"></div>
    <div class="brand"><img src="data:image/png;base64,${logoMark}" alt="">Imagefold</div>
    <div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div>
    ${html}
    <div class="url">imagefold.site/${locale === 'en' ? '' : `${locale}/`}blog</div>
  </body></html>`);
  await page.evaluate(() => globalThis.document.fonts.ready);
  // Longer translations keep the layout: the title shrinks until it fits in three lines.
  await page.evaluate(() => {
    const heading = globalThis.document.querySelector('h1');
    let size = parseFloat(globalThis.getComputedStyle(heading).fontSize);
    while (heading.getBoundingClientRect().height > 3 * 1.06 * size + 2 && size > 44) {
      size -= 2;
      heading.style.fontSize = `${size}px`;
    }
  });
  const name = locale === 'en' ? 'cover.png' : `cover-${locale}.png`;
  await page.screenshot({ path: asset(folder, name), type: 'png' });
  console.log(`${folder}/${name}`);
}

const messages = {};
for (const locale of ['fr', 'es', 'pt-br'])
  messages[locale] = await json(`src/i18n/${locale}.json`);

async function screenshots(browser, work) {
  // The same inputs as the English screenshots: the NASA photo as HEIC, and the full-size original.
  const source = join(work, 'source.png');
  await sharp(new URL('public/meme-templates/astronaut.jpg', root).pathname).png().toFile(source);
  const heic = join(work, 'photo.heic');
  execFileSync('sips', ['-s', 'format', 'heic', source, '--out', heic], { stdio: 'ignore' });
  const photo = join(work, 'astronaut.jpg');
  execFileSync('curl', [
    '-sfL',
    '-A',
    'blog-figure-script/1.0',
    '-o',
    photo,
    'https://upload.wikimedia.org/wikipedia/commons/9/91/Bruce_McCandless_II_during_EVA_in_1984.jpg',
  ]);

  for (const [locale, t] of Object.entries(messages)) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 900 } });
    await page.goto(`${site}/${locale}/heic-to-jpg/`);
    await page.getByRole('button', { name: t.selectImage, exact: true }).waitFor();
    await page.waitForLoadState('networkidle');
    await page.locator('input[type=file]').setInputFiles(heic);
    const convert = t.convertToFormat.replace('{format}', 'JPG');
    await page.getByRole('button', { name: convert, exact: true }).click();
    await page.getByRole('link', { name: `${t.download} JPG`, exact: true }).waitFor();
    await page.mouse.move(0, 0);
    await page
      .locator('[data-has-local-work]')
      .screenshot({ path: asset('heic-to-jpg', `heic-tool-${locale}.png`) });

    await page.goto(`${site}/${locale}/resize-image/`);
    await page.getByRole('button', { name: t.selectImage, exact: true }).waitFor();
    await page.waitForLoadState('networkidle');
    await page.locator('input[type=file]').setInputFiles(photo);
    await page.getByRole('radio', { name: t.resizeByPercentage, exact: true }).check();
    await page.getByRole('textbox', { name: t.resizePercentage, exact: true }).fill('50');
    await page.getByRole('button', { name: t.resizeImage, exact: true }).click();
    await page.getByRole('link', { name: t.downloadResizedImage, exact: true }).waitFor();
    await page.mouse.move(0, 0);
    await page
      .locator('[data-has-local-work]')
      .screenshot({ path: asset('reduce-pixels', `resize-tool-${locale}.png`) });
    await page.close();
    console.log(`screenshots ${locale}`);
  }
}

const browser = await chromium.launch();
const work = await mkdtemp(join(tmpdir(), 'imagefold-covers-'));
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  for (const folder of Object.keys(covers))
    for (const locale of Object.keys(covers[folder])) await renderCover(page, folder, locale);
  if (process.argv.includes('--screenshots')) await screenshots(browser, work);
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}

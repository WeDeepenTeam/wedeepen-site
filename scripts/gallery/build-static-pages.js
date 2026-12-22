#!/usr/bin/env node
/**
 * build-static-pages.js — reads gallery_albums + gallery_media from Supabase,
 * writes /gallery/index.html and /gallery/<slug>/index.html into the
 * wedeepen-site repo root.
 *
 * Idempotent: rewrites all gallery HTML on every run.
 *
 * Usage (from the wedeepen-site repo root):
 *   node scripts/gallery/build-static-pages.js
 *   node scripts/gallery/build-static-pages.js --album <slug>   # single album
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabase } from './lib/supabase-admin.js';
import { renderGalleryIndex } from './lib/index-template.js';
import { renderAlbumPage } from './lib/album-template.js';

const __filename = fileURLToPath(import.meta.url);
// scripts/gallery/build-static-pages.js → repo root is two levels up
const ROOT = path.resolve(path.dirname(__filename), '..', '..');
// Output paths default to the wedeepen-site layout (this repo IS wedeepen.com root).
const GALLERY_DIR = process.env.GALLERY_OUT_DIR || path.join(ROOT, 'gallery');
const SITEMAP_PATH = process.env.SITEMAP_OUT_PATH || path.join(ROOT, 'sitemap.xml');
const ALBUMS_JSON = path.join(ROOT, 'scripts', 'gallery', 'albums.json');
// URL prefix on wedeepen.com — gallery lives at /gallery (no /wedeepen/ prefix).
const URL_PREFIX = process.env.GALLERY_URL_PREFIX || '/gallery';

async function loadAlbumExtras() {
  // Per-slug map of fields that live in albums.json (not in Supabase):
  // - photographer (string)
  // - parent_event (slug, used for grouping cards on the gallery index)
  // - parent_event_title (human-readable label for the parent event)
  // - cta_label / cta_href (per-album CTA; falls back to /events/ when absent)
  // - cta_eyebrow / cta_heading / cta_body (copy for the CTA above the grid)
  // - cta_image / cta_image_alt (next-event graphic, linked, above the bottom CTA)
  // - cta_tagline (replaces the generic "next gathering is forming" line)
  // - og_image (site path to a hand-made 1200x630 JPEG share image; overrides
  //   the generated /images/og/gallery-<slug>.jpg)
  // - hidden_photos (photo file names without extension, left off the album page;
  //   the files and database rows stay, so removing a name brings a photo back)
  // - cover_photo (file name without extension; overrides the database cover)
  const raw = await fs.readFile(ALBUMS_JSON, 'utf-8');
  const data = JSON.parse(raw);
  const map = {};
  for (const a of data.albums) {
    map[a.slug] = {
      photographer: a.photographer || null,
      parent_event: a.parent_event || null,
      parent_event_title: a.parent_event_title || null,
      cover_position: a.cover_position || null,
      cta_label: a.cta_label || null,
      cta_href: a.cta_href || null,
      cta_eyebrow: a.cta_eyebrow || null,
      cta_heading: a.cta_heading || null,
      cta_body: a.cta_body || null,
      cta_image: a.cta_image || null,
      cta_image_alt: a.cta_image_alt || null,
      cta_tagline: a.cta_tagline || null,
      og_image: a.og_image || null,
      hidden_photos: a.hidden_photos || [],
      cover_photo: a.cover_photo || null,
      // Public "download originals" link: explicit originals_url wins; or set
      // originals_public: true to expose the album's Drive folder. Default: off.
      originals_url: a.originals_url
        || (a.originals_public && a.drive_folder_id
            ? `https://drive.google.com/drive/folders/${a.drive_folder_id}`
            : null),
    };
  }
  return map;
}

function parseArgs() {
  const args = { album: null };
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a === '--album') args.album = process.argv[++i];
  }
  return args;
}

async function fetchAlbums(slugFilter) {
  let query = supabase
    .from('gallery_albums')
    .select('*, cover:cover_media_id(id, full_url, thumb_url, alt_text, width, height)')
    .eq('is_published', true)
    .eq('is_archived', false)
    .order('display_order', { ascending: true })
    .order('event_date', { ascending: false, nullsFirst: false });
  if (slugFilter) query = query.eq('slug', slugFilter);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function fetchAlbumPhotos(albumId) {
  const { data, error } = await supabase
    .from('gallery_media')
    .select('id, full_url, thumb_url, alt_text, width, height, display_order')
    .eq('album_id', albumId)
    .order('display_order', { ascending: true })
    // Tie-breaker so photos sharing a display_order keep the same order (and the
    // same first photo, which is the cover) from one build to the next.
    .order('id', { ascending: true });
  if (error) throw error;
  return data;
}

async function ensureDir(dir) { await fs.mkdir(dir, { recursive: true }); }

async function writeFile(p, content) {
  await fs.writeFile(p, content, 'utf-8');
  console.log(`  ✓ ${path.relative(ROOT, p)}`);
}

const photoName = (p) => path.basename(p.full_url).replace(/\.[a-z]+$/i, '');

async function buildAlbumPage(album, extras) {
  const hidden = new Set(extras[album.slug]?.hidden_photos || []);
  const allPhotos = await fetchAlbumPhotos(album.id);
  const photos = allPhotos.filter((p) => !hidden.has(photoName(p)));
  if (allPhotos.length - photos.length !== hidden.size) {
    throw new Error(`${album.slug}: hidden_photos lists ${hidden.size} names but ${allPhotos.length - photos.length} matched`);
  }
  if (photos.length === 0) {
    console.log(`  ⊘ ${album.slug}: 0 photos; skipping page`);
    return null;
  }
  const extra = extras[album.slug] || {};
  let cover = album.cover && !hidden.has(photoName(album.cover)) ? album.cover : photos[0];
  if (extra.cover_photo) {
    cover = photos.find((p) => photoName(p) === extra.cover_photo);
    if (!cover) throw new Error(`${album.slug}: cover_photo ${extra.cover_photo} not found`);
  }
  const albumWithCover = {
    ...album,
    cover_full_url: cover.full_url,
    cover_thumb_url: cover.thumb_url,
    photographer: extra.photographer || null,
    parent_event: extra.parent_event || null,
    parent_event_title: extra.parent_event_title || null,
    cover_position: extra.cover_position || null,
    cta_label: extra.cta_label || null,
    cta_href: extra.cta_href || null,
    cta_eyebrow: extra.cta_eyebrow || null,
    cta_heading: extra.cta_heading || null,
    cta_body: extra.cta_body || null,
    cta_image: extra.cta_image || null,
    cta_image_alt: extra.cta_image_alt || null,
    cta_tagline: extra.cta_tagline || null,
    og_image: extra.og_image || null,
    originals_url: extra.originals_url || null,
  };
  const dir = path.join(GALLERY_DIR, album.slug);
  await ensureDir(dir);
  const html = renderAlbumPage(albumWithCover, photos);
  await writeFile(path.join(dir, 'index.html'), html);
  return { ...albumWithCover, photo_count: photos.length };
}

async function buildIndexPage(albumSummaries) {
  if (albumSummaries.length === 0) {
    console.log('  ⊘ No published albums; skipping gallery index');
    return;
  }
  await ensureDir(GALLERY_DIR);
  const html = renderGalleryIndex(albumSummaries);
  await writeFile(path.join(GALLERY_DIR, 'index.html'), html);
}

async function updateSitemap(albumSlugs) {
  let sitemap;
  try { sitemap = await fs.readFile(SITEMAP_PATH, 'utf-8'); }
  catch { console.log('  ⊘ No sitemap.xml; skip'); return; }

  const sitemapBase = URL_PREFIX.startsWith('/gallery') ? '' : URL_PREFIX.replace(/\/gallery$/, '');
  const galleryEntries = [
    `<url><loc>https://wedeepen.com${URL_PREFIX}/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    ...albumSlugs.map(slug =>
      `<url><loc>https://wedeepen.com${URL_PREFIX}/${slug}/</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`
    ),
  ].join('\n  ');

  const marker = '<!-- gallery:autogen -->';
  const endMarker = '<!-- /gallery:autogen -->';
  const startIdx = sitemap.indexOf(marker);
  if (startIdx !== -1) {
    const endIdx = sitemap.indexOf(endMarker, startIdx);
    if (endIdx !== -1) sitemap = sitemap.slice(0, startIdx) + sitemap.slice(endIdx + endMarker.length);
  }
  const block = `\n  ${marker}\n  ${galleryEntries}\n  ${endMarker}\n`;
  sitemap = sitemap.replace('</urlset>', `${block}</urlset>`);

  await writeFile(SITEMAP_PATH, sitemap);
}

async function main() {
  const args = parseArgs();
  console.log(`Building static gallery pages${args.album ? ` for ${args.album}` : ''}`);
  const albums = await fetchAlbums(args.album);
  if (albums.length === 0) { console.log('No albums found.'); return; }

  const extras = await loadAlbumExtras();
  const summaries = [];
  for (const album of albums) {
    const summary = await buildAlbumPage(album, extras);
    if (summary) summaries.push(summary);
  }

  if (!args.album) {
    await buildIndexPage(summaries);
    await updateSitemap(summaries.map(s => s.slug));
  }

  console.log();
  console.log(`Done. ${summaries.length} album page(s) written.`);
}

main().catch(e => { console.error(e); process.exit(1); });

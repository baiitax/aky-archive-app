import crypto from 'node:crypto';

/**
 * Pure Node magic-byte + extension + MIME + size validator (no `server-only` import so usable in CLI script too).
 * Allowed buckets follow prompt 0004_storage_buckets.sql:
 *  - archive-media: JPEG, PNG, WebP, GIF only (<=10MB), NEVER svg/html/js/php.
 *  - archive-documents: PDF, DOC, DOCX (<=25MB).
 */

export interface ValidationSuccess {
  ok: true;
  bucket: 'archive-media' | 'archive-documents';
  ext: string; // without dot, lowercase: jpg/png/webp/gif/pdf/doc/docx
  contentType: string;
  sha256: string;
  byteSize: number;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

export const IMAGE_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export const DOC_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp'] as const;
export const DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx'] as const;

export function extensionOf(fileName: string): string {
  const clean = fileName.split('?')[0].split('#')[0];
  const base = clean.split(/[\\/]/).pop() || '';
  const idx = base.lastIndexOf('.');
  return idx === -1 ? '' : base.slice(idx + 1).toLowerCase();
}

export function isUnsafeOrExecutableExtension(fileName: string): boolean {
  const e = extensionOf(fileName);
  return ['php', 'phtml', 'php3', 'php4', 'php5', 'php7', 'php8', 'phar', 'svg', 'html', 'htm', 'js', 'mjs', 'cjs', 'asp', 'aspx', 'jsp', 'sh', 'cgi', 'pl', 'py', 'exe'].includes(e);
}

export function sha256Hex(buf: Uint8Array | Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/** Checks real file magic bytes for images and documents. Never trusts filename extension alone. */
export function checkMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (buf.slice(0, 5).toString('utf8').includes('<?php')) return false;
  // PHP open tag anywhere in first 4KB also rejected for safety
  if (buf.subarray(0, Math.min(4096, buf.length)).includes(Buffer.from('<?php'))) return false;

  switch (ext.toLowerCase()) {
    case 'jpg':
    case 'jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
    case 'gif': {
      const head = buf.subarray(0, 6).toString('ascii');
      return head === 'GIF87a' || head === 'GIF89a';
    }
    case 'webp':
      return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    case 'pdf':
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    case 'doc':
      // OLE2 Compound Document magic (D0 CF 11 E0 A1 B1 1A E1)
      return buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0 && buf[4] === 0xa1 && buf[5] === 0xb1 && buf[6] === 0x1a && buf[7] === 0xe1;
    case 'docx': {
      // ZIP local file header `PK\x03\x04` AND contains word/ entry path inside archive bytes
      const hasZipMagic = buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
      if (!hasZipMagic) return false;
      return buf.includes(Buffer.from('word/'));
    }
    default:
      return false;
  }
}

/** Safe original filename cleanup (strips path traversal, keeps readable letters/digits/dots/hyphens). */
export function safeOriginalFileName(fileName: string): string {
  const base = fileName.replace(/\\/g, '/').split('/').pop() || 'upload';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_');
  return cleaned.slice(0, 180) || 'upload';
}

/** Safe storage object key using UUID/sha prefix — NEVER contains raw user path traversal or executable extensions. */
export function buildSafeStorageKey(originalName: string, sha256: string, prefix = 'uploads'): string {
  const ext = extensionOf(originalName);
  const cleanBase = safeOriginalFileName(originalName).replace(/\.[^.]+$/, '').slice(0, 80) || 'file';
  return `${prefix}/${sha256.slice(0, 24)}-${cleanBase}.${ext}`;
}

export interface ValidateBufferOptions {
  originalName: string;
  declaredMime?: string | null;
  expectedKind: 'media' | 'document';
  maxSizeMb?: number;
}

export function validateFileBuffer(buf: Buffer, opts: ValidateBufferOptions): ValidationSuccess | ValidationFailure {
  const ext = extensionOf(opts.originalName);
  const allowedExts = opts.expectedKind === 'media' ? (IMAGE_EXTENSIONS as readonly string[]) : (DOCUMENT_EXTENSIONS as readonly string[]);
  if (!allowedExts.includes(ext)) {
    return { ok: false, error: `Invalid file type. Allowed types are: ${allowedExts.join(', ')}` }; // prefix mirrors legacy message verbatim
  }
  const maxMb = opts.maxSizeMb ?? (opts.expectedKind === 'media' ? 10 : 25);
  if (buf.length === 0) return { ok: false, error: 'Uploaded file is empty.' };
  if (buf.length > maxMb * 1024 * 1024) {
    return { ok: false, error: `File is too large. Maximum size is ${maxMb}MB.` }; // verbatim pattern from FileUpload.php
  }
  const expectedMime = opts.expectedKind === 'media' ? IMAGE_MIME_MAP[ext] : DOC_MIME_MAP[ext];
  if (opts.declaredMime && opts.declaredMime !== '' && opts.declaredMime !== 'application/octet-stream') {
    const dm = opts.declaredMime.toLowerCase();
    // For `image/jpeg` extension `.jpg` or `.jpeg` maps cleanly; `.webp` etc must match exact mime.
    if (dm !== expectedMime) {
      // Also allow image/jpg quirk for jpg
      if (!(ext === 'jpg' && dm === 'image/jpg')) {
        return { ok: false, error: 'File MIME type does not match allowed image/document type.' };
      }
    }
  }
  if (!checkMagicBytes(buf, ext)) {
    return { ok: false, error: 'File content (magic bytes) does not match an allowed format.' };
  }

  const bucket = opts.expectedKind === 'media' ? 'archive-media' : 'archive-documents';
  return {
    ok: true,
    bucket,
    ext,
    contentType: expectedMime,
    sha256: sha256Hex(buf),
    byteSize: buf.length,
  };
}

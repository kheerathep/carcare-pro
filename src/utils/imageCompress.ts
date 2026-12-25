import imageCompression from 'browser-image-compression';

interface CompressOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
}

/**
 * Compresses raster image files on the client before uploading to Supabase Storage.
 * Returns the original file unchanged for PDFs, SVGs, or when compression fails.
 */
export async function compressImage(file: File, options: CompressOptions = {}): Promise<File> {
  const isCompressibleImage =
    file.type.startsWith('image/') && !file.type.includes('svg') && !file.type.includes('gif');

  if (!isCompressibleImage) {
    return file;
  }

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: options.maxSizeMB ?? 0.6,
      maxWidthOrHeight: options.maxWidthOrHeight ?? 1280,
      useWebWorker: true,
    });
    return compressed;
  } catch (error) {
    console.warn('Image compression skipped due to error:', error);
    return file;
  }
}

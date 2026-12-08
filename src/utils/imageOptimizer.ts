/**
 * Image Optimizer & Auto-Dimension Resizer
 * Automatically converts uploaded photos (from phones, cameras, or files of any size)
 * into standard showroom dimensions (max 800x800, high quality, compressed to web standards).
 */

export interface OptimizeOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  squareBox?: boolean;
  mimeType?: 'image/jpeg' | 'image/webp' | 'image/png';
}

export interface OptimizedImageResult {
  id: string;
  dataUrl: string;
  thumbnailUrl: string;
  fileName: string;
  originalSizeKb: number;
  optimizedSizeKb: number;
  width: number;
  height: number;
  isCover?: boolean;
}

const DEFAULT_OPTIONS: Required<OptimizeOptions> = {
  maxWidth: 800,
  maxHeight: 800,
  quality: 0.85,
  squareBox: false,
  mimeType: 'image/jpeg',
};

/**
 * Optimizes and resizes a single image File into standard dimensions
 */
export async function optimizeImage(
  file: File,
  customOptions?: OptimizeOptions,
): Promise<OptimizedImageResult> {
  const options = { ...DEFAULT_OPTIONS, ...customOptions };
  const originalSizeKb = Math.round(file.size / 1024);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          const { maxWidth, maxHeight, quality, mimeType, squareBox } = options;

          // Compute aspect-ratio preserved dimensions
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          // Main Standard Canvas
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas 2D context unavailable'));
            return;
          }

          if (squareBox) {
            // Standard Square Box with clean white or transparent canvas
            const boxSize = Math.max(maxWidth, maxHeight);
            canvas.width = boxSize;
            canvas.height = boxSize;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, boxSize, boxSize);

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            const offsetX = Math.round((boxSize - width) / 2);
            const offsetY = Math.round((boxSize - height) / 2);
            ctx.drawImage(img, offsetX, offsetY, width, height);
          } else {
            // Direct scaled canvas preserving natural aspect ratio
            canvas.width = width;
            canvas.height = height;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, width, height);
          }

          const dataUrl = canvas.toDataURL(mimeType, quality);

          // Fast Thumbnail Canvas (160x160)
          const thumbCanvas = document.createElement('canvas');
          const thumbCtx = thumbCanvas.getContext('2d');
          const thumbSize = 160;
          thumbCanvas.width = thumbSize;
          thumbCanvas.height = thumbSize;

          if (thumbCtx) {
            thumbCtx.imageSmoothingEnabled = true;
            thumbCtx.imageSmoothingQuality = 'high';
            // Center crop cover for thumbnail
            const scale = Math.max(
              thumbSize / img.width,
              thumbSize / img.height,
            );
            const sw = thumbSize / scale;
            const sh = thumbSize / scale;
            const sx = (img.width - sw) / 2;
            const sy = (img.height - sh) / 2;
            thumbCtx.drawImage(img, sx, sy, sw, sh, 0, 0, thumbSize, thumbSize);
          }

          const thumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.8);
          const optimizedSizeKb = Math.round(
            (dataUrl.length * (3 / 4) - 2) / 1024,
          );

          resolve({
            id: `img-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
            dataUrl,
            thumbnailUrl,
            fileName: file.name,
            originalSizeKb,
            optimizedSizeKb,
            width: canvas.width,
            height: canvas.height,
          });
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => {
        reject(new Error(`Failed to decode image: ${file.name}`));
      };

      if (e.target?.result) {
        img.src = e.target.result as string;
      }
    };

    reader.onerror = () =>
      reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/**
 * Optimizes multiple image files in parallel
 */
export async function optimizeImages(
  files: FileList | File[],
  options?: OptimizeOptions,
): Promise<OptimizedImageResult[]> {
  const fileArray = Array.from(files);
  const imageFiles = fileArray.filter((f) => f.type.startsWith('image/'));

  if (imageFiles.length === 0) return [];

  const promises = imageFiles.map((f) => optimizeImage(f, options));
  return Promise.all(promises);
}

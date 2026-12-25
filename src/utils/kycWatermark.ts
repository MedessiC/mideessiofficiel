export interface ProcessedKycFile {
  blob: Blob;
  contentType: string;
  extension: string;
  previewUrl: string | null;
  sizeKb: number;
  watermarked: boolean;
}

const MAX_DIMENSION = 1400;
const MAX_PDF_BYTES = 5 * 1024 * 1024;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Impossible de lire cette image. Essayez un fichier JPG ou PNG.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresse automatiquement une photo de pièce d'identité (4G mobile-friendly)
 * et applique un filigrane diagonal léger protégeant le client contre toute réutilisation.
 */
export async function processKycFileWithWatermark(file: File): Promise<ProcessedKycFile> {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error('Le fichier PDF dépasse 5 Mo. Compressez-le ou prenez une photo nette.');
    }
    return {
      blob: file,
      contentType: 'application/pdf',
      extension: 'pdf',
      previewUrl: null,
      sizeKb: Math.round(file.size / 1024),
      watermarked: false,
    };
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('Format non supporté. Utilisez une photo (JPG, PNG, WebP) ou un PDF.');
  }

  const img = await loadImageFromFile(file);
  const ratio = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const targetW = Math.max(320, Math.round(img.naturalWidth * ratio));
  const targetH = Math.max(220, Math.round(img.naturalHeight * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Traitement d’image indisponible sur ce navigateur.');
  }

  // Fond blanc propre (au cas où un PNG transparent est déposé)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Filigrane diagonal discret de protection client APDP
  const today = new Date().toLocaleDateString('fr-FR');
  const stamp = `USAGE EXCLUSIF CONTRAT MIDEESSI TECH SARL · ${today}`;
  const fontSize = Math.max(16, Math.round(targetW * 0.026));

  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  ctx.rotate(-Math.PI / 7);
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const stepY = Math.max(90, Math.round(fontSize * 4.2));
  for (let y = -targetH; y <= targetH; y += stepY) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.lineWidth = 2.5;
    ctx.strokeText(stamp, 0, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillText(stamp, 0, y);
  }
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) reject(new Error('Échec de compression de la pièce d’identité.'));
        else resolve(b);
      },
      'image/jpeg',
      0.84,
    );
  });

  if (blob.size > MAX_PDF_BYTES) {
    throw new Error('Image trop volumineuse après traitement. Rapprochez la caméra et réessayez.');
  }

  return {
    blob,
    contentType: 'image/jpeg',
    extension: 'jpg',
    previewUrl: URL.createObjectURL(blob),
    sizeKb: Math.round(blob.size / 1024),
    watermarked: true,
  };
}

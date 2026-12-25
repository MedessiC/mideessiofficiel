export interface ProcessedKycFile {
  blob: Blob;
  contentType: 'image/jpeg';
  extension: 'jpg';
  previewUrl: string;
  sizeKb: number;
  watermarked: true;
}

const MAX_DIMENSION = 1400;
const MAX_KYC_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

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
      reject(new Error('Impossible de lire cette image. Importez une photo nette au format JPG, PNG ou WebP.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresse automatiquement une photo de pièce d'identité (JPG, PNG ou WebP, 4G mobile-friendly)
 * et applique systématiquement un filigrane diagonal indélébile conforme APDP Bénin.
 * Les fichiers PDF sont refusés afin de garantir un filigranage APDP à 100 %.
 */
export async function processKycFileWithWatermark(file: File): Promise<ProcessedKycFile> {
  const mime = (file.type || '').toLowerCase();
  const fileName = (file.name || '').toLowerCase();

  if (mime === 'application/pdf' || fileName.endsWith('.pdf')) {
    throw new Error(
      'Les fichiers PDF ne sont pas acceptés pour les pièces d’identité afin de garantir le filigrane de protection APDP à 100 %. Prenez ou importez une photo nette (JPG, PNG ou WebP) de votre pièce.',
    );
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    throw new Error(
      'Format non supporté. Merci d’importer une photo nette de votre pièce d’identité au format JPG, PNG ou WebP (filigrane APDP appliqué automatiquement).',
    );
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

  // Filigrane diagonal indélébile de protection client APDP
  const today = new Date().toLocaleDateString('fr-FR');
  const stamp = `USAGE EXCLUSIF MIDEESSI ACCÈS — MIDEESSI TECH SARL · ${today}`;
  const fontSize = Math.max(15, Math.round(targetW * 0.023));

  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  ctx.rotate(-Math.PI / 7);
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const stepY = Math.max(90, Math.round(fontSize * 4.2));
  for (let y = -targetH; y <= targetH; y += stepY) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.strokeText(stamp, 0, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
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

  if (blob.size > MAX_KYC_BYTES) {
    throw new Error('Image trop volumineuse après traitement (max. 5 Mo). Rapprochez la caméra et réessayez.');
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

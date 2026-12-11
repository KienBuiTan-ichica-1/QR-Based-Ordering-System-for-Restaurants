import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { AppError } from '../../utils/errors';

export const DISH_UPLOAD_DIR = path.resolve(__dirname, '../../../uploads/mon');

if (!fs.existsSync(DISH_UPLOAD_DIR)) {
  fs.mkdirSync(DISH_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, DISH_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || '.jpg';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

export const dishImageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // tối đa 5 MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Chỉ chấp nhận tệp ảnh định dạng JPG, PNG hoặc WebP.',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

/**
 * Xoá tệp ảnh cũ nằm trong thư mục DISH_UPLOAD_DIR một cách an toàn (chống path traversal).
 */
export async function removeUploadedDishImage(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith('/uploads/mon/')) return;
  const filename = path.basename(imageUrl);
  if (!filename || filename === '.gitkeep') return;

  const fullPath = path.resolve(DISH_UPLOAD_DIR, filename);
  if (!fullPath.startsWith(DISH_UPLOAD_DIR)) return;

  try {
    await fs.promises.unlink(fullPath);
  } catch {
    // Bỏ qua nếu tệp không còn tồn tại trên đĩa
  }
}

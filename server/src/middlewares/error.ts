import type { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

/**
 * Middleware xử lý lỗi tập trung theo định dạng chuẩn PA3 mục 6.1:
 * { "code": "...", "message": "..." }
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: err.issues[0]?.message || 'Dữ liệu đầu vào không hợp lệ',
      details: { issues: err.issues },
    });
    return;
  }

  if (err instanceof MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Kích thước ảnh vượt quá giới hạn cho phép (tối đa 5 MB)'
        : 'Tệp tải lên không hợp lệ';
    res.status(400).json({ code: 'UPLOAD_ERROR', message });
    return;
  }

  // Lỗi ràng buộc PostgreSQL (unique violation / foreign key / check constraint)
  const pgErr = err as { code?: string; detail?: string; constraint?: string };
  if (pgErr?.code === '23505') {
    res.status(409).json({
      code: 'DUPLICATE_VALUE',
      message: 'Giá trị đã tồn tại trong hệ thống',
    });
    return;
  }
  if (pgErr?.code === '23503') {
    res.status(409).json({
      code: 'FOREIGN_KEY_VIOLATION',
      message: 'Dữ liệu đang được tham chiếu, không thể thực hiện thao tác',
    });
    return;
  }
  if (pgErr?.code === '22P02') {
    res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'Định dạng tham số không hợp lệ',
    });
    return;
  }

  // N10: Không log nội dung câu hỏi AI
  logger.error(
    {
      err,
      method: req.method,
      path: req.path,
    },
    'Unhandled server error',
  );

  res.status(500).json({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau',
  });
}

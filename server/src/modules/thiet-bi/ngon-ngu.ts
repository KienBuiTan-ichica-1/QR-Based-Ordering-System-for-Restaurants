import type { Request } from 'express';
import { z } from 'zod';

/** Hai ngôn ngữ hệ thống hỗ trợ (PA2 B8, cột THIET_BI.ngon_ngu). */
export const NGON_NGU = ['vi', 'en'] as const;
export type NgonNgu = (typeof NGON_NGU)[number];
export const soDoNgonNgu = z.enum(NGON_NGU);

/**
 * Ngôn ngữ của yêu cầu hiện tại, theo thứ tự ưu tiên:
 * tham số `lang` khách gửi → ngôn ngữ đã lưu của thiết bị → 'vi'.
 */
export const ngonNguCua = (req: Request, lang?: NgonNgu): NgonNgu =>
  lang || req.ngonNguDaLuu || 'vi';

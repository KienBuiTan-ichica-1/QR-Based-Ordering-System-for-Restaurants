import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Express 4 không tự bắt lỗi của hàm async: lỗi ném ra sẽ treo yêu cầu.
 * Bọc handler bằng hàm này để mọi lỗi đi vào errorHandler (middlewares/error.ts).
 *
 *   router.get('/', asyncHandler(async (req, res) => { ... }))
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

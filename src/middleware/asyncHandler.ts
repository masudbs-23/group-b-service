import type { RequestHandler } from "express";

export function asyncHandler(
  fn: (req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1]) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req, res)).catch(next);
  };
}

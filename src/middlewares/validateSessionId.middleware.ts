import { Request, Response, NextFunction } from "express";

export function validateSessionId(
  req: Request,
  res: Response,
  next: NextFunction
) {
  let { session_id } = req.body;

  // =========================
  // 1. CHECK EXIST & TYPE
  // =========================
  if (!session_id || typeof session_id !== "string") {
    return res.status(400).json({
      success: false,
      message: "session_id required and must be string",
    });
  }

  // =========================
  // 2. NORMALIZE
  // =========================
  // session_id = session_id
  //   .toLowerCase()
  //   .replace(/\s+/g, "")
  //   .trim();

  // simpan kembali ke request biar dipakai di controller
  req.body.session_id = session_id;

  // =========================
  // 3. VALIDATION PATTERN
  // =========================
  const isValid = /^[a-zA-Z0-9_]+$/.test(session_id);

  if (!isValid) {
    return res.status(400).json({
      success: false,
      message:
        "session_id hanya boleh a-z, 0-9, underscore (_), tanpa karakter lain",
    });
  }

  next();
}
import { Request, Response, NextFunction } from "express";

export const validateUserId = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { user_id, userId } = req.body;

    // =========================
    // 1. NORMALIZE INPUT
    // =========================
    const finalUserId = user_id || userId;

    // =========================
    // 2. VALIDATION
    // =========================
    if (!finalUserId) {
      return res.status(400).json({
        success: false,
        message: "user_id is required",
      });
    }

    if (typeof finalUserId !== "string" || finalUserId.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "user_id cannot be empty",
      });
    }

    // (optional) UUID basic validation
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(finalUserId)) {
      return res.status(400).json({
        success: false,
        message: "user_id must be a valid UUID",
      });
    }

    // =========================
    // 3. ATTACH TO REQUEST
    // =========================
    (req as any).user = {
      id: finalUserId,
    };

    return next();
  } catch (err) {
    console.error("❌ validateUserId error:", err);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
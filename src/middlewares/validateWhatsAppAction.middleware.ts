import { Request, Response, NextFunction } from "express";
import { WhatsAppAction } from "../enums/whatsapp-action.enum";

export function validateWhatsAppAction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { action } = req.body;

  // =========================
  // 1. CHECK EXIST
  // =========================
  if (!action || typeof action !== "string") {
    return res.status(400).json({
      success: false,
      message: "action is required and must be string",
      availableActions: Object.values(WhatsAppAction),
    });
  }

  // =========================
  // 2. VALIDATE ENUM
  // =========================
  const isValid = Object.values(WhatsAppAction).includes(
    action as WhatsAppAction
  );

  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: "Invalid action",
      availableActions: Object.values(WhatsAppAction),
    });
  }

  // =========================
  // 3. NORMALIZE (optional safety)
  // =========================
  req.body.action = action.toLowerCase().trim();

  next();
}
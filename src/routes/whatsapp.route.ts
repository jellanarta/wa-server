import { Router } from "express";
import { WhatsAppAction } from "../enums/whatsapp-action.enum";
import { waService } from "../services/whatsapp.service";
import path from "path";
import fs from "fs";
import { upload } from "../middlewares/upload.middleware";
import { downloadImage } from "../lib/downloadImage";
import { validateSessionId } from "../middlewares/validateSessionId.middleware";
import { validateUserId } from "../middlewares/validateUserId.middleware";

const router = Router();

/**
 * =========================
 * GET STATUS
 * =========================
 */
router.get("/", async (req, res) => {
  return res.json({
    success: true,
    status: "connected",
    timestamp: new Date(),
  });
});

/**
 * =========================
 * CRUD ACTION HANDLER
 * =========================
 */
router.post("/", upload.single("image"), validateSessionId, validateUserId, async (req, res) => {
  let tempFilePath: string | null = null;
  try {
    const { action } = req.body;
    switch (action) {
      /**
       * GET QR WITH INIT SESSION
       */
      case WhatsAppAction.GET_QR: {
        let { session_id, user_id } = req.body;
        // =========================
        // 3. ADD TIMESTAMP (ms)
        // =========================
        const finalSessionName = `${session_id}_${Date.now()}`;

        // =========================
        // 4. CREATE SESSION
        // =========================
        const qr = await waService.getQR(finalSessionName, user_id);

        return res.json({
          success: true,
          session_id: finalSessionName,
          qr,
          ready: waService.isReady(finalSessionName),
        });
      }

      /**
       * SEND TEXT
       */
      case WhatsAppAction.SEND_MESSAGE_TEXT: {
        const { session_id, phone, message } = req.body;

        const result = await waService.sendMessageText(session_id, phone, message);

        return res.json({
          success: true,
          data: result,
        });
      }

      /**
        * SEND IMAGE (FILE / URL)
        */
      case WhatsAppAction.SEND_MESSAGE_IMAGE: {
        const { image_url, phone, message, session_id } = req.body
        let imagePath: string | null = null;
        // =========================
        // 1. FILE UPLOAD (memory → save temp file)
        // =========================
        if (req.file) {
          const tmpDir = path.join(process.cwd(), "tmp");
          if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);

          const fileName = `${Date.now()}-${req.file.originalname}`;
          const filePath = path.join(tmpDir, fileName);

          fs.writeFileSync(filePath, req.file.buffer);

          imagePath = filePath;
          tempFilePath = filePath;
        }
        // =========================
        // 2. URL HANDLING (download first)
        // =========================
        if (!imagePath && image_url) {
          imagePath = await downloadImage(image_url);
          tempFilePath = imagePath;
        }

        if (!imagePath) {
          return res.status(400).json({
            success: false,
            message: "Image file or imageUrl required",
          });
        }

        // =========================
        // 3. SEND TO WHATSAPP
        // =========================
        const result = await waService.sendMessageImage(
          session_id,
          phone,
          imagePath,
          message
        );

        return res.json({
          success: true,
          data: result,
        });
      }

      /**
       * DEFAULT ERROR
       */
      default:
        return res.status(400).json({
          success: false,
          message: "Invalid action",
          availableActions: ["send", "send-image"],
        });
    }
  } catch (err) {
    console.error("❌ ERROR:", err);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

/**
 * =========================
 * UPDATE CONFIG (OPTIONAL)
 * =========================
 */
router.put("/", async (req, res) => {
  return res.json({
    success: true,
    action: "update-config",
    data: req.body,
  });
});

/**
 * =========================
 * DELETE SESSION (LOGOUT WA)
 * =========================
 */
router.delete("/", async (req, res) => {
  return res.json({
    success: true,
    action: "logout-session",
  });
});

export default router;
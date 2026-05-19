import "dotenv/config";
import express from "express";
import cors from "cors";
import whatsappRoute from "./routes/whatsapp.route";
import { waSessionRepo } from "./repositories/waSession.repository";
import { waManager } from "./managers/whatsapp.manager";
const app = express();

/* 🔥 TARUH DI SINI (PALING ATAS SETELAH IMPORT) */
process.on("unhandledRejection", (err: any) => {
  if (
    err?.message?.includes("Execution context was destroyed") ||
    err?.message?.includes("Target closed")
  ) {
    return;
  }
  console.log("⚠️ UNHANDLED REJECTION:", err);
});


process.on("uncaughtException", (err: any) => {
  if (
    err?.message?.includes("Execution context was destroyed") ||
    err?.message?.includes("Target closed")
  ) {
    return;
  }
  console.log("⚠️ UNCAUGHT EXCEPTION:", err);
});

/**
 * 🔥 AUTO RESTORE SESSION (INI YANG SEBELUMNYA BELUM ADA)
 */
async function restoreSessions() {
  try {
    console.log("♻️ RESTORING SESSIONS...");

    const sessions = await waSessionRepo.getReadySessions();

    for (const s of sessions) {
      try {
        console.log("♻️ RESTORE:", s.session_id);

        await waManager.createSession(s.session_id,s.user_id); // 🔥 FIX UTAMA

        console.log("✅ READY:", s.session_id);
      } catch (err) {
        console.log("❌ FAILED RESTORE:", s.session_id, err);
      }
    }

    console.log("✅ RESTORE DONE");
  } catch (err) {
    console.log("❌ RESTORE ERROR:", err);
  }
}

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "OK",
    message: "WA Server ESM Running 🚀",
  });
});

app.use("/api/whatsapp", whatsappRoute)

const PORT = process.env.PORT || 3001;

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  // ⬇️ INI PENTING BANGET
  await restoreSessions();
});
import { Client, LocalAuth } from "whatsapp-web.js";
import fs from "fs";
import path from "path";
import { waSessionRepo } from "../repositories/waSession.repository";
import { MessageMedia } from "whatsapp-web.js";

type Session = {
  client: Client;
  qr: string | null;
  isReady: boolean;
  destroyed: boolean;
};

class WhatsAppManager {
  private sessions = new Map<string, Session>();

  createSession(session_id: string, merchant_id: string) {
    if (this.sessions.has(session_id)) {
      return this.sessions.get(session_id);
    }

    const client = new Client({
      authStrategy: new LocalAuth({
        clientId: session_id,
        dataPath: "./.wwebjs_auth",
      }),
      puppeteer: {
        headless: true,
        args: ["--no-sandbox"],
      },
    });

    const session: Session = {
      client,
      qr: null,
      isReady: false,
      destroyed: false,
    };

    this.sessions.set(session_id, session);

    client.on("qr", async (qr) => {
      console.log("📲 QR:", session_id);
      session.qr = qr;

      await waSessionRepo.upsert(session_id, merchant_id, {
        status: "QR",
      });
    });

    client.on("ready", async () => {
      console.log("⚡ READY EVENT:", session_id);

      try {
        const selfId = client.info.wid._serialized;

        // 🔥 ping ke diri sendiri untuk memastikan engine siap
        await client.sendMessage(selfId, "ping");

        session.isReady = true;
        session.qr = null;

        await waSessionRepo.upsert(session_id, merchant_id, {
          phone: client.info.wid.user,
          status: "READY",
        });

        console.log("✅ SESSION FULLY READY:", session_id);
      } catch (err) {
        console.log("⚠️ NOT FULLY READY:", session_id);

        // retry 1x setelah delay
        setTimeout(() => {
          this.createSession(session_id, merchant_id);
        }, 3000);
      }
    });

    client.on("disconnected", async () => {
      console.log("❌ DISCONNECTED:", session_id);

      await waSessionRepo.updateStatus(session_id, merchant_id, "DISCONNECTED");

      try {
        await client.destroy();
      } catch { }

      const sessionPath = path.join(
        process.cwd(),
        ".wwebjs_auth",
        session_id
      );

      fs.rmSync(sessionPath, { recursive: true, force: true });

      this.sessions.delete(session_id);
    });

    client.initialize();

    return session;
  }

  getQR(session_id: string) {
    return this.sessions.get(session_id)?.qr;
  }

  isReady(session_id: string) {
    return this.sessions.get(session_id)?.isReady;
  }

  async sendMessageText(session_id: string, phone: string, message: string) {
    const session = this.sessions.get(session_id);

    if (!session || !session.isReady) {
      console.log({ session })
      throw new Error("Session not ready");
    }

    // 🔥 NORMALIZE NOMOR
    const cleanPhone = phone
      .replace(/\D/g, "")   // hapus non angka
      .replace(/^0/, "62"); // 0 → 62

    const chatId = `${cleanPhone}@c.us`;

    try {
      return await session.client.sendMessage(chatId, message);
    } catch (err) {
      console.log("❌ SEND ERROR:", err);
      throw err;
    }
  }

  async sendMessageImage(
    session_id: string,
    phone: string,
    imagePathOrUrl: string,
    caption?: string
  ) {
    const session = this.sessions.get(session_id);
    console.log({ session })
    console.log({ session_id })
    if (!session || !session.isReady) {
      throw new Error("Session not ready");
    }

    // normalize nomor
    const cleanPhone = phone
      .replace(/\D/g, "")
      .replace(/^0/, "62");

    const chatId = `${cleanPhone}@c.us`;

    try {
      let media: MessageMedia;

      // kalau URL
      if (imagePathOrUrl.startsWith("http")) {
        media = await MessageMedia.fromUrl(imagePathOrUrl);
      } else {
        // kalau file lokal
        const fullPath = path.resolve(imagePathOrUrl);
        media = MessageMedia.fromFilePath(fullPath);
      }

      return await session.client.sendMessage(chatId, media, {
        caption: caption || "",
      });
    } catch (err) {
      console.log("❌ SEND IMAGE ERROR:", err);
      throw err;
    }
  }
}

export const waManager = new WhatsAppManager();
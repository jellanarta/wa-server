import { waManager } from "../managers/whatsapp.manager";

class WhatsAppService {
  async getQR(session_id: string,user_id:string) {
    waManager.createSession(session_id,user_id);

    return new Promise((resolve) => {
      let time = 0;

      const interval = setInterval(() => {
        const qr = waManager.getQR(session_id);
        const ready = waManager.isReady(session_id);
        if (qr) {
          clearInterval(interval);
          resolve(qr);
        }
        if (ready) {
          clearInterval(interval);
          resolve(null);
        }
        time += 500;
        if (time > 30000) {
          clearInterval(interval);
          resolve(null);
        }
      }, 500);
    });
  }

  sendMessageText(session_id: string, phone: string, message: string) {
    return waManager.sendMessageText(session_id, phone, message);
  }

  // 🔥 TAMBAHAN BARU
  sendMessageImage(
    session_id: string,
    phone: string,
    imagePathOrUrl: string,
    caption?: string
  ) {
    return waManager.sendMessageImage(
      session_id,
      phone,
      imagePathOrUrl,
      caption
    );
  }

  isReady(session_id: string) {
    return waManager.isReady(session_id);
  }
}

export const waService = new WhatsAppService();
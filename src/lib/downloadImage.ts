import axios from "axios";
import fs from "fs";
import path from "path";

export async function downloadImage(url: string): Promise<string> {
  const fileName = `${Date.now()}-${Math.random()
    .toString(36)
    .substring(7)}.jpg`;

  const filePath = path.join(process.cwd(), "tmp", fileName);

  const response = await axios({
    url,
    method: "GET",
    responseType: "stream",
  });

  const writer = fs.createWriteStream(filePath);

  response.data.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on("finish", () => resolve(filePath));
    writer.on("error", reject);
  });
}
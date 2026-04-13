import { exec } from "child_process";
import path from "path";
import fs from "fs-extra";

export const convertPdfToImages = async (pdfPath, outputDir) => {
  await fs.ensureDir(outputDir);

  return new Promise((resolve, reject) => {
    const command = `pdftoppm -png "${pdfPath}" "${path.join(outputDir, "page")}"`;

    exec(command, (error) => {
      if (error) return reject(error);
      resolve();
    });
  });
};
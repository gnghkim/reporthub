import fs from "node:fs";
import path from "node:path";
import { FILES_DIR } from "./db";

export function reportFilePath(filename: string): string {
  // basename으로 경로 조작(../) 차단
  return path.join(FILES_DIR, path.basename(filename));
}

export async function saveReportFile(filename: string, data: Buffer): Promise<void> {
  await fs.promises.writeFile(reportFilePath(filename), data);
}

export async function readReportFile(filename: string): Promise<Buffer | null> {
  try {
    return await fs.promises.readFile(reportFilePath(filename));
  } catch {
    return null;
  }
}

export async function deleteReportFile(filename: string): Promise<void> {
  try {
    await fs.promises.unlink(reportFilePath(filename));
  } catch {
    // 파일이 이미 없으면 무시
  }
}

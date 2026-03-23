import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import fs from "fs/promises";
import path from "path";
import os from "os";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const tempDir = os.tmpdir();
    
    const uniqueId = Date.now().toString();
    const inputPath = path.join(tempDir, `input_${uniqueId}.docx`);
    const outputPath = path.join(tempDir, `output_${uniqueId}.docx`);

    await fs.writeFile(inputPath, buffer);

    const scriptPath = path.join(process.cwd(), "scripts", "furigana_engine.py");
    
    await new Promise<void>((resolve, reject) => {
      exec(`python "${scriptPath}" "${inputPath}" "${outputPath}"`, (error, stdout, stderr) => {
        if (error) {
          console.error("Python processing error:", stderr);
          reject(error);
        } else {
          resolve();
        }
      });
    });

    const resultBuffer = await fs.readFile(outputPath);
    
    await fs.unlink(inputPath).catch(() => {});
    await fs.unlink(outputPath).catch(() => {});

    const encodedName = encodeURIComponent(file.name);
    return new NextResponse(resultBuffer, {
      headers: {
        "Content-Disposition": `attachment; filename*=UTF-8''ruby_${encodedName}`,
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import crypto from "crypto";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate type: JPG, PNG, WebP, PDF
    const validTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Only JPG, PNG, WebP, and PDF receipts are allowed." },
        { status: 400 }
      );
    }

    // Validate size: max 5MB
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds 5MB limit" },
        { status: 400 }
      );
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 1. Primary: Upload to Cloudinary if credentials are configured
    if (cloudName && apiKey && apiSecret) {
      try {
        const timestamp = Math.round(Date.now() / 1000);
        const folder = `receipts/${user.associationCode || "general"}`;

        // Sorted alphabetical signature for Cloudinary: folder & timestamp
        const stringToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash("sha1").update(stringToSign).digest("hex");

        const cloudFormData = new FormData();
        const blob = new Blob([buffer], { type: file.type });
        cloudFormData.append("file", blob, file.name);
        cloudFormData.append("api_key", apiKey);
        cloudFormData.append("timestamp", timestamp.toString());
        cloudFormData.append("folder", folder);
        cloudFormData.append("signature", signature);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
          {
            method: "POST",
            body: cloudFormData,
          }
        );

        if (cloudRes.ok) {
          const cloudData = await cloudRes.json();
          if (cloudData.secure_url) {
            return NextResponse.json({
              url: cloudData.secure_url,
              fileName: file.name,
              fileType: file.type,
              fileSize: file.size,
            });
          }
        } else {
          const errData = await cloudRes.json().catch(() => ({}));
          console.error("Cloudinary upload returned error:", errData);
        }
      } catch (cloudErr) {
        console.error("Cloudinary upload failed, falling back to local storage:", cloudErr);
      }
    }

    // 2. Secondary fallback: Save locally in public/uploads/
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const extension = path.extname(file.name) || (file.type === "application/pdf" ? ".pdf" : ".jpg");
      const safeFilename = `receipt-${Date.now()}-${Math.random().toString(36).substring(2, 8)}${extension}`;
      const filePath = path.join(uploadsDir, safeFilename);

      fs.writeFileSync(filePath, buffer);

      return NextResponse.json({
        url: `/uploads/${safeFilename}`,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      });
    } catch (fsErr) {
      console.error("Local file save failed:", fsErr);
    }

    // 3. Last-resort fallback for constrained environments
    const base64Data = `data:${file.type};base64,${buffer.toString("base64")}`;
    return NextResponse.json({
      url: base64Data,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    });
  } catch (err: any) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: err?.message || "Upload failed" }, { status: 500 });
  }
}

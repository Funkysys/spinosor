import cloudinary from "@/lib/cloudinary";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: "albums" },
        (error, result) => {
          if (error) reject(new Error(`Cloudinary Upload Error: ${error.message}`));
          else resolve(result);
        }
      );
      uploadStream.end(buffer);
    });

    if (uploadResult && "secure_url" in uploadResult) {
      return NextResponse.json({ url: uploadResult.secure_url });
    } else {
      return NextResponse.json(
        { error: "Upload to Cloudinary failed" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

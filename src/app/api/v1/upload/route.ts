import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import sharp from "sharp";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll("file") as File[];
    
    if (files.length === 0) {
      return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
    }

    const uploadedUrls: string[] = [];

    // Check if Supabase is configured
    const useSupabase = 
      process.env.SUPABASE_URL && 
      process.env.SUPABASE_ANON_KEY && 
      process.env.SUPABASE_URL !== "https://your-supabase-project.supabase.co" &&
      process.env.SUPABASE_ANON_KEY !== "your-supabase-anon-key";

    for (const file of files) {
      // Validate file size (5MB = 5 * 1024 * 1024 bytes)
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: `File ${file.name} exceeds 5MB limit` }, { status: 400 });
      }

      // Validate file type (images only)
      if (!file.type.startsWith("image/")) {
        return NextResponse.json({ error: `File ${file.name} is not an image` }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      
      // Compress the image using sharp
      let compressedBuffer: any = buffer;
      let targetExt = path.extname(file.name);
      let contentType = file.type;
      
      try {
        compressedBuffer = await sharp(buffer)
          .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 80, progressive: true })
          .toBuffer();
        targetExt = ".jpg";
        contentType = "image/jpeg";
      } catch (sharpError) {
        console.error("Failed to compress image with sharp, using original buffer:", sharpError);
      }

      const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${targetExt}`;
 
      if (useSupabase) {
        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_ANON_KEY!
        );
 
        const { error } = await supabase.storage
          .from("maintenance-photos")
          .upload(uniqueFilename, compressedBuffer, {
            contentType: contentType,
            cacheControl: "3600",
          });
 
        if (error) {
          throw new Error(`Supabase upload error: ${error.message}`);
        }
 
        const { data: publicUrlData } = supabase.storage
          .from("maintenance-photos")
          .getPublicUrl(uniqueFilename);
 
        uploadedUrls.push(publicUrlData.publicUrl);
      } else {
        // Fallback to local file system upload
        const uploadDir = path.join(process.cwd(), "public", "uploads");
        await fs.mkdir(uploadDir, { recursive: true });
        
        const filePath = path.join(uploadDir, uniqueFilename);
        await fs.writeFile(filePath, compressedBuffer);
        
        uploadedUrls.push(`/uploads/${uniqueFilename}`);
      }
    }

    return NextResponse.json({ urls: uploadedUrls });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Failed to upload files" }, { status: 500 });
  }
}

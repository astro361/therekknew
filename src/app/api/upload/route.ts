import { NextRequest, NextResponse } from "next/server";
import { uploadToVault } from "@/lib/telegramStorage";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("video") as File;
    const title = formData.get("title") as string || file.name;
    const description = formData.get("description") as string || "No description provided";

    // 1. Basic Validation
    if (!file) {
      return NextResponse.json({ error: "No video file found in request" }, { status: 400 });
    }

    console.log(`Starting upload for: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);

    // 2. Convert File to Buffer for the Telegram library
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 3. Upload to Telegram (Returns the unique Telegram File ID)
    // This uses your API_ID and API_HASH from .env.local
    const telegramFileId = await uploadToVault(buffer, file.name);

    if (!telegramFileId) {
      throw new Error("Telegram upload failed to return a File ID");
    }

    // 4. Initialize Supabase Server Client
    const supabase = await createClient();

    // 5. Save the Telegram reference into your 'videos' table
    const { data, error: dbError } = await supabase
      .from("videos")
      .insert([
        {
          title: title,
          description: description,
          telegram_file_id: telegramFileId, // Matches your new SQL column
          file_size: file.size,
          created_at: new Date().toISOString(),
        },
      ])
      .select();

    if (dbError) {
      console.error("Database Error:", dbError.message);
      return NextResponse.json({ error: "Uploaded to Telegram, but failed to save to Database" }, { status: 500 });
    }

    // 6. Return Success
    console.log("Upload & Database Sync Complete!");
    return NextResponse.json({
      success: true,
      message: "Video is now safely in your Vault",
      data: data[0]
    });

  } catch (error: any) {
    console.error("Critical Upload Error:", error.message);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

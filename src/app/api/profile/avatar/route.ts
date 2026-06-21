import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("avatar") as File | null;

    if (!file || !file.type.startsWith("image/")) {
      return Response.json({ error: "Invalid image file" }, { status: 400 });
    }

    if (file.size > 2 * 1024 * 1024) {
      return Response.json({ error: "File too large (max 2MB)" }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filename = `${user.id}-${Date.now()}.${ext}`;
    const avatarDir = path.join(process.cwd(), "public", "avatars");

    await mkdir(avatarDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(avatarDir, filename), buffer);

    const avatarUrl = `/avatars/${filename}`;
    await db.user.update({
      where: { id: user.id },
      data: { avatar: avatarUrl },
    });

    return Response.json({ avatar: avatarUrl });
  } catch (error) {
    console.error("Avatar upload error:", error);
    return Response.json({ error: "Failed to upload avatar" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await db.user.update({
      where: { id: user.id },
      data: { avatar: null },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Avatar delete error:", error);
    return Response.json({ error: "Failed to delete avatar" }, { status: 500 });
  }
}

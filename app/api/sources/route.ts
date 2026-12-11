import { NextRequest, NextResponse } from "next/server";
import {
  getNotebookSources,
  insertNotebookSource,
  updateNotebookSource,
  deleteNotebookSource,
} from "@/lib/db";

export async function GET() {
  try {
    const sources = await getNotebookSources();
    return NextResponse.json({ sources });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch notebook sources", details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      title,
      content,
      source_type = "note",
      image_data = null,
    } = body;

    if (!title || (!content && !image_data)) {
      return NextResponse.json(
        { error: "Title and content (or image_data) are required" },
        { status: 400 }
      );
    }

    const id = await insertNotebookSource({
      title: title.trim(),
      content: (content || "").trim(),
      source_type,
      image_data,
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create notebook source", details: String(error) },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, title, content } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const success = await updateNotebookSource(Number(id), { title, content });
    return NextResponse.json({ success });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update notebook source", details: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing source id" }, { status: 400 });
    }

    const success = await deleteNotebookSource(Number(id));
    return NextResponse.json({ success });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete notebook source", details: String(error) },
      { status: 500 }
    );
  }
}


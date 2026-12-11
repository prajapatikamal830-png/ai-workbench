import { NextRequest, NextResponse } from "next/server";
import {
  getPromptRuns,
  insertPromptRun,
  deletePromptRun,
  clearPromptRuns,
} from "@/lib/db";

export async function GET() {
  try {
    const runs = await getPromptRuns(40);
    return NextResponse.json({ runs });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch prompt history", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      model = "moondream:latest",
      system_prompt = null,
      user_prompt,
      response,
      temperature = 0.7,
      tokens_per_sec = 0,
      duration_ms = 0,
    } = body;

    if (!user_prompt || !response) {
      return NextResponse.json(
        { error: "user_prompt and response are required" },
        { status: 400 }
      );
    }

    const id = await insertPromptRun({
      model,
      system_prompt,
      user_prompt,
      response,
      temperature,
      tokens_per_sec,
      duration_ms,
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to save prompt run", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const idParam = url.searchParams.get("id");
    const clearAll = url.searchParams.get("clearAll") === "true";

    if (clearAll) {
      await clearPromptRuns();
      return NextResponse.json({ success: true, message: "History cleared" });
    }

    if (idParam) {
      const id = parseInt(idParam, 10);
      if (isNaN(id)) {
        return NextResponse.json({ error: "Invalid id" }, { status: 400 });
      }
      const deleted = await deletePromptRun(id);
      return NextResponse.json({ success: deleted });
    }

    // Also support JSON body if passed
    try {
      const body = await req.json();
      if (body.clearAll) {
        await clearPromptRuns();
        return NextResponse.json({ success: true, message: "History cleared" });
      }
      if (body.id) {
        const deleted = await deletePromptRun(Number(body.id));
        return NextResponse.json({ success: deleted });
      }
    } catch {
      // Body might be empty
    }

    return NextResponse.json({ error: "Specify id or clearAll=true" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete history", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

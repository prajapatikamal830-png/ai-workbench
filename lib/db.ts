import { createClient } from "@libsql/client";

export const client = createClient({
  url: "file:workbench.db",
});

let initPromise: Promise<void> | null = null;

export async function initDb() {
  if (!initPromise) {
    initPromise = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS prompt_runs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          model TEXT NOT NULL,
          system_prompt TEXT,
          user_prompt TEXT NOT NULL,
          response TEXT NOT NULL,
          temperature REAL DEFAULT 0.7,
          tokens_per_sec REAL DEFAULT 0,
          duration_ms INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS notebook_sources (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          source_type TEXT DEFAULT 'note',
          image_data TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
    })();
  }
  await initPromise;
  return client;
}

export interface PromptRun {
  id: number;
  model: string;
  system_prompt: string | null;
  user_prompt: string;
  response: string;
  temperature: number;
  tokens_per_sec: number;
  duration_ms: number;
  created_at: string;
}

export async function getPromptRuns(limit = 40): Promise<PromptRun[]> {
  await initDb();
  const result = await client.execute({
    sql: `SELECT id, model, system_prompt, user_prompt, response, temperature, tokens_per_sec, duration_ms, created_at 
          FROM prompt_runs 
          ORDER BY id DESC 
          LIMIT ?`,
    args: [limit],
  });

  return result.rows.map((row) => ({
    id: Number(row.id),
    model: String(row.model ?? ""),
    system_prompt: row.system_prompt !== null ? String(row.system_prompt) : null,
    user_prompt: String(row.user_prompt ?? ""),
    response: String(row.response ?? ""),
    temperature: Number(row.temperature ?? 0.7),
    tokens_per_sec: Number(row.tokens_per_sec ?? 0),
    duration_ms: Number(row.duration_ms ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
  }));
}

export async function insertPromptRun(data: {
  model: string;
  system_prompt?: string | null;
  user_prompt: string;
  response: string;
  temperature: number;
  tokens_per_sec?: number;
  duration_ms?: number;
}): Promise<number> {
  await initDb();
  const result = await client.execute({
    sql: `INSERT INTO prompt_runs (model, system_prompt, user_prompt, response, temperature, tokens_per_sec, duration_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      data.model,
      data.system_prompt ?? null,
      data.user_prompt,
      data.response,
      data.temperature ?? 0.7,
      data.tokens_per_sec ?? 0,
      data.duration_ms ?? 0,
    ],
  });

  return Number(result.lastInsertRowid ?? 0);
}

export async function deletePromptRun(id: number): Promise<boolean> {
  await initDb();
  const result = await client.execute({
    sql: `DELETE FROM prompt_runs WHERE id = ?`,
    args: [id],
  });
  return result.rowsAffected > 0;
}

export async function clearPromptRuns(): Promise<boolean> {
  await initDb();
  await client.execute(`DELETE FROM prompt_runs`);
  return true;
}

export interface NotebookSource {
  id: number;
  title: string;
  content: string;
  source_type: "note" | "handwritten" | "document";
  image_data?: string | null;
  created_at: string;
}

export async function getNotebookSources(): Promise<NotebookSource[]> {
  await initDb();
  const result = await client.execute({
    sql: `SELECT id, title, content, source_type, image_data, created_at
          FROM notebook_sources
          ORDER BY id DESC`,
    args: [],
  });

  return result.rows.map((row) => ({
    id: Number(row.id),
    title: String(row.title ?? "Untitled Note"),
    content: String(row.content ?? ""),
    source_type: (row.source_type as "note" | "handwritten" | "document") ?? "note",
    image_data: row.image_data ? String(row.image_data) : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  }));
}

export async function insertNotebookSource(data: {
  title: string;
  content: string;
  source_type?: "note" | "handwritten" | "document";
  image_data?: string | null;
}): Promise<number> {
  await initDb();
  const result = await client.execute({
    sql: `INSERT INTO notebook_sources (title, content, source_type, image_data)
          VALUES (?, ?, ?, ?)`,
    args: [
      data.title,
      data.content,
      data.source_type ?? "note",
      data.image_data ?? null,
    ],
  });

  return Number(result.lastInsertRowid ?? 0);
}

export async function updateNotebookSource(
  id: number,
  data: { title?: string; content?: string }
): Promise<boolean> {
  await initDb();
  const sets: string[] = [];
  const args: (string | number)[] = [];

  if (data.title !== undefined) {
    sets.push("title = ?");
    args.push(data.title);
  }
  if (data.content !== undefined) {
    sets.push("content = ?");
    args.push(data.content);
  }

  if (sets.length === 0) return false;
  args.push(id);

  const result = await client.execute({
    sql: `UPDATE notebook_sources SET ${sets.join(", ")} WHERE id = ?`,
    args,
  });

  return result.rowsAffected > 0;
}

export async function deleteNotebookSource(id: number): Promise<boolean> {
  await initDb();
  const result = await client.execute({
    sql: `DELETE FROM notebook_sources WHERE id = ?`,
    args: [id],
  });
  return result.rowsAffected > 0;
}

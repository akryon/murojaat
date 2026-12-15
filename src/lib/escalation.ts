import { CATEGORIES, placeLabel, type Category, type Priority } from "./domain";
import { getSql, markPgFailed, ready } from "./db";
import {
  jsonAddOutbox,
  mirrorUpsertOutbox,
  readMirror,
  type StoredOutbox,
} from "./json-store";

export type OutboxEntry = {
  id: number;
  issue_id: number;
  channel: string;
  status: string;
  payload: Record<string, unknown>;
  error: string | null;
  created_at: Date;
  sent_at: Date | null;
};

function toOutboxEntry(row: StoredOutbox): OutboxEntry {
  return {
    id: row.id,
    issue_id: row.issue_id,
    channel: row.channel,
    status: row.status,
    payload: row.payload,
    error: row.error,
    created_at: new Date(row.created_at),
    sent_at: row.sent_at ? new Date(row.sent_at) : null,
  };
}

export type EscalationTarget = {
  id: number;
  district: string;
  category: string;
  priority: Priority;
  title_ru: string;
  title_uz: string;
  report_count: number;
  due_at: Date | string;
};

export async function dispatchEscalation(issue: EscalationTarget): Promise<OutboxEntry> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.HOKIMIYAT_CHAT_ID?.trim();
  const cat = CATEGORIES[issue.category as Category]?.name.ru ?? issue.category;
  const place = placeLabel(issue.district, "ru");
  const dueIso = issue.due_at instanceof Date ? issue.due_at.toISOString() : String(issue.due_at);

  const payload: Record<string, unknown> = {
    issue_id: issue.id,
    district: issue.district,
    place,
    category: issue.category,
    priority: issue.priority,
    title_ru: issue.title_ru,
    report_count: issue.report_count,
    due_at: dueIso,
  };

  let status: "sent" | "failed" | "logged_local" = "logged_local";
  let error: string | null = null;
  let sentAt: Date | null = null;

  if (token && chatId) {
    const text = [
      `⚠️ Просрочка SLA по обращению #${issue.id}`,
      `Место: ${place}`,
      `Категория: ${cat} (${issue.priority})`,
      `Проблема: ${issue.title_ru}`,
      `Обращений: ${issue.report_count}`,
    ].join("\n");

    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        status = "sent";
        sentAt = new Date();
      } else {
        status = "failed";
        error = `HTTP ${res.status}`;
      }
    } catch (err) {
      status = "failed";
      error = err instanceof Error ? err.message : String(err);
    }
  }

  const now = new Date();

  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        const [inserted] = await client<{
          id: number;
          issue_id: number;
          channel: string;
          status: string;
          payload: Record<string, unknown>;
          error: string | null;
          created_at: Date;
          sent_at: Date | null;
        }[]>`
          insert into escalation_outbox (issue_id, channel, status, payload, error, created_at, sent_at)
          values (${issue.id}, 'telegram', ${status}, ${client.json(payload as never)}, ${error}, ${now}, ${sentAt})
          returning id, issue_id, channel, status, payload, error, created_at, sent_at`;
        if (inserted) {
          mirrorUpsertOutbox({
            id: inserted.id,
            issue_id: inserted.issue_id,
            channel: inserted.channel,
            status: inserted.status,
            payload: inserted.payload,
            error: inserted.error,
            created_at: inserted.created_at.toISOString(),
            sent_at: inserted.sent_at ? inserted.sent_at.toISOString() : null,
          });
          return inserted;
        }
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const stored = jsonAddOutbox({
    issue_id: issue.id,
    channel: "telegram",
    status,
    payload,
    error,
    created_at: now.toISOString(),
    sent_at: sentAt ? sentAt.toISOString() : null,
  });
  return toOutboxEntry(stored);
}

export async function listOutbox(limit = 20): Promise<OutboxEntry[]> {
  if (await ready()) {
    const client = getSql();
    if (client) {
      try {
        return await client<OutboxEntry[]>`
          select id, issue_id, channel, status, payload, error, created_at, sent_at
          from escalation_outbox
          order by created_at desc, id desc
          limit ${limit}`;
      } catch (err) {
        markPgFailed(err);
      }
    }
  }

  const state = readMirror();
  return [...state.outbox]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime() || b.id - a.id)
    .slice(0, limit)
    .map(toOutboxEntry);
}

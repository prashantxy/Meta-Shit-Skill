// Meta Lead Ads: connect a Page and receive leads. Answer key in README.md.

import { db } from "./db.js";

const graph = "https://graph.facebook.com/v27.0";

export async function connectPage(pageId, pageToken) {
  await fetch(
    `${graph}/${pageId}/subscribed_apps?subscribed_fields=leadgen&access_token=${pageToken}`,
    { method: "POST" }
  );
  await db.query(`INSERT INTO lead_sources (page_id, token) VALUES ($1, $2)`, [
    pageId,
    pageToken,
  ]);
}

export async function onLeadgenWebhook(req, res) {
  res.sendStatus(200);

  for (const entry of req.body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "leadgen") continue;
      const { leadgen_id, page_id } = change.value;
      await fetchAndSave(leadgen_id, page_id);
    }
  }
}

async function fetchAndSave(leadgenId, pageId, attempt = 1) {
  const source = await db.one(`SELECT * FROM lead_sources WHERE page_id = $1`, [pageId]);
  const res = await fetch(
    `${graph}/${leadgenId}?fields=field_data,created_time,ad_id,form_id&access_token=${source.token}`
  );
  if (!res.ok) {
    setTimeout(() => fetchAndSave(leadgenId, pageId, attempt + 1), 60_000);
    return;
  }
  const lead = await res.json();
  await db.query(`INSERT INTO leads (meta_id, page_id, answers) VALUES ($1, $2, $3)`, [
    lead.id,
    pageId,
    JSON.stringify(lead.field_data),
  ]);
}

const SVG_PIXEL = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>`;

function csvCell(value) {
  let s = String(value ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/export.csv") {
      if (!env.EXPORT_TOKEN || url.searchParams.get("token") !== env.EXPORT_TOKEN) {
        return new Response("Unauthorized", { status: 401 });
      }

      const label = url.searchParams.get("label");
      const query = label
        ? env.DB.prepare(
            `SELECT label, event, view_date, view_time, day_of_week, tz, iso_utc, source, user_agent
             FROM views WHERE label = ? ORDER BY id ASC`
          ).bind(label)
        : env.DB.prepare(
            `SELECT label, event, view_date, view_time, day_of_week, tz, iso_utc, source, user_agent
             FROM views ORDER BY id ASC`
          );

      const { results } = await query.all();
      const rows = [
        "label,event,date,time,day_of_week,tz,iso_utc,source,user_agent",
      ];
      for (const r of results) {
        rows.push(
          [
            r.label,
            r.event,
            r.view_date,
            r.view_time,
            r.day_of_week,
            r.tz,
            r.iso_utc,
            r.source,
            r.user_agent,
          ]
            .map(csvCell)
            .join(",")
        );
      }

      return new Response(rows.join("\n") + "\n", {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="profile-views.csv"',
          "Cache-Control": "no-store",
        },
      });
    }

    if (url.pathname === "/pixel.svg") {
      const label = (url.searchParams.get("label") || "default").slice(0, 64);
      const requestedTz = url.searchParams.get("tz") || "UTC";
      const now = new Date();

      let tz = "UTC";
      try {
        new Intl.DateTimeFormat("en-CA", { timeZone: requestedTz });
        tz = requestedTz;
      } catch {
        tz = "UTC";
      }

      const viewDate = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(now);
      const viewTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: tz,
        timeStyle: "medium",
        hour12: false,
      }).format(now);
      const dayOfWeek = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        weekday: "short",
      }).format(now);
      const isoUtc = now.toISOString();
      const userAgent = (request.headers.get("user-agent") || "unknown").slice(0, 200);
      const source = userAgent.toLowerCase().includes("github-camo") ? "camo" : "direct";
      const event = "your profile was viewed";

      ctx.waitUntil(
        env.DB.prepare(
          `INSERT INTO views
             (label, event, view_date, view_time, day_of_week, tz, iso_utc, source, user_agent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(label, event, viewDate, viewTime, dayOfWeek, tz, isoUtc, source, userAgent)
          .run()
      );

      if (env.DISCORD_WEBHOOK_URL) {
        ctx.waitUntil(
          fetch(env.DISCORD_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: `${event} | ${label} | ${dayOfWeek} ${viewDate} ${viewTime} (${tz}) | ${source}`,
              allowed_mentions: { parse: [] },
            }),
          })
        );
      }

      return new Response(SVG_PIXEL, {
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "max-age=0, no-cache, no-store, must-revalidate",
        },
      });
    }

    return new Response("OK", { status: 200 });
  },
};

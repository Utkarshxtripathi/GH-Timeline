export interface InstantNotificationTemplateInput {
  recipientName: string;
  repositoryFullName: string;
  eventType: string;
  title: string;
  url: string;
  occurredAt: string;
}

export interface DailyDigestTemplateInput {
  recipientName: string;
  windowLabel: string;
  events: Array<{
    repositoryFullName: string;
    eventType: string;
    title: string;
    url: string;
    occurredAt: string;
  }>;
}

function baseLayout(content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GH-Timeline</title>
</head>
<body style="margin:0;padding:0;background:#0b0f1a;font-family:Inter,Segoe UI,sans-serif;color:#e8ecff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#0b0f1a 0%,#12182b 100%);padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:20px;backdrop-filter:blur(12px);">
          <tr>
            <td style="padding:28px 32px;">
              <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#a78bfa;">GH-Timeline</p>
              ${content}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderInstantNotificationEmail(input: InstantNotificationTemplateInput) {
  const html = baseLayout(`
    <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;">New ${input.eventType} in ${input.repositoryFullName}</h1>
    <p style="margin:0 0 16px;color:#c7d2fe;">Hi ${input.recipientName}, something important just happened.</p>
    <div style="padding:16px;border-radius:14px;background:rgba(124,58,237,0.12);border:1px solid rgba(167,139,250,0.25);">
      <p style="margin:0 0 8px;font-size:16px;font-weight:600;">${input.title}</p>
      <p style="margin:0 0 12px;color:#c7d2fe;font-size:14px;">${input.occurredAt}</p>
      <a href="${input.url}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:linear-gradient(90deg,#7c3aed,#ec4899);color:#fff;text-decoration:none;font-weight:600;">View on GitHub</a>
    </div>
    `);

  const text = [
    `GH-Timeline instant notification`,
    `Repository: ${input.repositoryFullName}`,
    `Event: ${input.eventType}`,
    `Title: ${input.title}`,
    `Occurred: ${input.occurredAt}`,
    `URL: ${input.url}`,
  ].join("\n");

  return {
    subject: `[GH-Timeline] ${input.eventType} in ${input.repositoryFullName}`,
    html,
    text,
  };
}

export function renderDailyDigestEmail(input: DailyDigestTemplateInput) {
  const items = input.events
    .map(
      (event) => `
      <li style="margin:0 0 14px;padding:14px;border-radius:12px;background:rgba(59,130,246,0.08);border:1px solid rgba(96,165,250,0.2);list-style:none;">
        <strong style="display:block;margin-bottom:4px;">${event.repositoryFullName} · ${event.eventType}</strong>
        <span style="display:block;margin-bottom:8px;">${event.title}</span>
        <a href="${event.url}" style="color:#93c5fd;">${event.url}</a>
        <span style="display:block;margin-top:6px;color:#94a3b8;font-size:12px;">${event.occurredAt}</span>
      </li>`,
    )
    .join("");

  const html = baseLayout(`
    <h1 style="margin:0 0 12px;font-size:24px;">Your daily GitHub digest</h1>
    <p style="margin:0 0 20px;color:#c7d2fe;">Hi ${input.recipientName}, here is your activity summary for ${input.windowLabel}.</p>
    <ul style="margin:0;padding:0;">${items}</ul>
  `);

  const text = [
    `GH-Timeline daily digest for ${input.windowLabel}`,
    ...input.events.map(
      (event) =>
        `- ${event.repositoryFullName} ${event.eventType}: ${event.title} (${event.occurredAt}) ${event.url}`,
    ),
  ].join("\n");

  return {
    subject: `[GH-Timeline] Daily digest · ${input.windowLabel}`,
    html,
    text,
  };
}

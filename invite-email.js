function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildInviteEmail(opts) {
  const recipientName = String(opts.displayName || '').trim();
  const recipientEmail = opts.email || '';
  const inviterName = opts.inviterName || 'Chris Meert';
  const roleHint = opts.roleHint || 'member';
  const inviteUrl = opts.inviteUrl || 'https://www.shanti.gent/login/';
  const photoUrl = opts.photoUrl || '';
  const personalNote = opts.personalNote || '';
  const siteBase = opts.siteBase || 'https://www.shanti.gent';

  const roleLabels = {
    founder: 'Co-founder',
    'co-founder': 'Co-founder',
    admin: 'Co-founder & Admin',
    host: 'Host',
    assistant: 'Assistant',
    helper: 'Assistant',
    dj: 'DJ',
    teacher: 'Teacher',
    tribe: 'Tribe Member',
    ambassador: 'Ambassador',
    member: 'Tribe Member'
  };
  const roleText = roleLabels[String(roleHint).toLowerCase()] || 'Tribe Member';
  const subject = String(roleHint).toLowerCase() === 'cat-routine'
    ? `${inviterName} invited you to the Cat Routine`
    : `${inviterName} invited you to connect your Shanti.gent profile`;

  const avatarBlock = photoUrl
    ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(recipientName)}" width="96" height="96" style="display:block;width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid #d97724;margin:0 auto 14px;box-shadow:0 6px 18px rgba(79,28,74,0.16);" />`
    : `<div style="width:88px;height:88px;border-radius:50%;background:linear-gradient(135deg,#fff6eb,#f1dfcc);border:3px solid #d97724;margin:0 auto 14px;line-height:82px;text-align:center;font-family:Georgia,serif;font-size:28px;color:#4f1c4a;">${escapeHtml((recipientName || recipientEmail || "S").slice(0,2).toUpperCase())}</div>`;

  const noteBlock = personalNote
    ? `<div style="margin:18px 0 0;padding:14px 16px;background:#fffaf3;border-left:3px solid #d97724;border-radius:0 10px 10px 0;font-family:Georgia,serif;font-style:italic;font-size:14.5px;line-height:1.6;color:#4f1c4a;">&ldquo;${escapeHtml(personalNote)}&rdquo;</div>`
    : '';

  const isMemberInvite = ['member', 'tribe', 'ambassador', ''].includes(String(roleHint).toLowerCase());
  const assistantBlock = isMemberInvite
    ? `<div style="margin:18px auto 0;max-width:470px;padding:15px 18px;background:#fffaf3;border:1px solid #ecdcc8;border-radius:14px;text-align:left;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:15.5px;color:#3d193a;margin-bottom:6px;">
                  Open to helping set up a dance?
                </div>
                <div style="font-family:Helvetica,Arial,sans-serif;font-size:13.5px;line-height:1.6;color:#5c4b42;">
                  You&rsquo;re welcome to join our <strong>Assistant team</strong>. You&rsquo;ll receive invitations to help set up upcoming dances that you can approve whenever it suits you &mdash; and whenever you assist, <strong>you dance for free that evening</strong>. Just reply to this email or let us know once your profile is connected.
                </div>
              </div>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5ede2;font-family:Helvetica,Arial,sans-serif;color:#2b211b;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5ede2;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e7d8c5;box-shadow:0 12px 34px rgba(58,28,46,0.09);">
          <!-- Top Brand Header matching shanti.gent -->
          <tr>
            <td style="background:linear-gradient(135deg,#fffaf4 0%,#f7ebe0 100%);padding:26px 28px 20px;text-align:center;border-bottom:1px solid #ecdcc8;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-weight:400;line-height:1;letter-spacing:0.01em;margin-bottom:14px;">
                <span style="font-size:30px;color:#2b1e17;">Shanti</span><span style="font-size:21px;color:#9b4509;">.gent</span><span style="font-family:Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:0.12em;color:#6f5a4b;margin-left:5px;text-transform:lowercase;">vzw</span>
              </div>
              <!-- 5 signature space circles -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;">
                <tr>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/somatic-logo-wreath.png" alt="Somatic Tribal Ecstatic Dance" width="42" height="42" style="display:block;width:42px;height:42px;border-radius:50%;border:2px solid #d97724;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-ecstatic-sundays.png" alt="Ecstatic Sundays" width="42" height="42" style="display:block;width:42px;height:42px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-waves-of-music.png" alt="Waves of Music" width="42" height="42" style="display:block;width:42px;height:42px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-opendex.png" alt="Opendex" width="42" height="42" style="display:block;width:42px;height:42px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-amara-village.png" alt="Amara Village" width="42" height="42" style="display:block;width:42px;height:42px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:32px 34px 28px;text-align:center;">
              ${avatarBlock}
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#fce7d2;color:#9b4509;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;">
                ${escapeHtml(roleText)} · Personal Invitation
              </div>
              <h1 style="margin:6px 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:26px;line-height:1.25;color:#3d193a;">
                Welcome to Shanti.gent${recipientName ? ', ' + escapeHtml(recipientName) : ''}
              </h1>
              <p style="margin:0 auto 14px;max-width:470px;font-size:15px;line-height:1.65;color:#4a3b33;">
                <strong>${escapeHtml(inviterName)}</strong> invited you to connect your personal <strong>Shanti.gent</strong> profile to <strong>${escapeHtml(recipientEmail)}</strong>.
              </p>
              <p style="margin:0 auto 22px;max-width:470px;font-size:14.5px;line-height:1.65;color:#5c4b42;">
                ${String(roleHint).toLowerCase() === 'teacher' ? 'We would love for you to teach your own class or workshop at Shanti. Once you connect your email, you can set up your Teacher profile at Shanti.gent — your photo, bio, and the name of your lesson — so our tribe in Ghent can find your classes.' : String(roleHint).toLowerCase() === 'dj' ? 'Once you connect your email, you can set up your own DJ profile — your photo, bio, and music links — and get in the running to play our Thursday Ecstatic Dance sets in Ghent.' : `Once you connect your email, you can update your circular photo, bio, and links directly on the <em>Meet our team</em> page and your personal page — plus manage your Shanti gatherings in Ghent.`}
              </p>

              ${noteBlock}
              ${assistantBlock}

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:26px auto 18px;">
                <tr>
                  <td align="center" bgcolor="#c86419" style="background-color:#c86419;border-radius:999px;border:1px solid #b85811;">
                    <a href="${escapeHtml(inviteUrl)}" style="display:inline-block;padding:14px 32px;border-radius:999px;background-color:#c86419;color:#ffffff;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;text-decoration:none;letter-spacing:0.02em;line-height:1.2;">
                      Connect Your Profile &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#8a7669;">
                Or paste this link into your browser:<br>
                <a href="${escapeHtml(inviteUrl)}" style="color:#9b4509;word-break:break-all;">${escapeHtml(inviteUrl)}</a>
              </p>
            </td>
          </tr>

          <!-- Footer matching vzw-legal -->
          <tr>
            <td style="background:#f7f1e8;padding:18px 20px 22px;text-align:center;border-top:1px solid #eadcc9;font-size:11.5px;line-height:1.6;color:#6b6b6b;">
              <div>shanti.gent vzw &middot; Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent</div>
              <div>KBO 1046.483.609 &middot; RPR Gent, afdeling Gent</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const assistantText = isMemberInvite
    ? `\n\nOpen to helping set up a dance? You're welcome to join our Assistant team — you'll receive invitations you can approve whenever it suits you, and you dance for free that evening. Just reply to this email or let us know once you're connected.`
    : '';
  const text = `Welcome to Shanti.gent${recipientName ? ', ' + recipientName : ''}!\n\n${inviterName} invited you to connect your Shanti.gent profile to ${recipientEmail}.\n\n${String(roleHint).toLowerCase() === 'teacher' ? 'We would love for you to teach classes and workshops at Shanti. Once connected, you can set up your Teacher profile at Shanti.gent with your photo, bio, and the name of your lesson.' : String(roleHint).toLowerCase() === 'dj' ? 'Once connected, you can set up your own DJ profile with your photo, bio, and music links.' : 'Once connected, you can edit your photo, bio, and links directly on the Meet our team page and your personal page.'}${assistantText}\n\nConnect your profile here: ${inviteUrl}\n\nshanti.gent vzw · Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent`;

  return { subject, html, text };
}

function formatShiftDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return String(iso || '');
  const parts = String(iso).split('-');
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
}

function buildShiftInviteEmail(opts) {
  const recipientName = opts.recipientName || 'Friend';
  const inviterName = opts.inviterName || 'The Shanti Co-founders';
  const shifts = Array.isArray(opts.shifts) ? opts.shifts : [];
  const siteBase = (opts.siteBase || 'https://www.shanti.gent').replace(/\/+$/, '');
  const portalUrl = siteBase + '/personal/';

  const hasHost = shifts.some((s) => s.role_type === 'host');
  const hasAssistant = shifts.some((s) => s.role_type === 'assistant');
  const roleSummary = hasHost && hasAssistant
    ? 'Host & Assistant'
    : (hasHost ? 'Host' : 'Assistant');

  let subject;
  if (shifts.length === 1) {
    const s = shifts[0];
    const roleVerb = s.role_type === 'host' ? 'Host' : 'Assist';
    subject = 'Shanti.gent · Invitation to ' + roleVerb + ' on ' + formatShiftDate(s.event_date);
  } else {
    subject = 'Shanti.gent · Invitation for ' + shifts.length + ' upcoming Thursdays (' + roleSummary + ')';
  }

  const shiftRowsHtml = shifts.map((s) => {
    const roleLabel = s.role_type === 'host' ? 'Host' : 'Assistant';
    const badgeBg = s.role_type === 'host' ? '#fce7d2' : '#e6efe5';
    const badgeColor = s.role_type === 'host' ? '#9b4509' : '#2e5d38';
    const timeLine = s.role_type === 'assistant'
      ? 'Arrival 17:30 for build-up &amp; strike-down &middot; Dance 19:30&ndash;22:00 (&euro;10 reduction)'
      : 'Doors ' + escapeHtml(s.doors_time || '18:30') + ' &middot; Warm-up ' + escapeHtml(s.workshop_time || '19:00') + ' &middot; Dance ' + escapeHtml(s.dance_time || '19:30') + '&ndash;' + escapeHtml(s.closing_time || '22:00');
    const djLine = s.dj_name ? ('DJ: ' + escapeHtml(s.dj_name)) : 'DJ: Open call (Opendex)';
    const notesLine = s.notes ? ('<div style="margin-top:4px;font-size:12.5px;color:#7a6558;font-style:italic;">' + escapeHtml(s.notes) + '</div>') : '';

    return `
      <tr>
        <td style="padding:12px 14px;border-bottom:1px solid #efe3d4;text-align:left;vertical-align:top;">
          <div style="margin-bottom:4px;">
            <strong style="font-family:Georgia,'Times New Roman',serif;font-size:16px;color:#3d193a;">${escapeHtml(formatShiftDate(s.event_date))}</strong>
            <span style="display:inline-block;margin-left:8px;padding:2px 9px;border-radius:999px;background-color:${badgeBg};color:${badgeColor};font-family:Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;vertical-align:middle;">${roleLabel}</span>
          </div>
          <div style="font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#4a3b33;">
            ${djLine} &middot; ${escapeHtml(s.venue || 'Etage Tropical · Gent')}
          </div>
          <div style="font-family:Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.45;color:#7a6558;margin-top:2px;">
            ${timeLine}
          </div>
          ${notesLine}
        </td>
      </tr>`;
  }).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5ede2;font-family:Helvetica,Arial,sans-serif;color:#2b211b;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5ede2;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e7d8c5;">
          <tr>
            <td style="background-color:#fbf5ec;padding:24px 28px 18px;text-align:center;border-bottom:1px solid #ecdcc8;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-weight:400;line-height:1;letter-spacing:0.01em;margin-bottom:14px;">
                <span style="font-size:30px;color:#2b1e17;">Shanti</span><span style="font-size:21px;color:#9b4509;">.gent</span><span style="font-family:Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:0.12em;color:#6f5a4b;margin-left:5px;text-transform:lowercase;">vzw</span>
              </div>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;">
                <tr>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/somatic-logo-wreath.png" alt="Somatic Tribal Ecstatic Dance" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:2px solid #d97724;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-ecstatic-sundays.png" alt="Ecstatic Sundays" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-waves-of-music.png" alt="Waves of Music" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-opendex.png" alt="Opendex" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                  <td style="padding:0 5px;"><img src="${escapeHtml(siteBase)}/carousel-assets/circle-amara-village.png" alt="Amara Village" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:1px solid #dfc8b0;" /></td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:30px 30px 26px;text-align:center;">
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#fce7d2;color:#9b4509;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;">
                Thursday Ecstatic Dance &middot; ${escapeHtml(roleSummary)} Invitation
              </div>
              <h1 style="margin:6px 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:24px;line-height:1.25;color:#3d193a;">
                Hi ${escapeHtml(recipientName)}, would you love to join us?
              </h1>
              <p style="margin:0 auto 18px;max-width:480px;font-size:15px;line-height:1.62;color:#4a3b33;">
                <strong>${escapeHtml(inviterName)}</strong> would love to invite you for the following Somatic Tribal Ecstatic Dance Thursday${shifts.length === 1 ? '' : 's'} in Ghent:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 20px;background-color:#fffaf3;border:1px solid #eadcc9;border-radius:12px;overflow:hidden;">
                ${shiftRowsHtml}
              </table>

              <p style="margin:0 auto 20px;max-width:470px;font-size:14px;line-height:1.6;color:#5c4b42;">
                Please reply directly to this email to let us know which date${shifts.length === 1 ? '' : 's'} work for you, or open your Shanti.gent personal page below.
              </p>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:18px auto 14px;">
                <tr>
                  <td align="center" bgcolor="#c86419" style="background-color:#c86419;border-radius:999px;border:1px solid #b85811;">
                    <a href="${escapeHtml(portalUrl)}" style="display:inline-block;padding:13px 30px;border-radius:999px;background-color:#c86419;color:#ffffff;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;text-decoration:none;letter-spacing:0.02em;line-height:1.2;">
                      Open Shanti.gent Personal Page &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#8a7669;">
                With warmth &amp; gratitude,<br>
                The Shanti.gent team
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f7f1e8;padding:18px 20px 22px;text-align:center;border-top:1px solid #eadcc9;font-size:11.5px;line-height:1.6;color:#6b6b6b;">
              <div>shanti.gent vzw &middot; Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent</div>
              <div>KBO 1046.483.609 &middot; RPR Gent, afdeling Gent</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const lines = shifts.map((s) => {
    const roleLabel = s.role_type === 'host' ? 'Host' : 'Assistant';
    const dj = s.dj_name ? ('DJ: ' + s.dj_name) : 'DJ: Open call';
    return '- ' + formatShiftDate(s.event_date) + ' (' + roleLabel + ') — ' + dj + ' · ' + (s.venue || 'Etage Tropical · Gent');
  }).join('\n');

  const text = `Hi ${recipientName},\n\n${inviterName} would love to invite you for the following Somatic Tribal Ecstatic Dance Thursday${shifts.length === 1 ? '' : 's'} in Ghent:\n\n${lines}\n\nPlease reply directly to this email to let us know which date${shifts.length === 1 ? '' : 's'} work for you, or visit your personal page: ${portalUrl}\n\nWith warmth,\nThe Shanti.gent team\nshanti.gent vzw · Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent`;

  return { subject, html, text };
}

module.exports = { buildInviteEmail, buildShiftInviteEmail };

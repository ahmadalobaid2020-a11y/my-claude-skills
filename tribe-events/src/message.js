export function mapLink(event) {
  if (event.lat != null && event.lng != null) return `https://www.google.com/maps?q=${event.lat},${event.lng}`;
  return event.map_url || '';
}

export function formatWhen(iso, timeZone) {
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

// The WhatsApp message. It carries every detail, because recipients without
// an account cannot open the event link.
export function eventText(event, creatorName, config, heading = 'دعوة') {
  const lines = [`*${heading}: ${event.title}*`];
  if (event.description) lines.push(event.description);
  lines.push('', `الموعد: ${formatWhen(event.starts_at, config.timeZone)}`);
  if (event.place_name) lines.push(`المكان: ${event.place_name}`);
  const link = mapLink(event);
  if (link) lines.push(`الموقع على الخريطة: ${link}`);
  lines.push(`الداعي: ${creatorName}`, '');
  if (event.attachment_token) lines.push(`المرفق: ${config.baseUrl}/a/${event.attachment_token}`);
  lines.push(`التفاصيل: ${config.baseUrl}/#/events/${event.id}`);
  return lines.join('\n');
}

export function waUrl(phone, text) {
  return `https://wa.me/${phone || ''}?text=${encodeURIComponent(text)}`;
}

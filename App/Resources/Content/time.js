// Match SpringfieldPrayer.swift, including the time zone offset on each solar date.
const zone = 'America/New_York';
const dayMs = 86400000;
const hourAt = (d) =>
  Number(d.toLocaleString('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }));
function today() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(new Date());
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return new Date(Date.UTC(+v.year, +v.month - 1, +v.day, 12));
}
const shift = (d, days) => new Date(+d + dayMs * days);
const dateText = (d, opt = { weekday: 'long', month: 'long', day: 'numeric' }) =>
  d.toLocaleDateString('en-US', { timeZone: 'UTC', ...opt });
const nowMinutes = () => hourAt(new Date()) * 60 + new Date().getUTCMinutes();
const ampm = (m) =>
  (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (m < 720 ? ' AM' : ' PM');
function prayers(day) {
  const { sin, cos, asin, acos, tan, atan, PI, abs, round } = Math;
  const rad = (x) => (x * PI) / 180,
    deg = (x) => (x * 180) / PI;
  const t = (day / dayMs + 2440587.5 - 2451545) / 36525;
  const l = rad((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360);
  const m = rad(357.52911 + t * (35999.05029 - 0.0001537 * t));
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c =
    sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    sin(2 * m) * (0.019993 - 0.000101 * t) +
    sin(3 * m) * 0.000289;
  const w = rad(125.04 - 1934.136 * t),
    lon = l + rad(c - 0.00569 - 0.00478 * sin(w));
  const ob = rad(
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(w),
  );
  const dec = asin(sin(ob) * sin(lon)),
    y = tan(ob / 2) ** 2;
  const eq =
    4 *
    deg(
      y * sin(2 * l) -
        2 * e * sin(m) +
        4 * e * y * sin(m) * cos(2 * l) -
        0.5 * y ** 2 * sin(4 * l) -
        1.25 * e ** 2 * sin(2 * m),
    );
  const lat = rad(38.7893),
    noon = 720 + 60 * (hourAt(day) - 12) + 4 * 77.1872 - eq;
  const arc = (a) => 4 * deg(acos((sin(rad(a)) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))));
  const asr = deg(atan(1 / (1 + tan(abs(lat - dec)))));
  const hours = [-arc(-17.7), -arc(-0.833), 2, arc(asr), arc(-4.5), arc(-14)];
  return ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((name, i) => ({
    name,
    icon: ['Sunrise', 'SunMedium', 'Sun', 'CloudSun', 'Sunset', 'Moon'][i],
    minutes: round(noon + hours[i]),
  }));
}
function nextPrayer() {
  let day = today(),
    next = prayers(day).find((p) => p.name !== 'Sunrise' && p.minutes > nowMinutes());
  if (!next) {
    day = shift(day, 1);
    next = prayers(day)[0];
  }
  return { ...next, day };
}
function upcoming() {
  return library.meetings
    .map((meeting) => {
      const day = today();
      let offset =
        ('SUN MON TUE WED THU FRI SAT'.split(' ').indexOf(meeting.day) - day.getUTCDay() + 7) % 7;
      const [h, m, period] = meeting.time.split(/[: ]/);
      if (offset === 0 && (+h % 12) * 60 + (period === 'PM' ? 720 : 0) + Number(m) <= nowMinutes())
        offset = 7;
      return { ...meeting, date: shift(day, offset) };
    })
    .sort((a, b) => a.date - b.date);
}
const lunarFormat = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
function lunar(d) {
  return Object.fromEntries(lunarFormat.formatToParts(d).map((p) => [p.type, p.value]));
}

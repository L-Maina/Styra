/// Display formats shared with the web: KSh 1,500, 2:30 pm, Sat 22 Nov, all in Nairobi time (UTC+3, no DST).
const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const _months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

DateTime nairobi(DateTime d) => d.toUtc().add(const Duration(hours: 3));

String _group(int n) {
  final s = n.toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
    b.write(s[i]);
  }
  return b.toString();
}

/// Money is integer minor units; never doubles.
String formatMoney(int minor) {
  final neg = minor < 0;
  final abs = minor.abs();
  final whole = _group(abs ~/ 100);
  final cents = abs % 100;
  return '${neg ? '-' : ''}KSh ${cents == 0 ? whole : '$whole.${cents.toString().padLeft(2, '0')}'}';
}

String formatTime(DateTime d) {
  final n = nairobi(d);
  final h = n.hour % 12 == 0 ? 12 : n.hour % 12;
  return '$h:${n.minute.toString().padLeft(2, '0')} ${n.hour < 12 ? 'am' : 'pm'}';
}

String formatDate(DateTime d) {
  final n = nairobi(d);
  return '${_days[n.weekday - 1]} ${n.day} ${_months[n.month - 1]}';
}

String formatDateTime(DateTime d) => '${formatDate(d)}, ${formatTime(d)}';

String formatDuration(int minutes) {
  final h = minutes ~/ 60, m = minutes % 60;
  if (h == 0) return '$m min';
  return m == 0 ? '$h h' : '$h h $m min';
}

/// "2026-11-28" for the slots API, in Nairobi.
String dayKey(DateTime d) {
  final n = nairobi(d);
  return '${n.year}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
}

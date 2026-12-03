import 'dart:convert';
import 'package:flutter/services.dart';

/// The same copy catalogue as the web app (copy/en.json, copied into assets by scripts/v2/sync-mobile-copy.sh).
/// Every user-facing string comes from here. Supports `{name}` and ICU plurals `{count, plural, one {...} other {...}}`.
class Copy {
  static Map<String, dynamic> _en = {};

  static Future<void> load() async {
    _en =
        jsonDecode(await rootBundle.loadString('assets/copy/en.json'))
            as Map<String, dynamic>;
  }

  static dynamic _lookup(String key) {
    dynamic node = _en;
    for (final part in key.split('.')) {
      if (node is Map<String, dynamic> && node.containsKey(part)) {
        node = node[part];
      } else {
        return null;
      }
    }
    return node;
  }

  /// A list from the catalogue, for example help answers.
  static List<Map<String, dynamic>> list(String key) =>
      ((_lookup(key) as List?) ?? []).cast<Map<String, dynamic>>();
}

String t(String key, [Map<String, Object?> vars = const {}]) {
  final raw = Copy._lookup(key);
  if (raw is! String) return key;
  return _format(raw, vars);
}

String _format(String s, Map<String, Object?> vars) {
  final plural = RegExp(r'\{(\w+), plural, ((?:\w+ \{[^}]*\}\s*)+)\}');
  s = s.replaceAllMapped(plural, (m) {
    final n = num.tryParse('${vars[m.group(1)] ?? 0}') ?? 0;
    final forms = {
      for (final f in RegExp(r'(\w+) \{([^}]*)\}').allMatches(m.group(2)!))
        f.group(1)!: f.group(2)!,
    };
    final chosen = (n == 1 ? forms['one'] : null) ?? forms['other'] ?? '';
    return chosen.replaceAll('#', '$n');
  });
  return s.replaceAllMapped(
    RegExp(r'\{(\w+)\}'),
    (m) => '${vars[m.group(1)] ?? m.group(0)}',
  );
}

/// Errors by code, worded for people (same catalogue as the web).
String errorText(String code) {
  final s = t('errors.$code');
  return s == 'errors.$code' ? t('errors.SERVER_ERROR', {'ref': '—'}) : s;
}

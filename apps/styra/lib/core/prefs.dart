import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Device preferences. Appearance follows the device unless the person picks Light or Dark in Settings.
class Prefs {
  Prefs._();
  static final themeMode = ValueNotifier<ThemeMode>(ThemeMode.system);
  static const _storage = FlutterSecureStorage();

  static Future<void> load() async {
    final v = await _storage.read(key: 'styra.theme');
    themeMode.value = switch (v) {
      'light' => ThemeMode.light,
      'dark' => ThemeMode.dark,
      _ => ThemeMode.system,
    };
  }

  static Future<void> setTheme(ThemeMode m) async {
    themeMode.value = m;
    await _storage.write(key: 'styra.theme', value: m.name);
  }
}

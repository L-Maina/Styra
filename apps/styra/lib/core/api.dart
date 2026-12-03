import 'dart:convert';
import 'dart:io';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'copy.dart';

/// The /api/v2 contract (docs/v2/api.md). Mobile sends the session as a Bearer token, kept in the
/// Keychain / Keystore. Envelope: { ok: true, data } or { ok: false, error: { code, message } }.
class Api {
  Api._();
  static final instance = Api._();
  static const _storage = FlutterSecureStorage();
  static const _key = 'styra.session';

  /// The simulator reaches the Mac's dev server at localhost; Android's emulator at 10.0.2.2.
  /// Override with --dart-define=STYRA_API=https://your-domain/api/v2
  /// The website for this API (where business tools live).
  static String get web => base.replaceFirst(RegExp(r'/api/v2/?$'), '');

  static final String base =
      const String.fromEnvironment('STYRA_API').isNotEmpty
      ? const String.fromEnvironment('STYRA_API')
      : Platform.isAndroid
      ? 'http://10.0.2.2:3000/api/v2'
      : 'http://localhost:3000/api/v2';

  String? _token;
  Future<void> restore() async => _token = await _storage.read(key: _key);
  bool get signedIn => _token != null;
  Future<void> saveToken(String token) async {
    _token = token;
    await _storage.write(key: _key, value: token);
  }

  Future<void> clear() async {
    _token = null;
    await _storage.delete(key: _key);
  }

  Future<Map<String, dynamic>> get(String path) => _send('GET', path);
  Future<Map<String, dynamic>> post(
    String path, [
    Object? body,
    String? idempotencyKey,
  ]) => _send('POST', path, body, idempotencyKey);
  Future<Map<String, dynamic>> patch(String path, Object body) =>
      _send('PATCH', path, body);
  Future<Map<String, dynamic>> put(String path, [Object? body]) =>
      _send('PUT', path, body);
  Future<Map<String, dynamic>> delete(String path, [Object? body]) =>
      _send('DELETE', path, body);

  Future<Map<String, dynamic>> _send(
    String method,
    String path, [
    Object? body,
    String? idempotencyKey,
  ]) async {
    final req = http.Request(method, Uri.parse('$base$path'));
    req.headers['accept'] = 'application/json';
    if (_token != null) req.headers['authorization'] = 'Bearer $_token';
    if (idempotencyKey != null) req.headers['idempotency-key'] = idempotencyKey;
    if (body != null) {
      req.headers['content-type'] = 'application/json';
      req.body = jsonEncode(body);
    }
    late http.Response res;
    try {
      res = await http.Response.fromStream(
        await req.send().timeout(const Duration(seconds: 20)),
      );
    } catch (_) {
      throw ApiFailure('NETWORK');
    }
    final json =
        jsonDecode(res.body.isEmpty ? '{}' : res.body) as Map<String, dynamic>;
    if (json['ok'] == true) {
      return (json['data'] as Map<String, dynamic>?) ?? {};
    }
    final err = (json['error'] as Map<String, dynamic>?) ?? {};
    if (err['code'] == 'UNAUTHENTICATED') await clear();
    throw ApiFailure(
      '${err['code'] ?? 'SERVER_ERROR'}',
      fields: (err['fields'] as Map?)?.keys.map((k) => '$k').toSet(),
    );
  }
}

class ApiFailure implements Exception {
  ApiFailure(this.code, {this.fields});
  final String code;

  /// The request fields the server rejected (validation), so a form can mark them.
  final Set<String>? fields;
  String get message => errorText(code);
  @override
  String toString() => message;
}

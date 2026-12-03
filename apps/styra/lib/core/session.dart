import 'package:flutter/foundation.dart';
import 'api.dart';

/// Who is signed in. The mobile app is the customer side; business and admin tools stay on the web.
class Session extends ChangeNotifier {
  Session._();
  static final instance = Session._();

  Map<String, dynamic>? user;
  bool get signedIn => user != null;
  String get role => '${user?['role'] ?? ''}';
  String get firstName => '${user?['name'] ?? ''}'.split(' ').first;

  Future<void> restore() async {
    await Api.instance.restore();
    if (!Api.instance.signedIn) return;
    try {
      user = (await Api.instance.get('/me'))['user'] as Map<String, dynamic>?;
    } catch (_) {
      user = null;
    }
    notifyListeners();
  }

  Future<void> signIn(String email, String password) async {
    final d = await Api.instance.post('/auth/login', {
      'email': email,
      'password': password,
      'remember': true,
    });
    await Api.instance.saveToken('${d['token']}');
    user = d['user'] as Map<String, dynamic>;
    notifyListeners();
  }

  Future<void> signUp(
    String name,
    String email,
    String password,
    String? phone, {
    required bool acceptTerms,
    bool marketing = false,
  }) async {
    final d = await Api.instance.post('/auth/register', {
      'name': name,
      'email': email,
      'password': password,
      if (phone != null && phone.isNotEmpty) 'phone': phone,
      'acceptTerms': acceptTerms,
      'marketing': marketing,
      'source': 'APP',
    });
    await Api.instance.saveToken('${d['token']}');
    user = d['user'] as Map<String, dynamic>;
    notifyListeners();
  }

  Future<void> signOut() async {
    try {
      await Api.instance.post('/auth/logout', {});
    } catch (_) {}
    await Api.instance.clear();
    user = null;
    notifyListeners();
  }
}

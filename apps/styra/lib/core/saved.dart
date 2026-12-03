import 'package:flutter/foundation.dart';
import 'api.dart';
import 'session.dart';

/// The businesses this person has saved, shared by every heart in the app so they all agree.
/// Optimistic: a tap changes it at once and rolls back if the server says no.
class Saved extends ChangeNotifier {
  Saved._();
  static final instance = Saved._();
  final Set<String> slugs = {};

  bool has(String slug) => slugs.contains(slug);

  Future<void> load() async {
    slugs.clear();
    if (Session.instance.signedIn && Session.instance.role == 'CUSTOMER') {
      try {
        final d = await Api.instance.get('/favourites');
        slugs.addAll((d['items'] as List).map((x) => '${(x as Map)['slug']}'));
      } catch (_) {}
    }
    notifyListeners();
  }

  /// Returns the new state, or null when it failed (and was rolled back).
  Future<bool?> toggle(String slug) async {
    final next = !has(slug);
    next ? slugs.add(slug) : slugs.remove(slug);
    notifyListeners();
    try {
      next
          ? await Api.instance.put('/favourites/$slug')
          : await Api.instance.delete('/favourites/$slug');
      return next;
    } catch (_) {
      next ? slugs.remove(slug) : slugs.add(slug);
      notifyListeners();
      return null;
    }
  }
}

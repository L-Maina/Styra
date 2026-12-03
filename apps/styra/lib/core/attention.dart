import 'dart:async';
import 'package:flutter/foundation.dart';
import 'api.dart';
import 'session.dart';

/// What needs attention, the mobile twin of the web's useAttention: unread messages and booking updates
/// for the tab badges, and the newest of each for the glass pop-up. Polled every 15 s while signed in.
/// The first poll only learns what's already there; later polls announce what's new.
class Attention extends ChangeNotifier {
  Attention._();
  static final instance = Attention._();

  int messages = 0, updates = 0;
  String? _seenUpdate, _seenMessage;
  bool _primed = false;
  Timer? _timer;

  /// Called with (title, body, link) when something new arrives.
  void Function(String title, String? body, String? link)? onAlert;

  /// The conversation on screen, so its own messages don't pop up.
  String? openConversation;

  void start() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 15), (_) => poll());
    poll();
  }

  void stop() {
    _timer?.cancel();
    messages = updates = 0;
    _primed = false;
    notifyListeners();
  }

  Future<void> poll() async {
    if (!Session.instance.signedIn) return;
    try {
      final d = await Api.instance.get('/me/unread');
      messages = (d['messages'] as num?)?.toInt() ?? 0;
      updates = (d['updates'] as num?)?.toInt() ?? 0;
      final u = d['latestUpdate'] as Map?;
      final m = d['latestMessage'] as Map?;
      if (_primed) {
        if (u != null && u['id'] != _seenUpdate) {
          onAlert?.call(
            '${u['title']}',
            u['body'] as String?,
            u['link'] as String?,
          );
        }
        if (m != null &&
            m['id'] != _seenMessage &&
            m['conversationId'] != openConversation) {
          onAlert?.call(
            '${m['from']}',
            '${m['body']}',
            '/messages/${m['conversationId']}',
          );
        }
      }
      _seenUpdate = u?['id'] as String?;
      _seenMessage = m?['id'] as String?;
      _primed = true;
      notifyListeners();
    } catch (_) {
      // Offline or signed out: keep the last counts.
    }
  }
}

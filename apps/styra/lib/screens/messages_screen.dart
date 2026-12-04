import 'dart:async';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:go_router/go_router.dart';
import '../core/api.dart';
import '../core/attention.dart';
import '../core/copy.dart';
import '../core/format.dart';
import '../core/session.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/feedback_button.dart';
import '../widgets/kit.dart';

/// Messages: one glass list of conversations, newest first, unread counts in the accent.
class MessagesScreen extends StatefulWidget {
  const MessagesScreen({super.key});
  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen> {
  List<Map<String, dynamic>>? items;
  String? error;
  @override
  void initState() {
    super.initState();
    // Signing in or out from another tab refreshes this one.
    Session.instance.addListener(_onSession);
    load();
  }

  void _onSession() {
    if (!mounted) return;
    setState(() {
      items = null;
      error = null;
    });
    load();
  }

  @override
  void dispose() {
    Session.instance.removeListener(_onSession);
    super.dispose();
  }

  Future<void> load() async {
    if (!Session.instance.signedIn) return;
    try {
      final d = await Api.instance.get('/conversations');
      if (mounted) {
        setState(
          () => items = (d['items'] as List).cast<Map<String, dynamic>>(),
        );
      }
    } on ApiFailure catch (e) {
      if (mounted && items == null) setState(() => error = e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final top = MediaQuery.viewPaddingOf(context).top + 20;
    return RefreshIndicator(
      onRefresh: load,
      color: c.primary,
      edgeOffset: top,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(
          parent: BouncingScrollPhysics(),
        ),
        padding: EdgeInsets.fromLTRB(16, top, 16, 130),
        children: [
          LargeTitle(t('messages.title')),
          const SizedBox(height: 12),
          if (!Session.instance.signedIn)
            EmptyNote(
              title: t('messages.emptyTitle'),
              body: t('auth.signInToBook'),
              action: FeedbackButton(
                label: t('actions.signIn'),
                expand: false,
                onAction: () async {
                  context.push('/signin?next=/messages');
                  return false;
                },
              ),
            )
          else if (error != null)
            EmptyNote(
              title: error!,
              body: '',
              action: TextButton(
                onPressed: load,
                child: Text(t('actions.tryAgain')),
              ),
            )
          else if (items == null)
            for (var i = 0; i < 4; i++)
              const Padding(
                padding: EdgeInsets.only(bottom: 10),
                child: Skeleton(height: 72, radius: 22),
              )
          else if (items!.isEmpty)
            EmptyNote(
              title: t('messages.emptyTitle'),
              body: t('messages.emptyBody'),
            )
          else
            GroupCard(
              children: [
                for (final cv in items!) _ConvoRow(cv: cv, onBack: load),
              ],
            ),
        ],
      ),
    );
  }
}

class _ConvoRow extends StatelessWidget {
  const _ConvoRow({required this.cv, required this.onBack});
  final Map<String, dynamic> cv;
  final VoidCallback onBack;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final name = '${(cv['counterpart'] as Map)['name']}';
    final last = cv['lastMessage'] as Map?;
    final unread = (cv['unread'] as num? ?? 0).toInt();
    final at = DateTime.tryParse('${last?['createdAt'] ?? ''}');
    return Pressable(
      label: name,
      onTap: () async {
        await context.push('/messages/${cv['id']}');
        onBack();
      },
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 46,
              height: 46,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: LinearGradient(
                  colors: [
                    c.primary.withValues(alpha: 0.85),
                    c.vip.withValues(alpha: 0.85),
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: Text(
                name.isEmpty ? '?' : name[0].toUpperCase(),
                style: TextStyle(
                  color: c.onPrimary,
                  fontWeight: FontWeight.w800,
                  fontSize: 18,
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: unread > 0
                                ? FontWeight.w800
                                : FontWeight.w700,
                          ),
                        ),
                      ),
                      if (at != null)
                        Text(
                          formatTime(at),
                          style: TextStyle(
                            color: unread > 0 ? c.link : c.muted,
                            fontSize: 13,
                            fontWeight: unread > 0 ? FontWeight.w700 : null,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          last == null ? '' : '${last['body']}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: unread > 0 ? c.foreground : c.muted,
                            fontWeight: unread > 0 ? FontWeight.w600 : null,
                          ),
                        ),
                      ),
                      if (unread > 0) ...[
                        const SizedBox(width: 8),
                        CountBadge(unread),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A conversation: tinted clear-glass bubbles (yours terracotta, theirs champagne), a glass composer,
/// new messages every few seconds while open.
class ThreadScreen extends StatefulWidget {
  const ThreadScreen({super.key, required this.id});
  final String id;
  @override
  State<ThreadScreen> createState() => _ThreadScreenState();
}

class _ThreadScreenState extends State<ThreadScreen> {
  Map<String, dynamic>? convo;
  final List<Map<String, dynamic>> messages = [];
  final input = TextEditingController();
  final scroll = ScrollController();
  Timer? poll;

  @override
  void initState() {
    super.initState();
    Attention.instance.openConversation = widget.id;
    load();
    poll = Timer.periodic(const Duration(seconds: 4), (_) => load(after: true));
  }

  @override
  void dispose() {
    if (Attention.instance.openConversation == widget.id) {
      Attention.instance.openConversation = null;
    }
    Attention.instance.poll();
    poll?.cancel();
    super.dispose();
  }

  Future<void> load({bool after = false}) async {
    final last = after && messages.isNotEmpty
        ? '?after=${Uri.encodeQueryComponent('${messages.last['createdAt']}')}'
        : '';
    try {
      final d = await Api.instance.get(
        '/conversations/${widget.id}/messages$last',
      );
      if (!mounted) return;
      // The thread endpoint returns only the messages; the business's name comes from the list.
      if (convo == null) {
        try {
          final list =
              ((await Api.instance.get('/conversations'))['items'] as List)
                  .cast<Map<String, dynamic>>();
          convo = list.where((c) => c['id'] == widget.id).firstOrNull;
        } catch (_) {}
      }
      final incoming = ((d['messages'] as List?) ?? const [])
          .cast<Map<String, dynamic>>();
      if (!mounted) return;
      setState(() {
        for (final m in incoming) {
          if (!messages.any((x) => x['id'] == m['id'])) messages.add(m);
        }
      });
      if (!after || incoming.isNotEmpty) _toBottom();
    } catch (_) {}
  }

  void _toBottom() => WidgetsBinding.instance.addPostFrameCallback((_) {
    if (scroll.hasClients) {
      scroll.animateTo(
        scroll.position.maxScrollExtent,
        duration: Motion.base,
        curve: Motion.standard,
      );
    }
  });

  Future<void> send() async {
    final body = input.text.trim();
    if (body.isEmpty) return;
    input.clear();
    try {
      final d = await Api.instance.post(
        '/conversations/${widget.id}/messages',
        {'body': body},
      );
      setState(() => messages.add(d['message'] as Map<String, dynamic>));
      _toBottom();
    } on ApiFailure catch (e) {
      input.text = body;
      if (mounted) {
        showToast(context, e.message, error: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final name = '${(convo?['counterpart'] as Map?)?['name'] ?? ''}';
    return Scaffold(
      body: Aurora(
        child: Column(
          children: [
            SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
                child: Row(
                  children: [
                    const BackGlass(),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        name,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Expanded(
              child: ListView.builder(
                controller: scroll,
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                itemCount: messages.length,
                itemBuilder: (context, i) {
                  final m = messages[i];
                  final mine = m['mine'] == true;
                  return Align(
                    alignment: mine
                        ? Alignment.centerRight
                        : Alignment.centerLeft,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 3),
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth: MediaQuery.of(context).size.width * 0.78,
                        ),
                        child: Glass(
                          radius: 20,
                          clear: true,
                          tint: (mine ? c.primary : c.vip).withValues(
                            alpha: mine ? 0.18 : 0.10,
                          ),
                          padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                '${m['body']}',
                                style: const TextStyle(fontSize: 16),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                formatTime(DateTime.parse('${m['createdAt']}')),
                                style: TextStyle(fontSize: 11, color: c.muted),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 4, 12, 10),
                child: Glass(
                  radius: 28,
                  clear: true,
                  padding: const EdgeInsets.only(left: 16, right: 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: input,
                          minLines: 1,
                          maxLines: 4,
                          textCapitalization: TextCapitalization.sentences,
                          decoration: InputDecoration(
                            hintText: t('messages.placeholder', {'name': name}),
                            border: InputBorder.none,
                          ),
                        ),
                      ),
                      IconButton.filled(
                        onPressed: send,
                        tooltip: t('actions.send'),
                        style: IconButton.styleFrom(
                          backgroundColor: c.primary,
                          foregroundColor: c.onPrimary,
                        ),
                        icon: const Icon(LucideIcons.arrowUp),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:go_router/go_router.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../core/format.dart';
import '../core/session.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/kit.dart';
import '../widgets/feedback_button.dart';
import '../widgets/orbit_loader.dart';

const _live = {'PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'DISPUTED'};

Color _tone(BuildContext context, String s) => switch (s) {
  'CONFIRMED' || 'VERIFIED' => context.c.success,
  'COMPLETED' || 'PENDING' => context.c.primary,
  'DISPUTED' || 'NO_SHOW' => context.c.warning,
  _ => context.c.muted,
};

/// Your bookings: Upcoming and Past in a glass segmented control, each booking a glass row with the
/// business's tonal mark, the service, the time and where it stands.
class BookingsScreen extends StatefulWidget {
  const BookingsScreen({super.key});
  @override
  State<BookingsScreen> createState() => _BookingsScreenState();
}

class _BookingsScreenState extends State<BookingsScreen> {
  List<Map<String, dynamic>>? items;
  String? error;
  bool past = false;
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
      final d = await Api.instance.get('/bookings');
      if (mounted) {
        setState(
          () => items = (d['items'] as List).cast<Map<String, dynamic>>(),
        );
      }
      await Api.instance.post('/notifications/read', {});
    } on ApiFailure catch (e) {
      if (mounted && items == null) setState(() => error = e.message);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.viewPaddingOf(context).top + 20;
    final list = <Widget>[LargeTitle(t('nav.bookings'))];
    if (!Session.instance.signedIn) {
      list.addAll([
        const SizedBox(height: 12),
        EmptyNote(
          title: t('auth.signInToBook'),
          body: t('empty.bookingsBody'),
          action: FeedbackButton(
            label: t('actions.signIn'),
            expand: false,
            onAction: () async {
              context.push('/signin?next=/bookings');
              return false;
            },
          ),
        ),
      ]);
    } else {
      final upcoming =
          items
              ?.where((b) => _live.contains(b['status']))
              .toList()
              .reversed
              .toList() ??
          [];
      final done =
          items?.where((b) => !_live.contains(b['status'])).toList() ?? [];
      final shown = past ? done : upcoming;
      list.addAll([
        const SizedBox(height: 12),
        Segmented<bool>(
          values: const [false, true],
          labels: [
            '${t('pro.upcoming')}${upcoming.isEmpty ? '' : ' · ${upcoming.length}'}',
            t('pro.past'),
          ],
          value: past,
          onChanged: (v) => setState(() => past = v),
        ),
        const SizedBox(height: 16),
        if (error != null)
          EmptyNote(
            title: error!,
            body: '',
            action: TextButton(
              onPressed: load,
              child: Text(t('actions.tryAgain')),
            ),
          )
        else if (items == null)
          for (var i = 0; i < 3; i++)
            const Padding(
              padding: EdgeInsets.only(bottom: 12),
              child: Skeleton(height: 104, radius: 24),
            )
        else if (shown.isEmpty)
          EmptyNote(
            title: t('empty.bookingsTitle'),
            body: t('empty.bookingsBody'),
            action: past
                ? null
                : FeedbackButton(
                    label: t('actions.browse'),
                    expand: false,
                    onAction: () async {
                      context.go('/');
                      return false;
                    },
                  ),
          )
        else
          for (final (i, b) in shown.indexed)
            TweenAnimationBuilder<double>(
              key: ValueKey('${b['code']}$past'),
              tween: Tween(begin: 0, end: 1),
              duration: Motion.slow + Motion.rowStagger * i,
              curve: Motion.standard,
              builder: (context, v, child) => Opacity(
                opacity: v,
                child: Transform.translate(
                  offset: Offset(0, 10 * (1 - v)),
                  child: child,
                ),
              ),
              child: _Row(b: b, onBack: load),
            ),
      ]);
    }
    return RefreshIndicator(
      onRefresh: load,
      color: context.c.primary,
      edgeOffset: top,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(
          parent: BouncingScrollPhysics(),
        ),
        padding: EdgeInsets.fromLTRB(16, top, 16, 130),
        children: list,
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({required this.b, required this.onBack});
  final Map<String, dynamic> b;
  final VoidCallback onBack;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final biz = b['business'] as Map;
    final start = DateTime.parse('${b['startAt']}');
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Pressable(
        label: '${biz['name']}',
        onTap: () async {
          await context.push('/bookings/${b['code']}');
          onBack();
        },
        child: Glass(
          clear: true,
          radius: 24,
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              SizedBox(
                width: 64,
                height: 64,
                child: TonalCover(
                  name: '${biz['name']}',
                  category: '${biz['category'] ?? 'OTHER'}',
                  height: 64,
                  radius: 16,
                  letterSize: 40,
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
                            '${biz['name']}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        Text(
                          money(b['priceMinor'] as num),
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${(b['service'] as Map)['name']} · ${formatDateTime(start)}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: c.muted, fontSize: 14),
                    ),
                    const SizedBox(height: 8),
                    StatusPill(
                      t('status.customer.${b['status']}'),
                      tone: _tone(context, '${b['status']}'),
                    ),
                  ],
                ),
              ),
              Icon(LucideIcons.chevronRight, color: c.muted),
            ],
          ),
        ),
      ),
    );
  }
}

/// One booking: details, then what you can do now (cancel with the exact refund, confirm, report,
/// review). After you confirm, an optional review sheet pops up once.
class BookingDetailScreen extends StatefulWidget {
  const BookingDetailScreen({super.key, required this.code});
  final String code;
  @override
  State<BookingDetailScreen> createState() => _BookingDetailScreenState();
}

class _BookingDetailScreenState extends State<BookingDetailScreen> {
  Map<String, dynamic>? b;
  bool prompted = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    final d = await Api.instance.get('/bookings/${widget.code}');
    if (!mounted) return;
    setState(() => b = d['booking'] as Map<String, dynamic>);
    if (!prompted && (b!['actions'] as List).contains('review')) {
      prompted = true;
      Future.delayed(const Duration(milliseconds: 600), () {
        if (mounted) review();
      });
    }
  }

  Future<bool> act(
    String action, [
    Map<String, dynamic> body = const {},
  ]) async {
    try {
      await Api.instance.post('/bookings/${widget.code}/$action', body);
      await load();
      return true;
    } on ApiFailure catch (e) {
      if (mounted) {
        showToast(context, e.message, error: true);
      }
      return false;
    }
  }

  void cancel() {
    final price = (b!['priceMinor'] as num).toInt();
    final start = DateTime.parse('${b!['startAt']}');
    final paid = b!['escrowState'] == 'HELD';
    final free = start.difference(DateTime.now()).inHours >= 24;
    final refund = free ? price : price ~/ 2;
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(12),
        child: Glass(
          radius: 32,
          clear: true,
          tint: Theme.of(context).brightness == Brightness.dark
              ? const Color(0xB31E1C1A)
              : const Color(0x9EFFFFFF),
          padding: const EdgeInsets.all(20),
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  t('detail.cancelPrompt'),
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  !paid
                      ? t('detail.cancelUnpaid')
                      : free
                      ? t('detail.cancelFree', {'amount': money(refund)})
                      : t('detail.cancelFee', {
                          'fee': money(price - refund),
                          'amount': money(refund),
                        }),
                ),
                const SizedBox(height: 16),
                FeedbackButton(
                  label: t('actions.cancelBooking'),
                  tone: ButtonTone.danger,
                  onAction: () async {
                    final ok = await act('cancel');
                    if (ok && ctx.mounted) Navigator.pop(ctx);
                    return ok;
                  },
                ),
                const SizedBox(height: 8),
                FeedbackButton(
                  label: t('actions.keepBooking'),
                  tone: ButtonTone.secondary,
                  onAction: () async {
                    Navigator.pop(ctx);
                    return false;
                  },
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void review() {
    var rating = 5;
    final comment = TextEditingController();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, set) => Padding(
          padding: EdgeInsets.fromLTRB(
            12,
            12,
            12,
            12 + MediaQuery.of(ctx).viewInsets.bottom,
          ),
          child: Glass(
            radius: 32,
            clear: true,
            tint: Theme.of(context).brightness == Brightness.dark
                ? const Color(0xB31E1C1A)
                : const Color(0x9EFFFFFF),
            padding: const EdgeInsets.all(20),
            child: SafeArea(
              top: false,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    t('detail.reviewLabel'),
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    t('detail.reviewLead'),
                    style: TextStyle(color: ctx.c.muted),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      for (var i = 1; i <= 5; i++)
                        IconButton(
                          onPressed: () => set(() => rating = i),
                          icon: Icon(
                            i <= rating
                                ? Icons.star_rounded
                                : Icons.star_border_rounded,
                            size: 34,
                            color: ctx.c.vip,
                          ),
                        ),
                    ],
                  ),
                  TextField(
                    controller: comment,
                    maxLines: 3,
                    maxLength: 1000,
                    decoration: InputDecoration(
                      hintText: t('detail.reviewComment'),
                      filled: true,
                      fillColor: ctx.c.surface2,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                        borderSide: BorderSide.none,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  FeedbackButton(
                    label: t('actions.postReview'),
                    onAction: () async {
                      final ok = await act('review', {
                        'rating': rating,
                        if (comment.text.trim().isNotEmpty)
                          'comment': comment.text.trim(),
                      });
                      if (ok && ctx.mounted) Navigator.pop(ctx);
                      return ok;
                    },
                  ),
                  FeedbackButton(
                    label: t('actions.notNow'),
                    tone: ButtonTone.secondary,
                    onAction: () async {
                      Navigator.pop(ctx);
                      return false;
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    if (b == null) {
      return const Scaffold(
        body: Aurora(child: Center(child: OrbitLoader(size: 32))),
      );
    }
    final a = (b!['actions'] as List).cast<String>();
    final biz = b!['business'] as Map;
    Widget row(String k, String v) => Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        children: [
          Text(k, style: TextStyle(color: c.muted)),
          const Spacer(),
          Flexible(
            child: Text(
              v,
              textAlign: TextAlign.right,
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
    return Scaffold(
      body: Aurora(
        child: ListView(
          padding: EdgeInsets.fromLTRB(
            16,
            MediaQuery.viewPaddingOf(context).top + 8,
            16,
            40,
          ),
          children: [
            Align(alignment: Alignment.centerLeft, child: const BackGlass()),
            const SizedBox(height: 12),
            Text(
              t('detail.title', {'code': b!['code']}),
              style: TextStyle(color: c.muted),
            ),
            Text(
              '${biz['name']}'.toUpperCase(),
              style: GoogleFonts.syne(
                fontSize: 28,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            StatusPill(
              t('status.customer.${b!['status']}'),
              tone: _tone(context, '${b!['status']}'),
            ),
            const SizedBox(height: 16),
            Glass(
              clear: true,
              child: Column(
                children: [
                  row(t('detail.service'), '${(b!['service'] as Map)['name']}'),
                  row(
                    t('detail.when'),
                    formatDateTime(DateTime.parse('${b!['startAt']}')),
                  ),
                  row(t('detail.total'), money(b!['priceMinor'] as num)),
                ],
              ),
            ),
            const SizedBox(height: 16),
            if (a.contains('confirm'))
              FeedbackButton(
                label: t('actions.confirmService'),
                onAction: () => act('confirm'),
              ),
            if (a.contains('pay'))
              FeedbackButton(
                label: t('actions.payTest'),
                onAction: () => act('pay', {'method': 'FAKE'}),
              ),
            if (a.contains('review'))
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: FeedbackButton(
                  label: t('actions.leaveReview'),
                  tone: ButtonTone.secondary,
                  onAction: () async {
                    review();
                    return false;
                  },
                ),
              ),
            if (a.contains('cancel')) ...[
              const SizedBox(height: 10),
              Text(
                t('booking.policy'),
                style: TextStyle(color: c.muted, fontSize: 12),
              ),
              const SizedBox(height: 8),
              FeedbackButton(
                label: t('actions.cancelBooking'),
                tone: ButtonTone.danger,
                icon: LucideIcons.calendarX2,
                onAction: () async {
                  cancel();
                  return false;
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}

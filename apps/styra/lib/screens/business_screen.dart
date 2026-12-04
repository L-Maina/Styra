import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../core/format.dart';
import '../core/saved.dart';
import '../core/session.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/kit.dart';
import '../widgets/feedback_button.dart';
import '../widgets/orbit_loader.dart';
import '../widgets/professionals.dart';

/// A business: cover (photo or tonal art) that stretches when you pull, name with the verified mark,
/// services to pick from, the team, photos, reviews (three, then "Show all"), hours. Picking a
/// service brings up the glass "Choose a time" bar; nothing is preselected. Save and Message sit in
/// the glass bar at the top.
class BusinessScreen extends StatefulWidget {
  const BusinessScreen({super.key, required this.slug});
  final String slug;
  @override
  State<BusinessScreen> createState() => _BusinessScreenState();
}

class _BusinessScreenState extends State<BusinessScreen> {
  Map<String, dynamic>? b;
  List<String> methods = const [];
  String? serviceId;
  String? error;
  bool saved = false;
  bool allReviews = false;
  final scroll = ScrollController();
  double offset = 0;

  bool get isCustomer =>
      !Session.instance.signedIn || Session.instance.role == 'CUSTOMER';

  @override
  void initState() {
    super.initState();
    scroll.addListener(() => setState(() => offset = scroll.offset));
    load();
  }

  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final d = await Api.instance.get('/businesses/${widget.slug}');
      if (!mounted) return;
      setState(() {
        b = d['business'] as Map<String, dynamic>;
        methods = ((d['paymentMethods'] as List?) ?? const []).cast<String>();
        error = null;
      });
      if (mounted) setState(() => saved = Saved.instance.has(widget.slug));
    } on ApiFailure catch (e) {
      if (mounted) setState(() => error = e.message);
    }
  }

  Future<void> toggleSave() async {
    if (!Session.instance.signedIn) {
      context.push('/signin?next=/b/${widget.slug}');
      return;
    }
    setState(() => saved = !saved);
    HapticFeedback.lightImpact();
    final next = await Saved.instance.toggle(widget.slug);
    if (!mounted) return;
    setState(() => saved = Saved.instance.has(widget.slug));
    showToast(
      context,
      next == null
          ? t('errors.NETWORK')
          : next
          ? t('saved.add')
          : t('saved.remove'),
      error: next == null,
    );
  }

  Future<void> message() async {
    if (!Session.instance.signedIn) {
      context.push('/signin?next=/b/${widget.slug}');
      return;
    }
    try {
      final d = await Api.instance.post('/conversations', {
        'businessSlug': widget.slug,
      });
      if (mounted) {
        context.push('/messages/${(d['conversation'] as Map)['id']}');
      }
    } on ApiFailure catch (e) {
      if (mounted) showToast(context, e.message, error: true);
    }
  }

  Map<String, dynamic>? get service => (b?['services'] as List?)
      ?.cast<Map<String, dynamic>>()
      .where((s) => s['id'] == serviceId)
      .firstOrNull;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final top = MediaQuery.viewPaddingOf(context).top;
    // The top buttons sit on the cover until it scrolls away (and on the skeleton while loading).
    final onCover = offset < 240;
    final bar = Positioned(
      top: top + 6,
      left: 12,
      right: 12,
      child: Row(
        children: [
          BackGlass(onMedia: onCover),
          const Spacer(),
          if (b != null && isCustomer) ...[
            GlassIcon(
              icon: LucideIcons.messageCircle,
              label: t('actions.messageBusiness'),
              onTap: message,
              onMedia: onCover,
            ),
            const SizedBox(width: 8),
            GlassIcon(
              icon: saved ? Icons.favorite_rounded : LucideIcons.heart,
              color: saved ? c.primary : null,
              label: saved ? t('saved.remove') : t('saved.add'),
              onTap: toggleSave,
              onMedia: onCover,
            ),
          ],
        ],
      ),
    );
    if (b == null) {
      return Scaffold(
        body: Aurora(
          child: Stack(
            children: [
              if (error != null)
                Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: EmptyNote(
                      title: error!,
                      body: '',
                      action: TextButton(
                        onPressed: load,
                        child: Text(t('actions.tryAgain')),
                      ),
                    ),
                  ),
                )
              else
                ListView(
                  padding: EdgeInsets.zero,
                  physics: const NeverScrollableScrollPhysics(),
                  children: [
                    const Skeleton(height: 300, radius: 0),
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: const [
                          Skeleton(height: 30, width: 220),
                          SizedBox(height: 10),
                          Skeleton(height: 16, width: 160),
                          SizedBox(height: 28),
                          Skeleton(height: 200, radius: 24),
                        ],
                      ),
                    ),
                  ],
                ),
              bar,
            ],
          ),
        ),
      );
    }
    final services = (b!['services'] as List).cast<Map<String, dynamic>>();
    final reviews = (b!['reviews'] as List).cast<Map<String, dynamic>>();
    final hours = (b!['hours'] as List).cast<Map<String, dynamic>>();
    final staff = ((b!['staff'] as List?) ?? const [])
        .cast<Map<String, dynamic>>();
    final gallery = ((b!['gallery'] as List?) ?? const [])
        .cast<Map<String, dynamic>>();
    final today =
        DateTime.now().toUtc().add(const Duration(hours: 3)).weekday % 7;
    final pull = offset < 0 ? -offset : 0.0;
    final cover = b!['coverUrl'] != null
        ? Image.network(
            '${b!['coverUrl']}',
            fit: BoxFit.cover,
            errorBuilder: (_, _, _) => TonalCover(
              name: '${b!['name']}',
              category: '${b!['category']}',
              height: 300,
              radius: 0,
              letterSize: 180,
            ),
          )
        : TonalCover(
            name: '${b!['name']}',
            category: '${b!['category']}',
            height: 300 + pull,
            radius: 0,
            letterSize: 180,
          );
    // The status bar turns white over the dark cover, then follows the theme once it scrolls away.
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: onCover
          ? SystemUiOverlayStyle.light
          : (Theme.of(context).brightness == Brightness.dark
                ? SystemUiOverlayStyle.light
                : SystemUiOverlayStyle.dark),
      child: Scaffold(
        body: Aurora(
          child: Stack(
            children: [
              ListView(
                controller: scroll,
                physics: const AlwaysScrollableScrollPhysics(
                  parent: BouncingScrollPhysics(),
                ),
                padding: EdgeInsets.only(
                  bottom: 150 + MediaQuery.viewPaddingOf(context).bottom,
                ),
                children: [
                  // The cover stretches as you pull down and drifts slower than the page as you scroll.
                  Transform.translate(
                    offset: Offset(0, offset < 0 ? offset : offset * 0.35),
                    child: SizedBox(
                      height: 300 + pull,
                      width: double.infinity,
                      child: cover,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 18, 16, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${b!['name']}'.toUpperCase(),
                          style: GoogleFonts.syne(
                            fontSize: 30,
                            fontWeight: FontWeight.w800,
                            height: 1,
                            letterSpacing: -0.5,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            if (b!['verified'] == true)
                              StatusPill(t('verify.badge'), tone: c.vip),
                            StatusPill(
                              ratingLabel(b!['rating'] as Map<String, dynamic>),
                              tone: c.primary,
                            ),
                            StatusPill(t('browse.category.${b!['category']}')),
                          ],
                        ),
                        if (b!['address'] != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 10),
                            child: Row(
                              children: [
                                Icon(
                                  LucideIcons.mapPin,
                                  size: 18,
                                  color: c.muted,
                                ),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    '${b!['address']}${b!['city'] != null ? ', ${b!['city']}' : ''}',
                                    style: TextStyle(color: c.muted),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        if (b!['description'] != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 12),
                            child: Text(
                              '${b!['description']}',
                              style: const TextStyle(
                                fontSize: 16,
                                height: 1.45,
                              ),
                            ),
                          ),
                        if (!isCustomer)
                          Padding(
                            padding: const EdgeInsets.only(top: 14),
                            child: Glass(
                              clear: true,
                              radius: 18,
                              padding: const EdgeInsets.all(14),
                              child: Text(
                                t('business.customersOnly', {
                                  'role': Session.instance.role == 'ADMIN'
                                      ? t('business.roleAdmin')
                                      : t('business.roleProvider'),
                                }),
                              ),
                            ),
                          ),
                        SectionTitle(t('business.services')),
                        GroupCard(
                          children: [
                            for (final s in services)
                              _ServiceRow(
                                s: s,
                                on: serviceId == s['id'],
                                onTap: isCustomer
                                    ? () => setState(
                                        () => serviceId = serviceId == s['id']
                                            ? null
                                            : s['id'] as String,
                                      )
                                    : null,
                              ),
                          ],
                        ),
                        if (staff.length > 1) ...[
                          SectionTitle(t('nav.team')),
                          SizedBox(
                            height: 96,
                            child: ListView.separated(
                              scrollDirection: Axis.horizontal,
                              itemCount: staff.length,
                              separatorBuilder: (_, _) =>
                                  const SizedBox(width: 14),
                              itemBuilder: (_, i) {
                                final n = '${staff[i]['name']}';
                                return SizedBox(
                                  width: 72,
                                  child: Column(
                                    children: [
                                      StaffAvatar(
                                        name: n,
                                        photoUrl:
                                            staff[i]['photoUrl'] as String?,
                                        size: 60,
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        n.split(' ').first,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                          fontSize: 13,
                                        ),
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
                          ),
                        ],
                        if (gallery.isNotEmpty) ...[
                          SectionTitle(t('nav.photos')),
                          SizedBox(
                            height: 150,
                            child: ListView.separated(
                              scrollDirection: Axis.horizontal,
                              itemCount: gallery.length,
                              separatorBuilder: (_, _) =>
                                  const SizedBox(width: 10),
                              itemBuilder: (_, i) => ClipRRect(
                                borderRadius: BorderRadius.circular(20),
                                child: Image.network(
                                  '${gallery[i]['url']}',
                                  width: 150,
                                  height: 150,
                                  fit: BoxFit.cover,
                                  semanticLabel:
                                      gallery[i]['caption'] as String?,
                                  // A photo that can't load is a quiet tile, not a skeleton
                                  // (skeletons mean "still loading").
                                  errorBuilder: (_, _, _) => Container(
                                    width: 150,
                                    height: 150,
                                    color: c.foreground.withValues(alpha: 0.06),
                                    alignment: Alignment.center,
                                    child: Icon(
                                      LucideIcons.imageOff,
                                      color: c.foreground.withValues(
                                        alpha: 0.35,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                        SectionTitle(t('business.reviews')),
                        if (reviews.isEmpty)
                          Glass(
                            clear: true,
                            radius: 20,
                            padding: const EdgeInsets.all(18),
                            child: Center(
                              child: Text(
                                t('business.noReviews'),
                                style: TextStyle(color: c.muted),
                              ),
                            ),
                          )
                        else ...[
                          AnimatedSize(
                            duration: Motion.base,
                            curve: Motion.standard,
                            alignment: Alignment.topCenter,
                            child: GroupCard(
                              children: [
                                for (final r in reviews.take(
                                  allReviews ? reviews.length : 3,
                                ))
                                  Padding(
                                    padding: const EdgeInsets.all(14),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            for (var i = 1; i <= 5; i++)
                                              Icon(
                                                i <= (r['rating'] as num)
                                                    ? Icons.star_rounded
                                                    : Icons
                                                          .star_outline_rounded,
                                                size: 16,
                                                color: c.vip,
                                              ),
                                            const SizedBox(width: 8),
                                            Expanded(
                                              child: Text(
                                                '${r['author']}',
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                        if (r['comment'] != null)
                                          Padding(
                                            padding: const EdgeInsets.only(
                                              top: 6,
                                            ),
                                            child: Text(
                                              '${r['comment']}',
                                              style: const TextStyle(
                                                height: 1.4,
                                              ),
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          if (reviews.length > 3)
                            Center(
                              child: TextButton(
                                onPressed: () =>
                                    setState(() => allReviews = !allReviews),
                                child: Text(
                                  allReviews
                                      ? t('actions.close')
                                      : '${t('actions.view')} · ${reviews.length}',
                                  style: TextStyle(
                                    color: c.link,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                        ],
                        SectionTitle(t('business.hours')),
                        Glass(
                          clear: true,
                          radius: 24,
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Column(
                            children: [
                              for (final d in [1, 2, 3, 4, 5, 6, 0])
                                Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 16,
                                    vertical: 9,
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          t('business.weekday.$d'),
                                          style: TextStyle(
                                            fontWeight: d == today
                                                ? FontWeight.w800
                                                : FontWeight.w500,
                                          ),
                                        ),
                                      ),
                                      Text(
                                        () {
                                          final h = hours
                                              .where((x) => x['weekday'] == d)
                                              .toList();
                                          return h.isEmpty
                                              ? t('business.closed')
                                              : h
                                                    .map(
                                                      (x) =>
                                                          '${_hm(x['start'])} – ${_hm(x['end'])}',
                                                    )
                                                    .join(', ');
                                        }(),
                                        style: TextStyle(
                                          color: d == today
                                              ? c.foreground
                                              : c.muted,
                                          fontWeight: d == today
                                              ? FontWeight.w700
                                              : null,
                                          fontFeatures: const [
                                            FontFeature.tabularFigures(),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              // A soft glass fade under the top buttons once the cover has scrolled away.
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                height: top + 60,
                child: IgnorePointer(
                  child: AnimatedOpacity(
                    opacity: offset > 220 ? 1 : 0,
                    duration: Motion.fast,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            c.background,
                            c.background.withValues(alpha: 0),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              bar,
              AnimatedPositioned(
                duration: Motion.slow,
                curve: Motion.sheet,
                left: 16,
                right: 16,
                bottom: service != null
                    ? MediaQuery.viewPaddingOf(context).bottom + 12
                    : -140,
                child: service == null
                    ? const SizedBox.shrink()
                    : Glass(
                        radius: 30,
                        padding: const EdgeInsets.fromLTRB(18, 10, 10, 10),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    '${service!['name']}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16,
                                    ),
                                  ),
                                  Text(
                                    '${formatDuration((service!['durationMin'] as num).toInt())} · ${money(service!['priceMinor'] as num)}',
                                    style: TextStyle(
                                      color: c.muted,
                                      fontSize: 13,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            FeedbackButton(
                              label: t('actions.book'),
                              expand: false,
                              onAction: () async {
                                if (!Session.instance.signedIn) {
                                  context.push(
                                    '/signin?next=/b/${widget.slug}',
                                  );
                                  return false;
                                }
                                showModalBottomSheet<void>(
                                  context: context,
                                  isScrollControlled: true,
                                  useSafeArea: true,
                                  backgroundColor: Colors.transparent,
                                  barrierColor: Colors.black.withValues(
                                    alpha: 0.35,
                                  ),
                                  builder: (_) => BookingSheet(
                                    business: b!,
                                    service: service!,
                                    methods: methods,
                                  ),
                                );
                                return false;
                              },
                            ),
                          ],
                        ),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ServiceRow extends StatelessWidget {
  const _ServiceRow({required this.s, required this.on, required this.onTap});
  final Map<String, dynamic> s;
  final bool on;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Pressable(
      label: '${s['name']}',
      onTap: onTap,
      child: AnimatedContainer(
        duration: Motion.fast,
        color: on ? c.primary.withValues(alpha: 0.10) : Colors.transparent,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${s['name']}',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    formatDuration((s['durationMin'] as num).toInt()),
                    style: TextStyle(color: c.muted, fontSize: 14),
                  ),
                ],
              ),
            ),
            Text(
              money(s['priceMinor'] as num),
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
            const SizedBox(width: 12),
            AnimatedContainer(
              duration: Motion.fast,
              curve: Motion.spring,
              width: 26,
              height: 26,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: on ? c.primary : Colors.transparent,
                border: Border.all(
                  color: on ? c.primary : c.foreground.withValues(alpha: 0.3),
                  width: 1.5,
                ),
              ),
              child: on
                  ? Icon(LucideIcons.check, size: 17, color: c.onPrimary)
                  : null,
            ),
          ],
        ),
      ),
    );
  }
}

String _hm(Object? v) {
  final p = '$v'.split(':');
  final h = int.parse(p[0]), m = p[1];
  return '${h % 12 == 0 ? 12 : h % 12}:$m ${h < 12 ? 'am' : 'pm'}';
}

/// Book: with whom, which day (jumps to the first free day), which time (taken times greyed out),
/// then pay. Success only after the server confirms the payment.
class BookingSheet extends StatefulWidget {
  const BookingSheet({
    super.key,
    required this.business,
    required this.service,
    required this.methods,
  });
  final Map<String, dynamic> business, service;
  final List<String> methods;
  @override
  State<BookingSheet> createState() => _BookingSheetState();
}

class _BookingSheetState extends State<BookingSheet> {
  late final days = List.generate(
    14,
    (i) => DateTime.now().add(Duration(days: i)),
  );
  int day = 0;
  bool autoDay = true;
  String? staffId;
  List<Map<String, dynamic>>? slots;
  Map<String, dynamic>? slot;
  Map<String, dynamic>? booking;
  bool paid = false;
  String? error;
  final phone = TextEditingController(
    text: '${Session.instance.user?['phone'] ?? ''}',
  );

  @override
  void initState() {
    super.initState();
    loadSlots();
    // With a team, start by choosing who (or anyone available), then the time.
    if (_staff.length > 1) {
      WidgetsBinding.instance.addPostFrameCallback((_) => choosePro());
    }
  }

  List<Map<String, dynamic>> get _staff =>
      ((widget.business['staff'] as List?) ?? const [])
          .cast<Map<String, dynamic>>();

  Future<void> choosePro() async {
    final pick = await pickProfessional(
      context,
      slug: '${widget.business['slug']}',
      staff: _staff,
      current: staffId,
    );
    if (pick == null || !mounted) return;
    HapticFeedback.selectionClick();
    setState(() => staffId = pick.id);
    loadSlots();
  }

  Future<void> loadSlots() async {
    setState(() {
      slots = null;
      slot = null;
    });
    try {
      final d = await Api.instance.get(
        '/businesses/${widget.business['slug']}/slots?serviceId=${widget.service['id']}&date=${dayKey(days[day])}${staffId != null ? '&staffId=$staffId' : ''}',
      );
      final free = (d['slots'] as List).cast<Map<String, dynamic>>();
      if (autoDay && free.isEmpty && day < 6) {
        day++;
        return loadSlots();
      }
      autoDay = false;
      final taken = ((d['taken'] as List?) ?? const []).map(
        (s) => <String, dynamic>{'startAt': s, 'taken': true},
      );
      setState(
        () =>
            slots = [...free, ...taken]
              ..sort((a, b) => '${a['startAt']}'.compareTo('${b['startAt']}')),
      );
    } on ApiFailure catch (e) {
      setState(() {
        error = e.message;
        slots = [];
      });
    }
  }

  Future<bool> book() async {
    setState(() => error = null);
    try {
      final d = await Api.instance.post('/bookings', {
        'serviceId': widget.service['id'],
        'startAt': slot!['startAt'],
        if ('${slot!['staffId'] ?? ''}'.isNotEmpty) 'staffId': slot!['staffId'],
      }, _key());
      setState(() => booking = d['booking'] as Map<String, dynamic>);
      return true;
    } on ApiFailure catch (e) {
      setState(() => error = e.message);
      if (e.code == 'SLOT_TAKEN') loadSlots();
      return false;
    }
  }

  Future<bool> pay(String method) async {
    setState(() => error = null);
    try {
      final code = booking!['code'];
      final d = await Api.instance.post('/bookings/$code/pay', {
        'method': method,
        if (method == 'MPESA') 'phone': phone.text.trim(),
      }, '${booking!['id']}:$method');
      var status = '${(d['booking'] as Map)['status']}';
      // M-Pesa: wait for the customer to approve on their phone; only CONFIRMED counts as paid.
      for (var i = 0; status == 'PENDING' && i < 45; i++) {
        await Future<void>.delayed(const Duration(seconds: 2));
        status =
            '${((await Api.instance.get('/bookings/$code'))['booking'] as Map)['status']}';
      }
      if (status != 'CONFIRMED') {
        final left =
            DateTime.tryParse(
              '${booking!['expiresAt'] ?? ''}',
            )?.difference(DateTime.now()).inMinutes ??
            0;
        setState(
          () => error = t('checkout.mpesaTimeout', {
            'time': formatDuration(left.clamp(0, 15)),
          }),
        );
        return false;
      }
      Future.delayed(const Duration(milliseconds: 600), () {
        if (mounted) setState(() => paid = true);
      });
      return true;
    } on ApiFailure catch (e) {
      setState(() => error = e.message);
      return false;
    }
  }

  String _key() =>
      '${DateTime.now().microsecondsSinceEpoch}-${Random.secure().nextInt(1 << 32)}';

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final staff = ((widget.business['staff'] as List?) ?? const [])
        .cast<Map<String, dynamic>>();
    Widget pill(
      String label,
      bool on,
      VoidCallback? tap, {
      bool struck = false,
    }) => Pressable(
      label: label,
      onTap: tap,
      child: AnimatedContainer(
        duration: Motion.fast,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        decoration: BoxDecoration(
          color: on
              ? c.primary
              : c.foreground.withValues(alpha: struck ? 0.03 : 0.07),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontWeight: FontWeight.w600,
            color: on
                ? c.onPrimary
                : struck
                ? c.foreground.withValues(alpha: 0.35)
                : c.foreground,
            decoration: struck ? TextDecoration.lineThrough : null,
          ),
        ),
      ),
    );
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Glass(
        radius: 32,
        clear: true,
        tint: Theme.of(context).brightness == Brightness.dark
            ? const Color(0xB31E1C1A)
            : const Color(0x9EFFFFFF),
        padding: const EdgeInsets.fromLTRB(20, 10, 20, 20),
        child: SafeArea(
          top: false,
          child: AnimatedSwitcher(
            duration: Motion.base,
            child: paid
                ? Column(
                    key: const ValueKey('done'),
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const SizedBox(height: 16),
                      TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: 1),
                        duration: Motion.slow,
                        curve: Motion.spring,
                        builder: (_, v, _) => Transform.scale(
                          scale: v,
                          child: Icon(
                            LucideIcons.circleCheck,
                            size: 72,
                            color: c.success,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        t('booking.confirmed.title'),
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        t('booking.confirmed.body'),
                        textAlign: TextAlign.center,
                        style: TextStyle(color: c.muted),
                      ),
                      const SizedBox(height: 20),
                      FeedbackButton(
                        label: t('nav.bookings'),
                        onAction: () async {
                          Navigator.pop(context);
                          context.go('/bookings');
                          return true;
                        },
                      ),
                    ],
                  )
                : Column(
                    key: ValueKey(booking == null ? 'time' : 'pay'),
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 40,
                          height: 5,
                          decoration: BoxDecoration(
                            color: c.foreground.withValues(alpha: 0.3),
                            borderRadius: BorderRadius.circular(9),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        t('booking.sheet.title', {
                          'service': widget.service['name'],
                        }),
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      if (error != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 10),
                          child: Text(
                            error!,
                            style: TextStyle(
                              color: c.danger,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      if (booking == null) ...[
                        if (staff.length > 1) ...[
                          const SizedBox(height: 14),
                          Text(
                            t('booking.sheet.withWho'),
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          const SizedBox(height: 8),
                          Builder(
                            builder: (_) {
                              final chosen = staff
                                  .where((m) => m['id'] == staffId)
                                  .firstOrNull;
                              return Pressable(
                                label: t('booking.sheet.change'),
                                onTap: choosePro,
                                child: Container(
                                  padding: const EdgeInsets.fromLTRB(
                                    8,
                                    8,
                                    14,
                                    8,
                                  ),
                                  decoration: BoxDecoration(
                                    color: c.foreground.withValues(alpha: 0.07),
                                    borderRadius: BorderRadius.circular(18),
                                  ),
                                  child: Row(
                                    children: [
                                      chosen == null
                                          ? Container(
                                              width: 40,
                                              height: 40,
                                              decoration: BoxDecoration(
                                                shape: BoxShape.circle,
                                                color: c.primary.withValues(
                                                  alpha: 0.16,
                                                ),
                                              ),
                                              child: Icon(
                                                LucideIcons.shuffle,
                                                size: 18,
                                                color: c.link,
                                              ),
                                            )
                                          : StaffAvatar(
                                              name: '${chosen['name']}',
                                              photoUrl:
                                                  chosen['photoUrl'] as String?,
                                              size: 40,
                                            ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Text(
                                          chosen == null
                                              ? t('booking.sheet.anyoneTitle')
                                              : '${chosen['name']}',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ),
                                      Text(
                                        t('booking.sheet.change'),
                                        style: TextStyle(
                                          color: c.link,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                        ],
                        const SizedBox(height: 14),
                        Text(
                          t('booking.sheet.pickDay'),
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          height: 76,
                          child: ListView.builder(
                            scrollDirection: Axis.horizontal,
                            itemCount: days.length,
                            itemBuilder: (_, i) => Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: _DayTile(
                                date: days[i],
                                on: day == i,
                                onTap: () {
                                  autoDay = false;
                                  setState(() => day = i);
                                  loadSlots();
                                },
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          t('booking.sheet.pickTime'),
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 8),
                        if (slots == null)
                          const Padding(
                            padding: EdgeInsets.all(24),
                            child: Center(child: OrbitLoader(size: 28)),
                          )
                        else if (slots!
                            .where((s) => s['taken'] != true)
                            .isEmpty)
                          Text(t('booking.sheet.noTimes'))
                        else
                          ConstrainedBox(
                            constraints: const BoxConstraints(maxHeight: 200),
                            child: GridView.count(
                              crossAxisCount: 4,
                              mainAxisSpacing: 8,
                              crossAxisSpacing: 8,
                              childAspectRatio: 2.1,
                              shrinkWrap: true,
                              children: [
                                for (final s in slots!)
                                  pill(
                                    formatTime(
                                      DateTime.parse('${s['startAt']}'),
                                    ),
                                    slot?['startAt'] == s['startAt'],
                                    s['taken'] == true
                                        ? null
                                        : () {
                                            HapticFeedback.selectionClick();
                                            setState(() => slot = s);
                                          },
                                    struck: s['taken'] == true,
                                  ),
                              ],
                            ),
                          ),
                        const SizedBox(height: 10),
                        Text(
                          t('booking.policy'),
                          style: TextStyle(color: c.muted, fontSize: 12),
                        ),
                        const SizedBox(height: 14),
                        FeedbackButton(
                          label: t('actions.bookAndPay'),
                          enabled: slot != null,
                          onAction: book,
                        ),
                      ] else ...[
                        const SizedBox(height: 10),
                        Text(
                          t('checkout.payNow', {
                            'amount': money(booking!['priceMinor'] as num),
                          }),
                        ),
                        const SizedBox(height: 14),
                        if (widget.methods.contains('MPESA')) ...[
                          TextField(
                            controller: phone,
                            keyboardType: TextInputType.phone,
                            decoration: InputDecoration(
                              labelText: t('checkout.phoneLabel'),
                              filled: true,
                              fillColor: c.surface2,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(16),
                                borderSide: BorderSide.none,
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          FeedbackButton(
                            label: t('actions.payMpesa'),
                            onAction: () => pay('MPESA'),
                          ),
                        ],
                        if (widget.methods.contains('FAKE')) ...[
                          const SizedBox(height: 10),
                          FeedbackButton(
                            label: t('actions.payTest'),
                            tone: widget.methods.contains('MPESA')
                                ? ButtonTone.secondary
                                : ButtonTone.primary,
                            onAction: () => pay('FAKE'),
                          ),
                        ],
                        if (!widget.methods.contains('MPESA') &&
                            !widget.methods.contains('FAKE')) ...[
                          Text(t('checkout.noMethods')),
                          const SizedBox(height: 12),
                          OutlinedButton(
                            onPressed: () => Navigator.of(context).maybePop(),
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size.fromHeight(52),
                            ),
                            child: Text(t('actions.close')),
                          ),
                        ],
                      ],
                    ],
                  ),
          ),
        ),
      ),
    );
  }
}

/// A day in the booking sheet: weekday above, the date large, month below.
class _DayTile extends StatelessWidget {
  const _DayTile({required this.date, required this.on, required this.onTap});
  final DateTime date;
  final bool on;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final parts = formatDate(date).split(' '); // "Mon 4 Dec"
    final fg = on ? c.onPrimary : c.foreground;
    return Pressable(
      label: formatDate(date),
      onTap: onTap,
      child: AnimatedContainer(
        duration: Motion.fast,
        curve: Motion.standard,
        width: 58,
        decoration: BoxDecoration(
          color: on ? c.primary : c.foreground.withValues(alpha: 0.07),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              parts[0],
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: fg.withValues(alpha: on ? 1 : 0.7),
              ),
            ),
            Text(
              parts.length > 1 ? parts[1] : '',
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: fg,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
            Text(
              parts.length > 2 ? parts[2] : '',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: fg.withValues(alpha: on ? 1 : 0.6),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:go_router/go_router.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../core/saved.dart';
import '../core/session.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/feedback_button.dart';
import '../widgets/kit.dart';

const _cats = ['BARBER', 'BRAIDS', 'HAIR', 'NAILS', 'SPA', 'MASSAGE', 'MAKEUP'];

/// Home: the motto, one search capsule with its filters folded in, and businesses as glass cards.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final q = TextEditingController();
  String? category;
  bool openNow = false;
  int? maxPrice;
  String sort = 'rating';
  List<Map<String, dynamic>>? items;
  String? error;

  int get filterCount => [
    category != null,
    openNow,
    maxPrice != null,
    sort != 'rating',
  ].where((x) => x).length;

  @override
  void initState() {
    super.initState();
    load();
  }

  /// The last known position, only if location was already allowed; otherwise nothing.
  Future<Map<String, String>> _nearby() async {
    if (sort != 'rating') return const {};
    try {
      final p = await Geolocator.checkPermission();
      if (p != LocationPermission.whileInUse &&
          p != LocationPermission.always) {
        return const {};
      }
      final pos = await Geolocator.getLastKnownPosition().timeout(
        const Duration(seconds: 2),
        onTimeout: () => null,
      );
      return pos == null
          ? const {}
          : {'lat': '${pos.latitude}', 'lng': '${pos.longitude}'};
    } catch (_) {
      return const {};
    }
  }

  Future<void> load() async {
    setState(() => error = null);
    final params = {
      if (q.text.trim().isNotEmpty) 'q': q.text.trim(),
      'category': ?category,
      if (openNow) 'open': '1',
      if (maxPrice != null) 'maxPrice': '$maxPrice',
      if (sort != 'rating') 'sort': sort,
      'limit': '30',
      // Closest first when the person has already shared their location (Home never asks).
      ...await _nearby(),
    };
    try {
      final d = await Api.instance.get(
        '/businesses?${Uri(queryParameters: params).query}',
      );
      setState(() => items = (d['items'] as List).cast<Map<String, dynamic>>());
    } on ApiFailure catch (e) {
      setState(() => error = e.message);
    }
  }

  void openFilters() {
    showGlassSheet<void>(
      context,
      builder: (context) => StatefulBuilder(
        builder: (context, set) {
          final c = context.c;
          Widget heading(String text) => Padding(
            padding: const EdgeInsets.only(top: 18, bottom: 10),
            child: Text(
              text,
              style: TextStyle(
                color: c.muted,
                fontWeight: FontWeight.w700,
                fontSize: 13,
              ),
            ),
          );
          Widget wrap(List<Widget> kids) =>
              Wrap(spacing: 8, runSpacing: 8, children: kids);
          void pick(VoidCallback f) {
            set(f);
            setState(() {});
            load();
          }

          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                t('browse.filters'),
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                ),
              ),
              heading(t('browse.categories')),
              wrap([
                for (final cat in _cats)
                  ChoicePill(
                    label: t('browse.category.$cat'),
                    on: category == cat,
                    onTap: () =>
                        pick(() => category = category == cat ? null : cat),
                  ),
              ]),
              heading(t('browse.when')),
              wrap([
                ChoicePill(
                  label: t('browse.openNow'),
                  icon: LucideIcons.clock,
                  on: openNow,
                  onTap: () => pick(() => openNow = !openNow),
                ),
              ]),
              heading(t('browse.price')),
              wrap([
                for (final p in [100000, 200000, 500000])
                  ChoicePill(
                    label: t('browse.under', {'price': money(p)}),
                    on: maxPrice == p,
                    onTap: () =>
                        pick(() => maxPrice = maxPrice == p ? null : p),
                  ),
              ]),
              heading(t('browse.sortBy')),
              wrap([
                for (final o in ['rating', 'price', 'new'])
                  ChoicePill(
                    label: t('browse.sort.$o'),
                    on: sort == o,
                    onTap: () => pick(() => sort = o),
                  ),
              ]),
              const SizedBox(height: 20),
              Row(
                children: [
                  if (filterCount > 0)
                    TextButton(
                      onPressed: () => pick(() {
                        category = null;
                        openNow = false;
                        maxPrice = null;
                        sort = 'rating';
                      }),
                      child: Text(
                        t('actions.clearFilters'),
                        style: TextStyle(
                          color: c.link,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  const Spacer(),
                  FeedbackButton(
                    label: t('browse.done'),
                    expand: false,
                    onAction: () async {
                      Navigator.pop(context);
                      return false;
                    },
                  ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return RefreshIndicator(
      onRefresh: load,
      color: c.primary,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(
          parent: BouncingScrollPhysics(),
        ),
        padding: EdgeInsets.fromLTRB(
          16,
          MediaQuery.viewPaddingOf(context).top + 12,
          16,
          130,
        ),
        children: [
          const Align(
            alignment: Alignment.centerLeft,
            child: StyraLogo(height: 26),
          ),
          const SizedBox(height: 28),
          Text(
            t('brand.motto').toUpperCase(),
            style: GoogleFonts.syne(
              fontSize: 40,
              height: 0.95,
              fontWeight: FontWeight.w800,
              letterSpacing: -1,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            t('welcome.lead'),
            style: TextStyle(
              color: c.foreground.withValues(alpha: 0.85),
              fontSize: 16,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 20),
          Glass(
            radius: 99,
            clear: true,
            padding: const EdgeInsets.only(left: 18, right: 6),
            child: Row(
              children: [
                const Icon(LucideIcons.search, size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: q,
                    textInputAction: TextInputAction.search,
                    onSubmitted: (_) => load(),
                    decoration: InputDecoration(
                      hintText: t('browse.searchPlaceholder'),
                      border: InputBorder.none,
                    ),
                  ),
                ),
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    IconButton.filled(
                      tooltip: t('browse.filters'),
                      onPressed: openFilters,
                      style: IconButton.styleFrom(
                        backgroundColor: filterCount > 0
                            ? c.primary
                            : Colors.transparent,
                        foregroundColor: filterCount > 0
                            ? c.onPrimary
                            : c.foreground,
                      ),
                      icon: const Icon(LucideIcons.slidersHorizontal),
                    ),
                    if (filterCount > 0)
                      Positioned(
                        right: 0,
                        top: 0,
                        child: Glass(
                          radius: 99,
                          clear: true,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 1,
                          ),
                          child: Text(
                            '$filterCount',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          SectionTitle(t('browse.title')),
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
                padding: EdgeInsets.only(bottom: 14),
                child: Skeleton(height: 240, radius: 28),
              )
          else if (items!.isEmpty)
            EmptyNote(
              title: t('browse.emptyTitle'),
              body: t('browse.emptyBody'),
            )
          else
            for (final (i, b) in items!.indexed)
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: 1),
                duration: Motion.slow + Motion.rowStagger * i,
                curve: Motion.standard,
                builder: (context, v, child) => Opacity(
                  opacity: v,
                  child: Transform.translate(
                    offset: Offset(0, 12 * (1 - v)),
                    child: child,
                  ),
                ),
                child: BusinessCard(b: b),
              ),
        ],
      ),
    );
  }
}

/// A business as a clear-glass card: tonal cover (or photo), name with the verified mark, rating,
/// category and area, from-price. Presses in a little; opens the business.
class BusinessCard extends StatelessWidget {
  const BusinessCard({super.key, required this.b});
  final Map<String, dynamic> b;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Stack(
        children: [
          Pressable(
            label: '${b['name']}',
            onTap: () => context.push('/b/${b['slug']}'),
            child: Glass(
              clear: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  b['coverUrl'] != null
                      ? Image.network(
                          '${b['coverUrl']}',
                          height: 160,
                          width: double.infinity,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => TonalCover(
                            name: '${b['name']}',
                            category: '${b['category']}',
                            radius: 0,
                          ),
                        )
                      : TonalCover(
                          name: '${b['name']}',
                          category: '${b['category']}',
                          radius: 0,
                        ),
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      '${b['name']}',
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 17,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  if (b['verified'] == true)
                                    Padding(
                                      padding: const EdgeInsets.only(left: 6),
                                      child: Icon(
                                        LucideIcons.badgeCheck,
                                        size: 18,
                                        color: c.vip,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            const Icon(Icons.star_rounded, size: 16),
                            const SizedBox(width: 3),
                            Text(
                              ratingLabel(b['rating'] as Map<String, dynamic>),
                              style: const TextStyle(fontSize: 14),
                            ),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${t('browse.category.${b['category']}')} · ${b['address'] ?? b['city'] ?? ''}',
                          style: TextStyle(color: c.muted, fontSize: 14),
                        ),
                        if (b['fromPriceMinor'] != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Text(
                              t('browse.from', {
                                'price': money(b['fromPriceMinor'] as num),
                              }),
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          // Save from the list, like the web: a heart on the cover that every screen keeps in step.
          Positioned(top: 10, right: 10, child: _Heart(slug: '${b['slug']}')),
        ],
      ),
    );
  }
}

class _Heart extends StatelessWidget {
  const _Heart({required this.slug});
  final String slug;
  @override
  Widget build(BuildContext context) {
    final role = Session.instance.role;
    if (Session.instance.signedIn && role != 'CUSTOMER') {
      return const SizedBox.shrink();
    }
    return ListenableBuilder(
      listenable: Saved.instance,
      builder: (context, _) {
        final on = Saved.instance.has(slug);
        return GlassIcon(
          icon: on ? Icons.favorite_rounded : LucideIcons.heart,
          color: on ? context.c.primary : null,
          onMedia: true,
          label: on ? t('saved.remove') : t('saved.add'),
          onTap: () async {
            if (!Session.instance.signedIn) {
              context.push('/signin?next=/b/$slug');
              return;
            }
            final next = await Saved.instance.toggle(slug);
            if (context.mounted) {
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
          },
        );
      },
    );
  }
}

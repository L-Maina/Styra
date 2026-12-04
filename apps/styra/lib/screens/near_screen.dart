import 'dart:async';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/feedback_button.dart';
import '../widgets/kit.dart';

const _nairobi = LatLng(-1.2864, 36.8172);
const _cats = ['BARBER', 'BRAIDS', 'HAIR', 'NAILS', 'SPA', 'MASSAGE', 'MAKEUP'];
// The same tiles as the web (src/app/(v2)/near/near-map.tsx): calm grey bases in each theme.
const _tiles = {
  Brightness.dark:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  Brightness.light:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
};

enum _Phase { prompt, locating, ready }

/// Near me: a full-screen map with price pins, glass category pills on top and a swipeable row of
/// glass cards at the bottom. Swiping a card flies the map to it; tapping a pin brings its card up.
/// Location is asked for once, with the reason, and only used while browsing.
class NearScreen extends StatefulWidget {
  const NearScreen({super.key});
  @override
  State<NearScreen> createState() => _NearScreenState();
}

class _NearScreenState extends State<NearScreen> with TickerProviderStateMixin {
  final map = MapController();
  final pages = PageController(viewportFraction: 0.82);
  _Phase phase = _Phase.prompt;
  LatLng? me;
  bool denied = false;
  String? category;
  List<Map<String, dynamic>>? items;
  int selected = 0;
  StreamSubscription<Position>? watch;
  LatLng? fetchedAt;

  LatLng get centre => me ?? _nairobi;
  List<Map<String, dynamic>> get located =>
      (items ?? const []).where((b) => b['location'] != null).toList();

  @override
  void initState() {
    super.initState();
    // Pins show straight away (around Nairobi, behind the prompt); someone who already allowed
    // location skips the prompt and is located at once.
    load();
    Geolocator.checkPermission()
        .then((p) {
          if (mounted &&
              (p == LocationPermission.whileInUse ||
                  p == LocationPermission.always)) {
            locate();
          }
        })
        .catchError((_) {});
  }

  Future<void> locate() async {
    setState(() {
      phase = _Phase.locating;
      denied = false;
    });
    // Never leave the person waiting: the last known position answers at once, a fresh fix gets
    // eight seconds, and anything slower falls back to central Nairobi with a note.
    try {
      var perm = await Geolocator.checkPermission().timeout(
        const Duration(seconds: 5),
      );
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission().timeout(
          const Duration(seconds: 30),
        );
      }
      if (perm == LocationPermission.denied ||
          perm == LocationPermission.deniedForever) {
        denied = true;
      } else {
        final last = await Geolocator.getLastKnownPosition().timeout(
          const Duration(seconds: 3),
          onTimeout: () => null,
        );
        final p =
            last ??
            await Geolocator.getCurrentPosition(
              locationSettings: const LocationSettings(
                accuracy: LocationAccuracy.medium,
              ),
            ).timeout(const Duration(seconds: 8));
        me = LatLng(p.latitude, p.longitude);
        follow();
      }
    } catch (_) {
      denied = me == null;
    }
    if (!mounted) return;
    setState(() => phase = _Phase.ready);
    _fly(centre, 13);
    load();
  }

  /// Follows the person while this screen is open: distances update as they move, and the list
  /// refreshes after about a kilometre. Stops when they leave the screen.
  void follow() {
    watch?.cancel();
    watch =
        Geolocator.getPositionStream(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.medium,
            distanceFilter: 25,
          ),
        ).listen((p) {
          if (!mounted) return;
          setState(() => me = LatLng(p.latitude, p.longitude));
          if (fetchedAt != null &&
              const Distance().as(LengthUnit.Meter, fetchedAt!, me!) > 1000) {
            load();
          }
        }, onError: (_) {});
  }

  /// Distance from where the person is now, worked out on the device so it is always current.
  String? away(Map<String, dynamic> b) {
    final l = b['location'] as Map?;
    if (l == null) return null;
    double? km;
    if (me != null) {
      km =
          const Distance().as(
            LengthUnit.Meter,
            me!,
            LatLng((l['lat'] as num).toDouble(), (l['lng'] as num).toDouble()),
          ) /
          1000;
    } else if (b['distanceKm'] != null) {
      km = (b['distanceKm'] as num).toDouble();
    }
    if (km == null || denied) return null;
    return t('near.away', {
      'km': km < 10 ? km.toStringAsFixed(1) : km.round().toString(),
    });
  }

  void skip() {
    setState(() {
      phase = _Phase.ready;
      denied = true;
    });
    load();
  }

  Future<void> load() async {
    setState(() => items = null);
    fetchedAt = centre;
    final q = {
      'lat': '${centre.latitude}',
      'lng': '${centre.longitude}',
      'radiusKm': '25',
      'limit': '50',
      'category': ?category,
    };
    try {
      final d = await Api.instance.get(
        '/businesses?${Uri(queryParameters: q).query}',
      );
      if (!mounted) return;
      setState(() {
        items = (d['items'] as List).cast<Map<String, dynamic>>();
        selected = 0;
      });
      if (pages.hasClients) pages.jumpToPage(0);
    } on ApiFailure catch (e) {
      if (mounted) {
        setState(() => items = []);
        showToast(context, e.message, error: true);
      }
    }
  }

  /// A short eased flight instead of a jump.
  void _fly(LatLng to, [double? zoom]) {
    final from = map.camera.center;
    final z0 = map.camera.zoom, z1 = zoom ?? z0;
    final a = AnimationController(
      vsync: this,
      duration: MediaQuery.of(context).disableAnimations
          ? Duration.zero
          : const Duration(milliseconds: 650),
    );
    final curve = CurvedAnimation(parent: a, curve: Motion.sheet);
    a.addListener(() {
      final t = curve.value;
      map.move(
        LatLng(
          from.latitude + (to.latitude - from.latitude) * t,
          from.longitude + (to.longitude - from.longitude) * t,
        ),
        z0 + (z1 - z0) * t,
      );
    });
    a.forward().whenComplete(a.dispose);
  }

  void focus(int i, {bool fromPin = false}) {
    final list = located;
    if (i < 0 || i >= list.length) return;
    HapticFeedback.selectionClick();
    setState(() => selected = i);
    final l = list[i]['location'] as Map;
    _fly(
      LatLng((l['lat'] as num).toDouble(), (l['lng'] as num).toDouble()),
      map.camera.zoom < 14 ? 14 : null,
    );
    if (fromPin && pages.hasClients) {
      pages.animateToPage(i, duration: Motion.slow, curve: Motion.sheet);
    }
  }

  /// The same glass filter sheet as Home: categories as pills, applied as you tap.
  void openFilters() {
    showGlassSheet<void>(
      context,
      builder: (context) => StatefulBuilder(
        builder: (context, set) {
          final c = context.c;
          void pick(String? cat) {
            set(() {});
            setState(() => category = cat);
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
              Padding(
                padding: const EdgeInsets.only(top: 18, bottom: 10),
                child: Text(
                  t('browse.categories'),
                  style: TextStyle(
                    color: c.muted,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
              ),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final cat in _cats)
                    ChoicePill(
                      label: t('browse.category.$cat'),
                      on: category == cat,
                      onTap: () => pick(category == cat ? null : cat),
                    ),
                ],
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  if (category != null)
                    TextButton(
                      onPressed: () => pick(null),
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
  void dispose() {
    watch?.cancel();
    pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final b = Theme.of(context).brightness;
    final top = MediaQuery.viewPaddingOf(context).top;
    final bottom = MediaQuery.viewPaddingOf(context).bottom;
    final list = located;
    return Stack(
      children: [
        Positioned.fill(
          child: Semantics(
            label: t('near.mapLabel'),
            child: FlutterMap(
              mapController: map,
              options: MapOptions(
                initialCenter: _nairobi,
                initialZoom: 12.5,
                backgroundColor: c.background,
                interactionOptions: const InteractionOptions(
                  flags: InteractiveFlag.all & ~InteractiveFlag.rotate,
                ),
              ),
              children: [
                TileLayer(
                  urlTemplate: _tiles[b]!,
                  userAgentPackageName: 'com.styra.styra',
                  key: ValueKey(b),
                ),
                MarkerLayer(
                  markers: [
                    for (final (i, x) in list.indexed)
                      Marker(
                        point: LatLng(
                          ((x['location'] as Map)['lat'] as num).toDouble(),
                          ((x['location'] as Map)['lng'] as num).toDouble(),
                        ),
                        width: 96,
                        height: 40,
                        child: GestureDetector(
                          onTap: () => focus(i, fromPin: true),
                          child: Center(
                            child: _Pin(
                              label: x['fromPriceMinor'] == null
                                  ? '${x['name']}'.split(' ').first
                                  : money(x['fromPriceMinor'] as num),
                              on: i == selected,
                            ),
                          ),
                        ),
                      ),
                    if (me != null)
                      Marker(
                        point: me!,
                        width: 28,
                        height: 28,
                        child: _MeDot(label: t('near.youAreHere')),
                      ),
                  ],
                ),
                // Map credit, small and legible, above the cards (required by the tile licence).
                Align(
                  alignment: Alignment.bottomLeft,
                  child: Padding(
                    padding: EdgeInsets.only(
                      left: 12,
                      bottom:
                          MediaQuery.viewPaddingOf(context).bottom +
                          (phase == _Phase.ready ? 172 : 82),
                    ),
                    child: Text(
                      'Esri, HERE, Garmin, © OpenStreetMap contributors',
                      style: TextStyle(
                        fontSize: 10,
                        color: c.foreground.withValues(alpha: 0.6),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        // Top: title and count on glass, then the category pills.
        Positioned(
          top: top + 8,
          left: 12,
          right: 12,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Glass(
                radius: 28,
                clear: true,
                padding: const EdgeInsets.fromLTRB(18, 12, 10, 12),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            t('near.title'),
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.4,
                            ),
                          ),
                          Text(
                            items == null
                                ? t('near.locating')
                                : denied
                                ? t('near.denied')
                                : t('near.count', {'count': list.length}),
                            maxLines: 2,
                            style: TextStyle(color: c.muted, fontSize: 13),
                          ),
                        ],
                      ),
                    ),
                    if (phase == _Phase.ready) ...[
                      GlassIcon(
                        icon: LucideIcons.locateFixed,
                        label: t('near.recenter'),
                        onTap: me == null ? locate : () => _fly(me!, 14),
                      ),
                      const SizedBox(width: 8),
                      Stack(
                        clipBehavior: Clip.none,
                        children: [
                          Tooltip(
                            message: t('browse.filters'),
                            child: Pressable(
                              label: category == null
                                  ? t('browse.filters')
                                  : '${t('browse.filters')}, 1',
                              onTap: openFilters,
                              child: AnimatedContainer(
                                duration: Motion.fast,
                                width: 44,
                                height: 44,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: category != null
                                      ? c.primary
                                      : c.foreground.withValues(alpha: 0.08),
                                ),
                                child: Icon(
                                  LucideIcons.slidersHorizontal,
                                  size: 22,
                                  color: category != null
                                      ? c.onPrimary
                                      : c.foreground,
                                ),
                              ),
                            ),
                          ),
                          if (category != null)
                            Positioned(
                              right: -4,
                              top: -4,
                              child: Glass(
                                radius: 99,
                                clear: true,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 1,
                                ),
                                child: const Text(
                                  '1',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
        // Bottom: the swipeable cards, above the tab bar.
        if (phase == _Phase.ready)
          Positioned(
            left: 0,
            right: 0,
            // Clear of the tab bar (66 high) with a 20pt gap.
            bottom: bottom + 86,
            height: 76,
            child: items == null
                ? const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 28),
                    child: Skeleton(height: 76, radius: 22),
                  )
                : list.isEmpty
                ? Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: EmptyNote(title: t('browse.emptyTitle'), body: ''),
                  )
                : PageView.builder(
                    controller: pages,
                    itemCount: list.length,
                    onPageChanged: focus,
                    itemBuilder: (_, i) => Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 6),
                      child: _NearCard(
                        b: list[i],
                        on: i == selected,
                        away: away(list[i]),
                      ),
                    ),
                  ),
          ),
        // The location ask: why, then one clear action and a way out.
        if (phase != _Phase.ready)
          Positioned.fill(
            child: ColoredBox(
              color: c.background.withValues(alpha: 0.35),
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Glass(
                    radius: 32,
                    clear: true,
                    padding: const EdgeInsets.all(22),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: c.primary.withValues(alpha: 0.16),
                          ),
                          child: Icon(
                            LucideIcons.mapPin,
                            color: c.link,
                            size: 28,
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          t('near.promptTitle'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          t('near.promptBody'),
                          textAlign: TextAlign.center,
                          style: TextStyle(color: c.muted, height: 1.4),
                        ),
                        const SizedBox(height: 18),
                        FeedbackButton(
                          label: t('actions.shareLocation'),
                          icon: LucideIcons.locateFixed,
                          onAction: () async {
                            await locate();
                            return false;
                          },
                        ),
                        const SizedBox(height: 10),
                        FeedbackButton(
                          label: t('actions.notNow'),
                          tone: ButtonTone.secondary,
                          enabled: phase != _Phase.locating,
                          onAction: () async {
                            skip();
                            return false;
                          },
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// A price pin: opaque and readable; the selected one takes the accent and grows a little.
class _Pin extends StatelessWidget {
  const _Pin({required this.label, required this.on});
  final String label;
  final bool on;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return AnimatedScale(
      scale: on ? 1.12 : 1,
      duration: Motion.base,
      curve: Motion.spring,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: on ? c.primary : c.surface,
          borderRadius: BorderRadius.circular(99),
          border: Border.all(
            color: on ? c.primary : c.foreground.withValues(alpha: 0.15),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.25),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Text(
          label,
          maxLines: 1,
          style: TextStyle(
            fontWeight: FontWeight.w800,
            fontSize: 13,
            color: on ? c.onPrimary : c.foreground,
            fontFeatures: const [FontFeature.tabularFigures()],
          ),
        ),
      ),
    );
  }
}

class _MeDot extends StatelessWidget {
  const _MeDot({required this.label});
  final String label;
  @override
  Widget build(BuildContext context) => Semantics(
    label: label,
    child: Container(
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: context.c.primary.withValues(alpha: 0.25),
      ),
      alignment: Alignment.center,
      child: Container(
        width: 14,
        height: 14,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: context.c.primary,
          border: Border.all(color: Colors.white, width: 2.5),
        ),
      ),
    ),
  );
}

/// A slim card: small art, name with the verified mark, then distance and from-price on one line.
class _NearCard extends StatelessWidget {
  const _NearCard({required this.b, required this.on, this.away});
  final Map<String, dynamic> b;
  final bool on;
  final String? away;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final meta = [
      ?away,
      if (b['fromPriceMinor'] != null)
        t('browse.from', {'price': money(b['fromPriceMinor'] as num)}),
    ].join(' · ');
    return Pressable(
      label: '${b['name']}',
      onTap: () => context.push('/b/${b['slug']}'),
      child: AnimatedScale(
        scale: on ? 1 : 0.94,
        duration: Motion.base,
        curve: Motion.standard,
        child: AnimatedOpacity(
          opacity: on ? 1 : 0.8,
          duration: Motion.base,
          child: Glass(
            radius: 22,
            padding: const EdgeInsets.fromLTRB(8, 8, 14, 8),
            child: Row(
              children: [
                SizedBox(
                  width: 60,
                  height: 60,
                  child: TonalCover(
                    name: '${b['name']}',
                    category: '${b['category']}',
                    height: 60,
                    radius: 15,
                    letterSize: 36,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              '${b['name']}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          if (b['verified'] == true)
                            Padding(
                              padding: const EdgeInsets.only(left: 4),
                              child: Icon(
                                LucideIcons.badgeCheck,
                                size: 15,
                                color: c.vip,
                              ),
                            ),
                          const SizedBox(width: 6),
                          Icon(Icons.star_rounded, size: 14, color: c.vip),
                          const SizedBox(width: 2),
                          Text(
                            ratingLabel(b['rating'] as Map<String, dynamic>),
                            style: TextStyle(
                              fontSize: 12,
                              color: c.muted,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(
                        meta.isEmpty
                            ? t('browse.category.${b['category']}')
                            : meta,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: c.muted,
                          fontSize: 13,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                ),
                Icon(LucideIcons.chevronRight, color: c.muted, size: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

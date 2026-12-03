import 'dart:async';
import 'dart:ui' as ui;
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:lucide_icons_flutter/lucide_icons_600.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'core/attention.dart';
import 'core/api.dart';
import 'core/copy.dart';
import 'core/saved.dart';
import 'core/prefs.dart';
import 'core/session.dart';
import 'screens/auth_screen.dart';
import 'screens/bookings_screen.dart';
import 'screens/business_screen.dart';
import 'screens/home_screen.dart';
import 'screens/launch_screen.dart';
import 'screens/legal_screen.dart';
import 'screens/messages_screen.dart';
import 'screens/near_screen.dart';
import 'screens/profile_screen.dart';
import 'theme/glass.dart';
import 'theme/tokens.dart';
import 'widgets/feedback_button.dart';
import 'widgets/kit.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Copy.load();
  await Prefs.load();
  await Session.instance.restore();
  const storage = FlutterSecureStorage();
  // The Orbital Reveal plays once per session, like the web: every cold launch, not when the app
  // comes back from the background. Reduced motion skips it (LaunchReveal handles that).
  await storage.write(key: 'styra.seen', value: '1');
  runApp(const StyraApp(showReveal: true));
}

ThemeData _theme(Brightness b) {
  final c = b == Brightness.dark ? StyraColors.dark : StyraColors.light;
  final base = ThemeData(
    brightness: b,
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: c.primary,
      brightness: b,
      primary: c.primary,
      surface: c.background,
    ),
  );
  return base.copyWith(
    scaffoldBackgroundColor: c.background,
    extensions: [c],
    textTheme: GoogleFonts.manropeTextTheme(
      base.textTheme,
    ).apply(bodyColor: c.foreground, displayColor: c.foreground),
    splashFactory: NoSplash.splashFactory,
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.android: CupertinoPageTransitionsBuilder(),
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
      },
    ),
  );
}

final _router = GoRouter(
  routes: [
    ShellRoute(
      builder: (context, state, child) =>
          _Shell(location: state.uri.path, child: child),
      routes: [
        GoRoute(path: '/', builder: (_, _) => const HomeScreen()),
        GoRoute(path: '/near', builder: (_, _) => const NearScreen()),
        GoRoute(path: '/bookings', builder: (_, _) => const BookingsScreen()),
        GoRoute(path: '/messages', builder: (_, _) => const MessagesScreen()),
        GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen()),
      ],
    ),
    GoRoute(
      path: '/b/:slug',
      builder: (_, s) => BusinessScreen(slug: s.pathParameters['slug']!),
    ),
    GoRoute(
      path: '/bookings/:code',
      builder: (_, s) => BookingDetailScreen(code: s.pathParameters['code']!),
    ),
    GoRoute(
      path: '/messages/:id',
      builder: (_, s) => ThreadScreen(id: s.pathParameters['id']!),
    ),
    GoRoute(
      path: '/signin',
      builder: (_, s) =>
          AuthScreen(signUp: false, next: s.uri.queryParameters['next']),
    ),
    GoRoute(
      path: '/signup',
      builder: (_, s) =>
          AuthScreen(signUp: true, next: s.uri.queryParameters['next']),
    ),
    GoRoute(path: '/help', builder: (_, _) => const HelpScreen()),
    GoRoute(path: '/settings', builder: (_, _) => const SettingsScreen()),
    GoRoute(path: '/saved', builder: (_, _) => const SavedScreen()),
    GoRoute(path: '/forgot', builder: (_, _) => const ForgotScreen()),
    GoRoute(
      path: '/legal/:doc',
      builder: (_, s) => LegalScreen(doc: s.pathParameters['doc']!),
    ),
  ],
);

class StyraApp extends StatefulWidget {
  const StyraApp({super.key, required this.showReveal});
  final bool showReveal;
  @override
  State<StyraApp> createState() => _StyraAppState();
}

class _StyraAppState extends State<StyraApp> {
  late bool reveal = widget.showReveal;
  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<ThemeMode>(
      valueListenable: Prefs.themeMode,
      builder: (context, mode, _) => MaterialApp.router(
        themeMode: mode,
        title: t('brand.name'),
        debugShowCheckedModeBanner: false,
        theme: _theme(Brightness.light),
        darkTheme: _theme(Brightness.dark),
        routerConfig: _router,
        builder: (context, child) => Stack(
          children: [
            // The app renders underneath the reveal, so it is ready when the logo lifts.
            child ?? const SizedBox.shrink(),
            if (reveal)
              Positioned.fill(
                child: LaunchReveal(
                  onDone: () => setState(() => reveal = false),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// The tab shell: content on the warm backdrop and a floating clear-glass tab bar that adapts like
/// iOS: a few times a second it samples how light the content under it is (a tiny capture of that
/// strip) and crossfades its icons, labels and a faint tint to whatever reads best, so it stays clear
/// glass in both themes. The current tab shows its filled icon in the accent with a bolder label.
/// Android's back goes Home from any other tab before it leaves the app.
class _Shell extends StatefulWidget {
  const _Shell({required this.location, required this.child});
  final String location;
  final Widget child;
  @override
  State<_Shell> createState() => _ShellState();
}

class _ShellState extends State<_Shell> {
  static const _tabs = [
    ('/', LucideIcons.house, LucideIcons600.house, 'nav.home'),
    ('/near', LucideIcons.mapPin, LucideIcons600.mapPin, 'nav.near'),
    (
      '/bookings',
      LucideIcons.calendarDays,
      LucideIcons600.calendarDays,
      'nav.bookings',
    ),
    (
      '/messages',
      LucideIcons.messageCircle,
      LucideIcons600.messageCircle,
      'nav.messages',
    ),
    (
      '/profile',
      LucideIcons.userRound,
      LucideIcons600.userRound,
      'nav.profile',
    ),
  ];

  final _content = GlobalKey();
  final _bar = GlobalKey();
  Timer? _timer;
  bool _sampling = false;

  /// Null until the first sample: then the theme decides.
  bool? _darkUnder;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(
      const Duration(milliseconds: 350),
      (_) => _sample(),
    );
    // Attention: badges on Bookings and Messages, and a glass pop-up for what's new (no bell).
    final a = Attention.instance;
    a.onAlert = (title, body, link) {
      if (!mounted) return;
      showToast(
        context,
        title,
        body: body,
        icon: link != null && link.startsWith('/messages')
            ? LucideIcons.messageCircle
            : LucideIcons.calendarCheck2,
        onTap: link == null ? null : () => context.push(link),
      );
    };
    a.addListener(_refresh);
    Session.instance.addListener(_session);
    _session();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _session() {
    Session.instance.signedIn
        ? Attention.instance.start()
        : Attention.instance.stop();
    Saved.instance.load();
    _checkConsent();
  }

  bool _asking = false;

  /// Set once this person has agreed to the current version, so the check stops.
  bool _consentOk = false;

  /// Accounts from before consent records, or after the policies change, agree once before carrying on.
  /// Asked on the tab shell (after sign-in has finished navigating), and again on the next tab change
  /// if a navigation closed the prompt before they agreed.
  Future<void> _checkConsent() async {
    if (!Session.instance.signedIn) {
      _consentOk = false;
      return;
    }
    if (_asking || _consentOk) return;
    try {
      final d = await Api.instance.get('/me/consents');
      if ((d['consents'] as Map)['needsAgreement'] != true) {
        _consentOk = true;
        return;
      }
      if (!mounted) return;
    } catch (_) {
      return;
    }
    // Let any route above the shell (the sign-in screen and its welcome) finish first.
    if (ModalRoute.of(context)?.isCurrent == false) return;
    _asking = true;
    await showGeneralDialog<void>(
      context: context,
      barrierDismissible: false,
      barrierColor: Colors.black.withValues(alpha: 0.45),
      pageBuilder: (ctx, _, _) => const _ConsentGate(),
    );
    _asking = false;
  }

  @override
  void didUpdateWidget(covariant _Shell old) {
    super.didUpdateWidget(old);
    // Opening Bookings or Messages marks things read on the server; refresh the badges soon after.
    if (old.location != widget.location) {
      Future.delayed(
        const Duration(milliseconds: 1500),
        Attention.instance.poll,
      );
      _checkConsent();
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    Attention.instance.removeListener(_refresh);
    Session.instance.removeListener(_session);
    super.dispose();
  }

  /// Average luminance of the content behind the bar, from a capture at 8% scale.
  Future<void> _sample() async {
    if (_sampling || !mounted) return;
    final boundary =
        _content.currentContext?.findRenderObject() as RenderRepaintBoundary?;
    final bar = _bar.currentContext?.findRenderObject() as RenderBox?;
    if (boundary == null || bar == null || !boundary.hasSize) return;
    _sampling = true;
    try {
      const scale = 0.08;
      final image = await boundary.toImage(pixelRatio: scale);
      final data = await image.toByteData(format: ui.ImageByteFormat.rawRgba);
      final w = image.width, h = image.height;
      image.dispose();
      if (data == null) return;
      // The bar isn't inside the captured layer, so place it by screen position relative to the layer.
      final origin = bar.localToGlobal(Offset.zero) - boundary.localToGlobal(Offset.zero);
      final x0 = (origin.dx * scale).floor().clamp(0, w - 1),
          x1 = ((origin.dx + bar.size.width) * scale).ceil().clamp(0, w);
      final y0 = (origin.dy * scale).floor().clamp(0, h - 1),
          y1 = ((origin.dy + bar.size.height) * scale).ceil().clamp(0, h);
      var sum = 0.0, n = 0;
      for (var y = y0; y < y1; y++) {
        for (var x = x0; x < x1; x++) {
          final o = (y * w + x) * 4;
          sum +=
              (0.2126 * data.getUint8(o) +
                  0.7152 * data.getUint8(o + 1) +
                  0.0722 * data.getUint8(o + 2)) /
              255;
          n++;
        }
      }
      if (n == 0 || !mounted) return;
      final l = sum / n;
      // Hysteresis, so the bar doesn't flicker over mid-tones.
      final next = l < 0.42
          ? true
          : l > 0.58
          ? false
          : _darkUnder;
      if (next != _darkUnder) setState(() => _darkUnder = next);
    } catch (_) {
      // A frame that can't be captured just keeps the current look.
    } finally {
      _sampling = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final themeDark = Theme.of(context).brightness == Brightness.dark;
    final darkUnder = _darkUnder ?? themeDark;
    final ink = darkUnder ? const Color(0xFFF5F3EF) : const Color(0xFF1A1918);
    final accent = darkUnder
        ? StyraColors.dark.primary
        : StyraColors.light.link;
    final location = widget.location;
    final index = _tabs
        .indexWhere((x) => x.$1 == location)
        .clamp(0, _tabs.length - 1);
    return PopScope(
      canPop: location == '/',
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) context.go('/');
      },
      // Every tab sets the status bar for its theme, so a screen that changed it (the business cover)
      // never leaves it behind.
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: themeDark
            ? SystemUiOverlayStyle.light
            : SystemUiOverlayStyle.dark,
        child: Scaffold(
          extendBody: true,
          body: Stack(
            children: [
              RepaintBoundary(
                key: _content,
                child: Aurora(child: widget.child),
              ),
              // Scroll-edge fade under the status bar, so content never runs into the clock.
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                height: MediaQuery.viewPaddingOf(context).top + 10,
                child: IgnorePointer(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          context.c.background.withValues(alpha: 0.92),
                          context.c.background.withValues(alpha: 0),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          bottomNavigationBar: SafeArea(
            minimum: const EdgeInsets.fromLTRB(14, 0, 14, 10),
            child: TweenAnimationBuilder<Color?>(
              // Clear glass, just a breath of tint toward what's underneath.
              tween: ColorTween(
                end: darkUnder
                    ? Colors.black.withValues(alpha: 0.22)
                    : Colors.white.withValues(alpha: 0.30),
              ),
              duration: Motion.slow,
              curve: Motion.standard,
              builder: (context, tint, _) => Glass(
                key: _bar,
                radius: 99,
                clear: true,
                tint: tint,
                child: SizedBox(
                  height: 66,
                  child: Row(
                    children: [
                      for (final (i, (path, icon, iconOn, key))
                          in _tabs.indexed)
                        Expanded(
                          child: Semantics(
                            selected: i == index,
                            button: true,
                            label: () {
                              final n = path == '/bookings'
                                  ? Attention.instance.updates
                                  : path == '/messages'
                                  ? Attention.instance.messages
                                  : 0;
                              return n > 0 ? '${t(key)}, $n' : t(key);
                            }(),
                            child: GestureDetector(
                              behavior: HitTestBehavior.opaque,
                              onTap: () {
                                if (i == index) return;
                                HapticFeedback.selectionClick();
                                context.go(path);
                              },
                              child: ExcludeSemantics(
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    AnimatedSwitcher(
                                      duration: Motion.fast,
                                      transitionBuilder: (w, a) =>
                                          ScaleTransition(
                                            scale: Tween(begin: 0.7, end: 1.0)
                                                .animate(
                                                  CurvedAnimation(
                                                    parent: a,
                                                    curve: Motion.spring,
                                                  ),
                                                ),
                                            child: FadeTransition(
                                              opacity: a,
                                              child: w,
                                            ),
                                          ),
                                      child: TweenAnimationBuilder<Color?>(
                                        key: ValueKey(i == index),
                                        tween: ColorTween(
                                          end: i == index
                                              ? accent
                                              : ink.withValues(alpha: 0.78),
                                        ),
                                        duration: Motion.base,
                                        builder: (_, col, _) {
                                          final count = path == '/bookings'
                                              ? Attention.instance.updates
                                              : path == '/messages'
                                              ? Attention.instance.messages
                                              : 0;
                                          return Stack(
                                            clipBehavior: Clip.none,
                                            children: [
                                              Icon(
                                                i == index ? iconOn : icon,
                                                size: 24,
                                                color: col,
                                              ),
                                              if (count > 0)
                                                Positioned(
                                                  right: -10,
                                                  top: -6,
                                                  child: CountBadge(count),
                                                ),
                                            ],
                                          );
                                        },
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    AnimatedDefaultTextStyle(
                                      duration: Motion.base,
                                      style: TextStyle(
                                        fontFamily: Theme.of(
                                          context,
                                        ).textTheme.bodyMedium?.fontFamily,
                                        fontSize: 10.5,
                                        fontWeight: i == index
                                            ? FontWeight.w800
                                            : FontWeight.w600,
                                        color: i == index
                                            ? accent
                                            : ink.withValues(alpha: 0.78),
                                      ),
                                      child: Text(t(key), maxLines: 1),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// "We've updated our terms": read them, then agree. Can't be dismissed without agreeing.
class _ConsentGate extends StatelessWidget {
  const _ConsentGate();
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return PopScope(
      canPop: false,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Material(
            type: MaterialType.transparency,
            child: Glass(
              radius: 32,
              clear: true,
              tint: Theme.of(context).brightness == Brightness.dark
                  ? const Color(0xB31E1C1A)
                  : const Color(0x9EFFFFFF),
              padding: const EdgeInsets.all(22),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 52,
                      height: 52,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: c.primary.withValues(alpha: 0.16),
                      ),
                      child: Icon(LucideIcons.scrollText, color: c.link),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    t('consent.updatedTitle'),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    t('consent.updatedBody'),
                    textAlign: TextAlign.center,
                    style: TextStyle(color: c.muted, height: 1.4),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      TextButton(
                        onPressed: () => context.push('/legal/terms'),
                        child: Text(
                          t('consent.terms'),
                          style: TextStyle(
                            color: c.link,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      Text('·', style: TextStyle(color: c.muted)),
                      TextButton(
                        onPressed: () => context.push('/legal/privacy'),
                        child: Text(
                          t('consent.privacy'),
                          style: TextStyle(
                            color: c.link,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  FeedbackButton(
                    label: t('consent.agree'),
                    onAction: () async {
                      try {
                        await Api.instance.post('/me/consents', {
                          'agree': true,
                          'source': 'APP',
                        });
                        Future.delayed(const Duration(milliseconds: 900), () {
                          if (context.mounted) Navigator.of(context).pop();
                        });
                        return true;
                      } catch (_) {
                        return false;
                      }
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
}

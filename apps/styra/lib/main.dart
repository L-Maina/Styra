import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'core/copy.dart';
import 'core/prefs.dart';
import 'core/session.dart';
import 'screens/auth_screen.dart';
import 'screens/bookings_screen.dart';
import 'screens/business_screen.dart';
import 'screens/home_screen.dart';
import 'screens/launch_screen.dart';
import 'screens/messages_screen.dart';
import 'screens/near_screen.dart';
import 'screens/profile_screen.dart';
import 'theme/glass.dart';
import 'theme/tokens.dart';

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

/// The tab shell: content on the warm backdrop, a floating clear-glass tab bar. The current tab shows
/// its filled icon in the accent with a bolder label.
/// Android's back goes Home from any other tab before it leaves the app.
class _Shell extends StatelessWidget {
  const _Shell({required this.location, required this.child});
  final String location;
  final Widget child;

  static const _tabs = [
    ('/', Icons.home_outlined, Icons.home_rounded, 'nav.home'),
    ('/near', Icons.near_me_outlined, Icons.near_me_rounded, 'nav.near'),
    ('/bookings', Icons.calendar_month_outlined, Icons.calendar_month_rounded, 'nav.bookings'),
    ('/messages', Icons.chat_bubble_outline_rounded, Icons.chat_bubble_rounded, 'nav.messages'),
    ('/profile', Icons.person_outline_rounded, Icons.person_rounded, 'nav.profile'),
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final index = _tabs.indexWhere((x) => x.$1 == location).clamp(0, _tabs.length - 1);
    return PopScope(
      canPop: location == '/',
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) context.go('/');
      },
      // Every tab sets the status bar for its theme, so a screen that changed it (the business cover)
      // never leaves it behind.
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: Theme.of(context).brightness == Brightness.dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        child: Scaffold(
        extendBody: true,
        body: Aurora(child: child),
        bottomNavigationBar: SafeArea(
          minimum: const EdgeInsets.fromLTRB(14, 0, 14, 10),
          child: Glass(
            radius: 99,
            clear: true,
            // Light: a denser frost so the labels stay readable when dark covers scroll underneath.
            tint: Theme.of(context).brightness == Brightness.light ? Colors.white.withValues(alpha: 0.74) : null,
            child: SizedBox(
              height: 66,
              child: LayoutBuilder(builder: (context, box) {
                return Stack(children: [
                  Row(children: [
                    for (final (i, (path, icon, iconOn, key)) in _tabs.indexed)
                      Expanded(
                        child: Semantics(
                          selected: i == index,
                          button: true,
                          label: t(key),
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () {
                              if (i == index) return;
                              HapticFeedback.selectionClick();
                              context.go(path);
                            },
                            child: ExcludeSemantics(
                              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                                AnimatedSwitcher(
                                  duration: Motion.fast,
                                  transitionBuilder: (w, a) => ScaleTransition(scale: Tween(begin: 0.7, end: 1.0).animate(CurvedAnimation(parent: a, curve: Motion.spring)), child: FadeTransition(opacity: a, child: w)),
                                  child: Icon(i == index ? iconOn : icon, key: ValueKey(i == index), size: 24, color: i == index ? c.link : c.foreground.withValues(alpha: 0.75)),
                                ),
                                const SizedBox(height: 2),
                                Text(t(key), maxLines: 1, style: TextStyle(fontSize: 10.5, fontWeight: i == index ? FontWeight.w800 : FontWeight.w600, color: i == index ? c.foreground : c.foreground.withValues(alpha: 0.75))),
                              ]),
                            ),
                          ),
                        ),
                      ),
                  ]),
                ]);
              }),
            ),
          ),
        ),
      ),
      ),
    );
  }
}

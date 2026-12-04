# Styra for iOS and Android

The native Styra app, built with Flutter. It uses the same `/api/v2` as the web app, so accounts,
bookings, messages and saved businesses are shared between the two.

## Structure

```
lib/main.dart      app shell: five tabs, theme, consent gate, alerts
lib/core/          API client, session, preferences, saved businesses, alerts
lib/screens/       Home, Near you, Bookings, Messages, Profile, business page, sign-in, legal
lib/theme/tokens.dart  colours, type and motion tokens (same as the web)
lib/widgets/kit.dart   the shared Liquid Glass kit (bars, sheets, buttons, badges, toasts)
assets/copy/       the words, synced from /copy/en.json
```

## Run it

```bash
flutter pub get
flutter run                                              # debug, against the local API
flutter run --dart-define=STYRA_API=https://your-site/api/v2  # against a deployed API
```

Copy is synced from the web with `scripts/v2/sync-mobile-copy.sh`.

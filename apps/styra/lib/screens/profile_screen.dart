import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:go_router/go_router.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../core/format.dart';
import '../core/prefs.dart';
import '../core/session.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/common.dart';
import '../widgets/feedback_button.dart';
import '../widgets/kit.dart';
import 'auth_screen.dart' show passwordStrength;
import 'home_screen.dart' show BusinessCard;

/// Account hub: who you are, then Saved, Settings, Help and sign out. Settings live here (no gear in
/// any header), the same as the web.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final top = MediaQuery.viewPaddingOf(context).top + 20;
    return ListenableBuilder(
      listenable: Session.instance,
      builder: (context, _) {
        final s = Session.instance;
        return ListView(
          physics: const AlwaysScrollableScrollPhysics(
            parent: BouncingScrollPhysics(),
          ),
          padding: EdgeInsets.fromLTRB(16, top, 16, 130),
          children: [
            if (!s.signedIn) ...[
              LargeTitle(t('nav.profile'), lead: t('auth.signInToBook')),
              const SizedBox(height: 16),
              Glass(
                clear: true,
                radius: 28,
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Center(child: StyraLogo(height: 48, symbol: true)),
                    const SizedBox(height: 16),
                    FeedbackButton(
                      label: t('actions.signIn'),
                      onAction: () async {
                        context.push('/signin?next=/profile');
                        return false;
                      },
                    ),
                    const SizedBox(height: 10),
                    FeedbackButton(
                      label: t('actions.createAccount'),
                      tone: ButtonTone.secondary,
                      onAction: () async {
                        context.push('/signup?next=/profile');
                        return false;
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              GroupCard(
                children: [
                  NavRow(
                    icon: LucideIcons.palette,
                    label: t('settings.appearance'),
                    onTap: () => context.push('/settings'),
                  ),
                  NavRow(
                    icon: LucideIcons.circleHelp,
                    label: t('help.nav'),
                    onTap: () => context.push('/help'),
                  ),
                ],
              ),
            ] else ...[
              Glass(
                clear: true,
                radius: 28,
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Container(
                      width: 60,
                      height: 60,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: LinearGradient(
                          colors: [c.primary, c.vip],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                      ),
                      child: Text(
                        s.firstName.isEmpty
                            ? 'S'
                            : s.firstName[0].toUpperCase(),
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          color: c.onPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${s.user!['name']}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                            ),
                          ),
                          Text(
                            '${s.user!['email'] ?? ''}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(color: c.muted),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              GroupCard(
                children: [
                  NavRow(
                    icon: LucideIcons.heart,
                    label: t('nav.saved'),
                    onTap: () => context.push('/saved'),
                  ),
                  // Business tools live on the website, like the web Profile's row for customers.
                  if (s.role == 'CUSTOMER')
                    NavRow(
                      icon: LucideIcons.store,
                      label: t('welcome.forBusinesses'),
                      onTap: () => launchUrl(
                        Uri.parse('${Api.web}/pro'),
                        mode: LaunchMode.externalApplication,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 16),
              GroupCard(
                children: [
                  NavRow(
                    icon: LucideIcons.settings,
                    label: t('settings.title'),
                    onTap: () => context.push('/settings'),
                  ),
                  NavRow(
                    icon: LucideIcons.circleHelp,
                    label: t('help.nav'),
                    onTap: () => context.push('/help'),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              FeedbackButton(
                label: t('actions.signOut'),
                tone: ButtonTone.secondary,
                icon: LucideIcons.logOut,
                onAction: () async {
                  await s.signOut();
                  if (context.mounted) context.go('/');
                  return true;
                },
              ),
            ],
          ],
        );
      },
    );
  }
}

/// Settings: personal details, appearance, password and the account. Same sections as the web.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final s = Session.instance;
  late final name = TextEditingController(text: '${s.user?['name'] ?? ''}');
  late final phone = TextEditingController(text: '${s.user?['phone'] ?? ''}');
  Map<String, dynamic>? consents;

  @override
  void initState() {
    super.initState();
    if (s.signedIn) {
      Api.instance
          .get('/me/consents')
          .then((d) {
            if (mounted) {
              setState(() => consents = d['consents'] as Map<String, dynamic>);
            }
          })
          .catchError((Object _) {});
    }
  }

  Future<void> setMarketing(bool on) async {
    final before = consents?['marketing'] == true;
    setState(() => consents = {...?consents, 'marketing': on});
    try {
      final d = await Api.instance.post('/me/consents', {
        'marketing': on,
        'source': 'APP',
      });
      if (mounted) {
        setState(() => consents = d['consents'] as Map<String, dynamic>);
      }
    } on ApiFailure catch (e) {
      if (!mounted) return;
      setState(() => consents = {...?consents, 'marketing': before});
      showToast(context, e.message, error: true);
    }
  }

  /// Download my data: the server's export, handed to the share sheet (save to Files, AirDrop, email).
  Future<bool> exportData(BuildContext buttonContext) async {
    // Where the share sheet points from on iPad: measured before the request, while the context is live.
    final box = buttonContext.findRenderObject() as RenderBox?;
    final origin = box == null
        ? null
        : box.localToGlobal(Offset.zero) & box.size;
    try {
      final d = await Api.instance.get('/me/export');
      final day = '${d['exportedAt'] ?? ''}'.split('T').first;
      final bytes = utf8.encode(const JsonEncoder.withIndent('  ').convert(d));
      await SharePlus.instance.share(
        ShareParams(
          files: [
            XFile.fromData(
              bytes,
              name: 'styra-my-data-$day.json',
              mimeType: 'application/json',
            ),
          ],
          fileNameOverrides: ['styra-my-data-$day.json'],
          sharePositionOrigin: origin,
        ),
      );
      return true;
    } on ApiFailure catch (e) {
      if (mounted) showToast(context, e.message, error: true);
      return false;
    }
  }

  Future<bool> saveDetails() async {
    try {
      await Api.instance.patch('/me', {
        'name': name.text.trim(),
        'phone': phone.text.trim().isEmpty ? null : phone.text.trim(),
      });
      await s.restore();
      if (mounted) showToast(context, t('settings.saved'));
      return true;
    } on ApiFailure catch (e) {
      if (mounted) showToast(context, e.message, error: true);
      return false;
    }
  }

  void changePassword() {
    final current = TextEditingController(), next = TextEditingController();
    String? error;
    showGlassSheet<void>(
      context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, set) {
          final strength = passwordStrength(next.text);
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                t('settings.changePassword'),
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 16),
              StyraField(
                label: t('settings.currentPassword'),
                controller: current,
                obscure: true,
                mono: true,
                autofill: const [AutofillHints.password],
                error: error,
              ),
              const SizedBox(height: 14),
              StyraField(
                label: t('settings.newPassword'),
                controller: next,
                obscure: true,
                mono: true,
                autofill: const [AutofillHints.newPassword],
                onChanged: (_) => set(() {}),
                ring: [
                  null,
                  ctx.c.danger,
                  ctx.c.warning,
                  ctx.c.link,
                  ctx.c.success,
                ][strength],
                helper: strength == 0
                    ? t('auth.passwordHint')
                    : t('auth.strength.$strength'),
              ),
              const SizedBox(height: 18),
              FeedbackButton(
                label: t('settings.changePassword'),
                onAction: () async {
                  try {
                    await Api.instance.post('/me/password', {
                      'current': current.text,
                      'next': next.text,
                    });
                    if (ctx.mounted) Navigator.pop(ctx);
                    if (mounted) {
                      showToast(context, t('settings.passwordChanged'));
                    }
                    return true;
                  } on ApiFailure catch (e) {
                    set(() => error = e.message);
                    return false;
                  }
                },
              ),
            ],
          );
        },
      ),
    );
  }

  void deleteAccount() {
    final confirm = TextEditingController();
    showGlassSheet<void>(
      context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, set) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              t('settings.deleteAccount'),
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(
              t('settings.deleteLead'),
              style: TextStyle(color: ctx.c.muted, height: 1.4),
            ),
            const SizedBox(height: 16),
            StyraField(
              label: t('settings.deleteConfirm'),
              controller: confirm,
              capitalization: TextCapitalization.characters,
              onChanged: (_) => set(() {}),
            ),
            const SizedBox(height: 18),
            FeedbackButton(
              label: t('settings.deleteAccount'),
              tone: ButtonTone.danger,
              enabled: confirm.text.trim() == 'DELETE',
              onAction: () async {
                try {
                  await Api.instance.delete('/me', {'confirm': 'DELETE'});
                  await s.signOut();
                  if (ctx.mounted) Navigator.pop(ctx);
                  if (mounted) {
                    showToast(context, t('settings.deleted'));
                    context.go('/');
                  }
                  return true;
                } on ApiFailure catch (e) {
                  if (mounted) showToast(context, e.message, error: true);
                  return false;
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    Widget heading(String text) => Padding(
      padding: const EdgeInsets.fromLTRB(4, 26, 4, 10),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: c.muted,
        ),
      ),
    );
    return InnerPage(
      title: t('settings.title'),
      lead: t('settings.lead'),
      children: [
        heading(t('settings.appearance')),
        ValueListenableBuilder<ThemeMode>(
          valueListenable: Prefs.themeMode,
          builder: (context, mode, _) => Segmented<ThemeMode>(
            values: const [ThemeMode.system, ThemeMode.light, ThemeMode.dark],
            labels: [
              t('settings.themeSystem'),
              t('settings.themeLight'),
              t('settings.themeDark'),
            ],
            value: mode,
            onChanged: Prefs.setTheme,
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(6, 8, 6, 0),
          child: Text(
            t('settings.appearanceLead'),
            style: TextStyle(color: c.muted, fontSize: 13),
          ),
        ),
        if (s.signedIn) ...[
          heading(t('settings.personal')),
          Glass(
            clear: true,
            radius: 24,
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                StyraField(
                  label: t('settings.name'),
                  controller: name,
                  capitalization: TextCapitalization.words,
                  autofill: const [AutofillHints.name],
                ),
                const SizedBox(height: 14),
                StyraField(
                  label: t('settings.phone'),
                  controller: phone,
                  keyboard: TextInputType.phone,
                  autofill: const [AutofillHints.telephoneNumber],
                ),
                const SizedBox(height: 14),
                StyraField(
                  label: t('settings.email'),
                  controller: TextEditingController(
                    text: '${s.user?['email'] ?? ''}',
                  ),
                  enabled: false,
                  helper: t('settings.emailLocked'),
                ),
                const SizedBox(height: 16),
                FeedbackButton(
                  label: t('settings.save'),
                  doneLabel: t('settings.saved'),
                  onAction: saveDetails,
                ),
              ],
            ),
          ),
          heading(t('settings.security')),
          GroupCard(
            children: [
              NavRow(
                icon: LucideIcons.keyRound,
                label: t('settings.changePassword'),
                onTap: changePassword,
              ),
            ],
          ),
          heading(t('data.title')),
          Glass(
            clear: true,
            radius: 24,
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  consents == null
                      ? t('data.lead')
                      : consents!['needsAgreement'] == true
                      ? t('data.notAgreed')
                      : t('data.agreedTo', {
                          'date': _date(
                            '${(consents!['terms'] as Map?)?['at'] ?? ''}',
                          ),
                        }),
                  style: TextStyle(color: c.muted, height: 1.4),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            t('data.marketing'),
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          Text(
                            t('data.marketingLead'),
                            style: TextStyle(color: c.muted, fontSize: 13),
                          ),
                        ],
                      ),
                    ),
                    Switch.adaptive(
                      value: consents?['marketing'] == true,
                      activeTrackColor: c.primary,
                      onChanged: consents == null ? null : setMarketing,
                    ),
                  ],
                ),
                Divider(height: 28, color: c.hairline),
                Text(
                  t('data.download'),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  t('data.downloadLead'),
                  style: TextStyle(color: c.muted, fontSize: 13),
                ),
                const SizedBox(height: 10),
                Builder(
                  builder: (bc) => FeedbackButton(
                    label: t('data.download'),
                    icon: LucideIcons.download,
                    tone: ButtonTone.secondary,
                    onAction: () => exportData(bc),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          GroupCard(
            children: [
              NavRow(
                icon: LucideIcons.scrollText,
                label: t('legal.termsTitle'),
                onTap: () => context.push('/legal/terms'),
              ),
              NavRow(
                icon: LucideIcons.shieldCheck,
                label: t('legal.privacyTitle'),
                onTap: () => context.push('/legal/privacy'),
              ),
            ],
          ),
          heading(t('settings.account')),
          GroupCard(
            children: [
              NavRow(
                icon: LucideIcons.logOut,
                label: t('settings.signOut'),
                onTap: () async {
                  await s.signOut();
                  if (context.mounted) context.go('/');
                },
              ),
              NavRow(
                icon: LucideIcons.trash2,
                label: t('settings.deleteAccount'),
                tone: c.danger,
                onTap: deleteAccount,
              ),
            ],
          ),
        ],
      ],
    );
  }
}

/// Saved businesses, ready to book again.
class SavedScreen extends StatefulWidget {
  const SavedScreen({super.key});
  @override
  State<SavedScreen> createState() => _SavedScreenState();
}

class _SavedScreenState extends State<SavedScreen> {
  List<Map<String, dynamic>>? items;
  String? error;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final d = await Api.instance.get('/favourites');
      if (mounted) {
        setState(
          () => items = (d['items'] as List).cast<Map<String, dynamic>>(),
        );
      }
    } on ApiFailure catch (e) {
      if (mounted) setState(() => error = e.message);
    }
  }

  @override
  Widget build(BuildContext context) => InnerPage(
    title: t('saved.title'),
    lead: t('saved.lead'),
    onRefresh: load,
    children: [
      const SizedBox(height: 12),
      if (error != null)
        EmptyNote(title: error!, body: '')
      else if (items == null)
        for (var i = 0; i < 2; i++)
          const Padding(
            padding: EdgeInsets.only(bottom: 14),
            child: Skeleton(height: 230, radius: 28),
          )
      else if (items!.isEmpty)
        EmptyNote(title: t('saved.emptyTitle'), body: t('saved.emptyBody'))
      else
        for (final b in items!) BusinessCard(b: b),
    ],
  );
}

class HelpScreen extends StatelessWidget {
  const HelpScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    Widget group(String title, String key) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SectionTitle(title),
        Glass(
          clear: true,
          radius: 24,
          child: Column(
            children: [
              for (final item in Copy.list(key))
                Theme(
                  data: Theme.of(
                    context,
                  ).copyWith(dividerColor: Colors.transparent),
                  child: ExpansionTile(
                    iconColor: c.link,
                    collapsedIconColor: c.muted,
                    title: Text(
                      '${item['q']}',
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                    expandedCrossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${item['a']}',
                        style: TextStyle(color: c.muted, height: 1.45),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ],
    );
    return InnerPage(
      title: t('help.title'),
      children: [
        group(t('help.customers'), 'help.q'),
        group(t('help.business'), 'help.b'),
        group(t('help.safety'), 'help.s'),
      ],
    );
  }
}

String _date(String iso) {
  final d = DateTime.tryParse(iso);
  return d == null ? '' : formatDate(d);
}

import 'dart:math';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../core/session.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import '../widgets/feedback_button.dart';
import '../widgets/kit.dart';

/// Password strength, the same scale as src/core/password.ts: 0 empty, 1 too easy, 2 okay, 3 good, 4 strong.
int passwordStrength(String p) {
  if (p.isEmpty) return 0;
  if (p.length < 10 || p.split('').toSet().length <= 2) return 1;
  final classes = [
    RegExp('[a-z]'),
    RegExp('[A-Z]'),
    RegExp(r'\d'),
    RegExp(r'[^A-Za-z0-9]'),
  ].where((r) => r.hasMatch(p)).length;
  final score =
      (p.length >= 16
          ? 2
          : p.length >= 12
          ? 1
          : 0) +
      (classes >= 3 ? 1 : 0) +
      (classes >= 2 ? 1 : 0);
  return score >= 3
      ? 4
      : score >= 2
      ? 3
      : 2;
}

String suggestPassword() {
  const words = [
    'amber',
    'basil',
    'cedar',
    'coral',
    'ember',
    'fern',
    'jade',
    'juniper',
    'lagoon',
    'maple',
    'olive',
    'onyx',
    'opal',
    'orbit',
    'pebble',
    'plum',
    'quartz',
    'river',
    'saffron',
    'slate',
    'summit',
    'tide',
    'velvet',
    'willow',
    'baobab',
    'savanna',
  ];
  final r = Random.secure();
  final w = List.generate(3, (_) => words[r.nextInt(words.length)]);
  final i = r.nextInt(3);
  w[i] = '${w[i][0].toUpperCase()}${w[i].substring(1)}';
  return '${w.join('-')}-${10 + r.nextInt(90)}';
}

/// Sign in and create account: a glass card on the warm backdrop with one action. A small companion
/// watches you type your email, looks away while the password is hidden and peeks when you show it.
/// On success the button draws a check, the card lifts away and a welcome line rises.
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key, required this.signUp, this.next});
  final bool signUp;
  final String? next;
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final name = TextEditingController(),
      email = TextEditingController(),
      password = TextEditingController(),
      phone = TextEditingController();
  String? error;
  Map<String, String> fieldErrors = {};
  bool shown = false;
  bool agreed = false;
  bool marketing = false;
  bool pwFocus = false;
  String? welcome;
  int shake = 0;

  Future<bool> submit() async {
    if (widget.signUp && !agreed) {
      setState(() {
        error = t('consent.required');
        fieldErrors = {'acceptTerms': t('consent.required')};
        shake++;
      });
      HapticFeedback.heavyImpact();
      return false;
    }
    setState(() {
      error = null;
      fieldErrors = {};
    });
    try {
      if (widget.signUp) {
        await Session.instance.signUp(
          name.text.trim(),
          email.text.trim(),
          password.text,
          phone.text.trim(),
          acceptTerms: agreed,
          marketing: marketing,
        );
      } else {
        await Session.instance.signIn(email.text.trim(), password.text);
      }
      final first = Session.instance.firstName;
      Future.delayed(const Duration(milliseconds: 450), () {
        if (mounted) {
          setState(
            () => welcome = widget.signUp
                ? t('auth.welcomeNew', {'name': first})
                : t('auth.welcomeIn', {'name': first}),
          );
        }
      });
      Future.delayed(const Duration(milliseconds: 2300), () {
        if (mounted) context.go(widget.next ?? '/');
      });
      return true;
    } on ApiFailure catch (e) {
      setState(() {
        error = e.message;
        fieldErrors = {
          for (final f in e.fields ?? const <String>{}) f: e.message,
        };
        if (e.code == 'INVALID_CREDENTIALS' || e.code == 'PASSWORD_WEAK') {
          fieldErrors['password'] = e.message;
        }
        shake++;
      });
      HapticFeedback.heavyImpact();
      return false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final strength = passwordStrength(password.text);
    final meter = [null, c.danger, c.warning, c.link, c.success][strength];
    final look = pwFocus
        ? (shown ? _Look.peek : _Look.away)
        : _Look.follow(email.text.length);
    return Scaffold(
      resizeToAvoidBottomInset: true,
      body: Aurora(
        child: Stack(
          children: [
            SafeArea(
              child: AnimatedSwitcher(
                duration: Motion.slow,
                switchInCurve: Motion.spring,
                transitionBuilder: (w, a) => FadeTransition(
                  opacity: a,
                  child: SlideTransition(
                    position: Tween(
                      begin: const Offset(0, 0.06),
                      end: Offset.zero,
                    ).animate(a),
                    child: w,
                  ),
                ),
                child: welcome != null
                    ? _Welcome(key: const ValueKey('welcome'), text: welcome!)
                    : Center(
                        key: const ValueKey('card'),
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.fromLTRB(16, 64, 16, 24),
                          keyboardDismissBehavior:
                              ScrollViewKeyboardDismissBehavior.onDrag,
                          child: _Shake(
                            trigger: shake,
                            child: Glass(
                              radius: 36,
                              padding: const EdgeInsets.fromLTRB(
                                22,
                                24,
                                22,
                                18,
                              ),
                              child: AutofillGroup(
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    Center(child: _Companion(look: look)),
                                    const SizedBox(height: 14),
                                    Text(
                                      widget.signUp
                                          ? t('auth.signUpTitle')
                                          : t('auth.signInTitle'),
                                      textAlign: TextAlign.center,
                                      style: const TextStyle(
                                        fontSize: 28,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: -0.6,
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      widget.signUp
                                          ? t('auth.signUpLead')
                                          : t('auth.signInLead'),
                                      textAlign: TextAlign.center,
                                      style: TextStyle(
                                        color: c.muted,
                                        fontSize: 15,
                                        height: 1.35,
                                      ),
                                    ),
                                    AnimatedSize(
                                      duration: Motion.base,
                                      curve: Motion.standard,
                                      child: error == null
                                          ? const SizedBox(
                                              width: double.infinity,
                                            )
                                          : Padding(
                                              padding: const EdgeInsets.only(
                                                top: 16,
                                              ),
                                              child: Semantics(
                                                liveRegion: true,
                                                child: Container(
                                                  padding: const EdgeInsets.all(
                                                    12,
                                                  ),
                                                  decoration: BoxDecoration(
                                                    color: c.danger.withValues(
                                                      alpha: 0.12,
                                                    ),
                                                    borderRadius:
                                                        BorderRadius.circular(
                                                          16,
                                                        ),
                                                  ),
                                                  child: Row(
                                                    children: [
                                                      Icon(
                                                        Icons
                                                            .error_outline_rounded,
                                                        color: c.danger,
                                                        size: 20,
                                                      ),
                                                      const SizedBox(width: 8),
                                                      Expanded(
                                                        child: Text(
                                                          error!,
                                                          style:
                                                              const TextStyle(
                                                                fontWeight:
                                                                    FontWeight
                                                                        .w600,
                                                              ),
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                              ),
                                            ),
                                    ),
                                    const SizedBox(height: 18),
                                    if (widget.signUp) ...[
                                      StyraField(
                                        label: t('auth.name'),
                                        controller: name,
                                        hint: t('auth.namePlaceholder'),
                                        capitalization:
                                            TextCapitalization.words,
                                        autofill: const [AutofillHints.name],
                                        action: TextInputAction.next,
                                        error: fieldErrors['name'],
                                      ),
                                      const SizedBox(height: 14),
                                    ],
                                    StyraField(
                                      label: t('auth.email'),
                                      controller: email,
                                      hint: t('auth.emailPlaceholder'),
                                      keyboard: TextInputType.emailAddress,
                                      autofill: const [
                                        AutofillHints.email,
                                        AutofillHints.username,
                                      ],
                                      action: TextInputAction.next,
                                      onChanged: (_) => setState(() {}),
                                      error: fieldErrors['email'],
                                    ),
                                    const SizedBox(height: 14),
                                    Focus(
                                      onFocusChange: (f) =>
                                          setState(() => pwFocus = f),
                                      child: StyraField(
                                        label: t('auth.password'),
                                        controller: password,
                                        hint: widget.signUp
                                            ? t('auth.passwordPlaceholder')
                                            : t(
                                                'auth.passwordSignInPlaceholder',
                                              ),
                                        obscure: !shown,
                                        mono: true,
                                        autofill: [
                                          widget.signUp
                                              ? AutofillHints.newPassword
                                              : AutofillHints.password,
                                        ],
                                        action: widget.signUp
                                            ? TextInputAction.next
                                            : TextInputAction.done,
                                        onChanged: (_) => setState(() {}),
                                        ring: widget.signUp ? meter : null,
                                        error: fieldErrors['password'],
                                        suffix: IconButton(
                                          tooltip: shown
                                              ? t('auth.hidePassword')
                                              : t('auth.showPassword'),
                                          onPressed: () {
                                            HapticFeedback.selectionClick();
                                            setState(() => shown = !shown);
                                          },
                                          icon: AnimatedSwitcher(
                                            duration: Motion.fast,
                                            transitionBuilder: (w, a) =>
                                                RotationTransition(
                                                  turns: Tween(
                                                    begin: 0.85,
                                                    end: 1.0,
                                                  ).animate(a),
                                                  child: FadeTransition(
                                                    opacity: a,
                                                    child: w,
                                                  ),
                                                ),
                                            child: Icon(
                                              shown
                                                  ? Icons
                                                        .visibility_off_outlined
                                                  : LucideIcons.eye,
                                              key: ValueKey(shown),
                                              color: c.muted,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                    if (widget.signUp) ...[
                                      const SizedBox(height: 8),
                                      _StrengthBar(strength: strength),
                                      const SizedBox(height: 8),
                                      Text(
                                        strength == 0
                                            ? t('auth.passwordHint')
                                            : t('auth.strength.$strength'),
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          color: strength == 0
                                              ? c.muted
                                              : meter,
                                          fontSize: 13,
                                          height: 1.35,
                                          fontWeight: strength == 0
                                              ? null
                                              : FontWeight.w700,
                                        ),
                                      ),
                                      const SizedBox(height: 10),
                                      Align(
                                        alignment: Alignment.centerLeft,
                                        child: Pressable(
                                          label: t('auth.suggest'),
                                          onTap: () {
                                            setState(() {
                                              password.text = suggestPassword();
                                              shown = true;
                                            });
                                            HapticFeedback.lightImpact();
                                            showToast(
                                              context,
                                              t('auth.suggested'),
                                            );
                                          },
                                          child: Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 14,
                                              vertical: 10,
                                            ),
                                            decoration: BoxDecoration(
                                              color: c.primary.withValues(
                                                alpha: 0.12,
                                              ),
                                              borderRadius:
                                                  BorderRadius.circular(99),
                                              border: Border.all(
                                                color: c.primary.withValues(
                                                  alpha: 0.35,
                                                ),
                                              ),
                                            ),
                                            child: Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Icon(
                                                  LucideIcons.keyRound,
                                                  size: 18,
                                                  color: c.link,
                                                ),
                                                const SizedBox(width: 8),
                                                Text(
                                                  t('auth.suggest'),
                                                  style: TextStyle(
                                                    color: c.link,
                                                    fontSize: 14,
                                                    fontWeight: FontWeight.w700,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 16),
                                      StyraField(
                                        label: t('auth.phone'),
                                        controller: phone,
                                        hint: t('auth.phonePlaceholder'),
                                        keyboard: TextInputType.phone,
                                        autofill: const [
                                          AutofillHints.telephoneNumber,
                                        ],
                                        error: fieldErrors['phone'],
                                      ),
                                      const SizedBox(height: 10),
                                      StyraCheck(
                                        value: agreed,
                                        invalid:
                                            fieldErrors['acceptTerms'] != null,
                                        semantic: t('consent.agreeLabel', {
                                          'terms': t('consent.terms'),
                                          'privacy': t('consent.privacy'),
                                        }),
                                        onChanged: (v) => setState(() {
                                          agreed = v;
                                          fieldErrors.remove('acceptTerms');
                                        }),
                                        label: _AgreeText(
                                          onOpen: (doc) =>
                                              context.push('/legal/$doc'),
                                        ),
                                      ),
                                      StyraCheck(
                                        value: marketing,
                                        onChanged: (v) =>
                                            setState(() => marketing = v),
                                        label: Text(
                                          t('consent.marketing'),
                                          style: const TextStyle(fontSize: 15),
                                        ),
                                      ),
                                    ],
                                    if (!widget.signUp)
                                      Align(
                                        alignment: Alignment.centerRight,
                                        child: TextButton(
                                          onPressed: () =>
                                              context.push('/forgot'),
                                          child: Text(
                                            t('auth.forgot'),
                                            style: TextStyle(
                                              color: c.link,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                      )
                                    else
                                      const SizedBox(height: 18),
                                    FeedbackButton(
                                      label: widget.signUp
                                          ? t('actions.createAccount')
                                          : t('actions.signIn'),
                                      onAction: submit,
                                    ),
                                    if (widget.signUp)
                                      Padding(
                                        padding: const EdgeInsets.only(top: 12),
                                        child: Text(
                                          t('auth.terms'),
                                          textAlign: TextAlign.center,
                                          style: TextStyle(
                                            color: c.muted,
                                            fontSize: 12.5,
                                          ),
                                        ),
                                      ),
                                    const SizedBox(height: 14),
                                    Divider(color: c.hairline, height: 1),
                                    const SizedBox(height: 6),
                                    TextButton(
                                      onPressed: () => context.pushReplacement(
                                        '${widget.signUp ? '/signin' : '/signup'}${widget.next != null ? '?next=${Uri.encodeComponent(widget.next!)}' : ''}',
                                      ),
                                      child: Text(
                                        widget.signUp
                                            ? t('auth.haveAccount')
                                            : t('auth.noAccount'),
                                        style: TextStyle(
                                          color: c.link,
                                          fontWeight: FontWeight.w700,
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
            ),
            if (welcome == null)
              Positioned(
                top: MediaQuery.viewPaddingOf(context).top + 6,
                left: 12,
                child: const BackGlass(close: true),
              ),
          ],
        ),
      ),
    );
  }
}

/// Four segments that fill as the password gets stronger.
class _StrengthBar extends StatelessWidget {
  const _StrengthBar({required this.strength});
  final int strength;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final color = [
      c.hairline,
      c.danger,
      c.warning,
      c.link,
      c.success,
    ][strength];
    return Row(
      children: [
        for (var i = 1; i <= 4; i++)
          Expanded(
            child: AnimatedContainer(
              duration: Motion.base,
              curve: Motion.standard,
              height: 5,
              margin: EdgeInsets.only(right: i < 4 ? 5 : 0),
              decoration: BoxDecoration(
                color: i <= strength
                    ? color
                    : c.foreground.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(9),
              ),
            ),
          ),
      ],
    );
  }
}

/// A horizontal shake when sign in fails.
class _Shake extends StatelessWidget {
  const _Shake({required this.trigger, required this.child});
  final int trigger;
  final Widget child;
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    key: ValueKey(trigger),
    tween: Tween(begin: trigger == 0 ? 1 : 0, end: 1),
    duration: const Duration(milliseconds: 420),
    builder: (context, v, child) => Transform.translate(
      offset: Offset(sin(v * pi * 5) * 9 * (1 - v), 0),
      child: child,
    ),
    child: child,
  );
}

/// Where the companion looks: following the email text, turned away (password hidden), or peeking.
class _Look {
  const _Look(this.x, this.y, this.closed, this.peeking);
  final double x, y;
  final bool closed, peeking;
  static const away = _Look(-0.9, -0.6, true, false);
  static const peek = _Look(0.5, 0.7, false, true);
  static _Look follow(int chars) => _Look(
    (-0.7 + chars.clamp(0, 28) / 20).clamp(-0.7, 0.7),
    0.45,
    false,
    false,
  );
}

/// The small companion above the form: a terracotta face with two eyes and lids.
class _Companion extends StatelessWidget {
  const _Companion({required this.look});
  final _Look look;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return ExcludeSemantics(
      child: TweenAnimationBuilder<Offset>(
        tween: Tween(end: Offset(look.x, look.y)),
        duration: Motion.slow,
        curve: Motion.spring,
        builder: (context, gaze, _) => TweenAnimationBuilder<double>(
          tween: Tween(
            end: look.closed
                ? 1
                : look.peeking
                ? 0.45
                : 0,
          ),
          duration: Motion.base,
          curve: Motion.standard,
          builder: (context, lid, _) => SizedBox(
            width: 72,
            height: 72,
            child: CustomPaint(
              painter: _FacePainter(
                gaze: gaze,
                lid: lid,
                peek: look.peeking,
                face: c.primary,
                ink: c.foreground,
                card: c.surface,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _FacePainter extends CustomPainter {
  _FacePainter({
    required this.gaze,
    required this.lid,
    required this.peek,
    required this.face,
    required this.ink,
    required this.card,
  });
  final Offset gaze;
  final double lid;
  final bool peek;
  final Color face, ink, card;
  @override
  void paint(Canvas canvas, Size s) {
    final centre = s.center(Offset.zero);
    final r = s.width / 2;
    // Face: the accent with a soft top light.
    canvas.drawCircle(
      centre,
      r,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(-0.4, -0.6),
          colors: [Color.lerp(face, Colors.white, 0.25)!, face],
        ).createShader(Rect.fromCircle(center: centre, radius: r)),
    );
    // The head turns a little toward the gaze.
    final turn = Offset(gaze.dx * 5, gaze.dy * 3);
    for (final side in [-1.0, 1.0]) {
      final eye = centre + Offset(side * r * 0.34, -r * 0.08) + turn;
      final ew = r * 0.25, eh = r * 0.29;
      final rect = Rect.fromCenter(center: eye, width: ew * 2, height: eh * 2);
      canvas.save();
      canvas.clipPath(Path()..addOval(rect));
      canvas.drawOval(rect, Paint()..color = card);
      canvas.drawCircle(
        eye + Offset(gaze.dx * ew * 0.45, gaze.dy * eh * 0.4),
        ew * 0.55,
        Paint()..color = ink,
      );
      canvas.drawCircle(
        eye +
            Offset(
              gaze.dx * ew * 0.45 - ew * 0.18,
              gaze.dy * eh * 0.4 - ew * 0.2,
            ),
        ew * 0.15,
        Paint()..color = Colors.white,
      );
      // Lid: closes from the top. When peeking, only the right eye opens a little.
      final l = peek ? (side < 0 ? 1.0 : lid) : lid;
      if (l > 0) {
        canvas.drawRect(
          Rect.fromLTRB(
            rect.left - 1,
            rect.top - 1,
            rect.right + 1,
            rect.top + rect.height * l + 0.5,
          ),
          Paint()..color = Color.lerp(face, Colors.black, 0.12)!,
        );
      }
      canvas.restore();
      if (l > 0.95) {
        canvas.drawLine(
          Offset(rect.left + 2, rect.center.dy + 1),
          Offset(rect.right - 2, rect.center.dy + 1),
          Paint()
            ..color = ink.withValues(alpha: 0.7)
            ..strokeWidth = 2
            ..strokeCap = StrokeCap.round,
        );
      }
    }
    // Mouth: a small smile, an "o" when peeking.
    final m = centre + Offset(0, r * 0.42) + turn;
    if (peek) {
      canvas.drawOval(
        Rect.fromCenter(center: m, width: r * 0.16, height: r * 0.2),
        Paint()..color = ink.withValues(alpha: 0.75),
      );
    } else {
      canvas.drawArc(
        Rect.fromCenter(
          center: m - Offset(0, r * 0.08),
          width: r * 0.42,
          height: r * 0.24,
        ),
        0.3,
        pi - 0.6,
        false,
        Paint()
          ..color = ink.withValues(alpha: 0.75)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.4
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(_FacePainter o) =>
      o.gaze != gaze || o.lid != lid || o.peek != peek || o.face != face;
}

/// The welcome moment after signing in: the mark settles and the line rises.
class _Welcome extends StatelessWidget {
  const _Welcome({super.key, required this.text});
  final String text;
  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0.6, end: 1),
            duration: const Duration(milliseconds: 700),
            curve: Motion.spring,
            builder: (_, v, child) => Transform.scale(
              scale: v,
              child: Opacity(opacity: v.clamp(0, 1), child: child),
            ),
            child: const StyraLogo(height: 72, symbol: true),
          ),
          const SizedBox(height: 22),
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: 1),
            duration: const Duration(milliseconds: 600),
            curve: Motion.standard,
            builder: (_, v, child) => Opacity(
              opacity: v,
              child: Transform.translate(
                offset: Offset(0, 14 * (1 - v)),
                child: child,
              ),
            ),
            child: Text(
              text,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 26,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.5,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

/// Forgot password: one field, then a calm "check your email" with the same wording as the web.
class ForgotScreen extends StatefulWidget {
  const ForgotScreen({super.key});
  @override
  State<ForgotScreen> createState() => _ForgotScreenState();
}

class _ForgotScreenState extends State<ForgotScreen> {
  final email = TextEditingController();
  String? error;
  bool sent = false;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return InnerPage(
      title: sent ? t('auth.sentTitle') : t('auth.forgotTitle'),
      lead: sent
          ? t('auth.sentBody', {'email': email.text.trim()})
          : t('auth.forgotLead'),
      children: [
        const SizedBox(height: 16),
        if (!sent) ...[
          StyraField(
            label: t('auth.email'),
            controller: email,
            hint: t('auth.emailPlaceholder'),
            keyboard: TextInputType.emailAddress,
            autofill: const [AutofillHints.email],
            error: error,
          ),
          const SizedBox(height: 18),
          FeedbackButton(
            label: t('auth.sendLink'),
            onAction: () async {
              setState(() => error = null);
              try {
                await Api.instance.post('/auth/forgot', {
                  'email': email.text.trim(),
                });
                Future.delayed(const Duration(milliseconds: 700), () {
                  if (mounted) setState(() => sent = true);
                });
                return true;
              } on ApiFailure catch (e) {
                setState(() => error = e.message);
                return false;
              }
            },
          ),
        ] else ...[
          Center(
            child: Icon(LucideIcons.mailCheck, size: 64, color: c.primary),
          ),
          const SizedBox(height: 20),
          FeedbackButton(
            label: t('auth.backToSignIn'),
            tone: ButtonTone.secondary,
            onAction: () async {
              context.pop();
              return false;
            },
          ),
        ],
      ],
    );
  }
}

/// "I agree to the Terms of use and Privacy policy", with the two names as tappable links.
class _AgreeText extends StatelessWidget {
  const _AgreeText({required this.onOpen});
  final void Function(String doc) onOpen;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final raw = t('consent.agreeLabel');
    final i = raw.indexOf('{terms}'), j = raw.indexOf('{privacy}');
    final link = TextStyle(
      color: c.link,
      fontWeight: FontWeight.w700,
      decoration: TextDecoration.underline,
      decorationColor: c.link,
    );
    Widget linkTo(String doc, String text) => GestureDetector(
      onTap: () => onOpen(doc),
      child: Text(text, style: link),
    );
    return Wrap(
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(raw.substring(0, i), style: const TextStyle(fontSize: 15)),
        linkTo('terms', t('consent.terms')),
        Text(raw.substring(i + 7, j), style: const TextStyle(fontSize: 15)),
        linkTo('privacy', t('consent.privacy')),
        Text(raw.substring(j + 9), style: const TextStyle(fontSize: 15)),
      ],
    );
  }
}

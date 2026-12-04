import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:path_drawing/path_drawing.dart';
import '../core/copy.dart';
import '../theme/glass.dart';
import '../theme/logo_geometry.dart';
import '../theme/tokens.dart';

/// The shared mobile kit: every screen is built from these so spacing, glass and motion stay the same
/// everywhere (the web's components, in Flutter).

/// Press feedback: scales to 0.97 and gives a light tick. Wrap anything tappable that isn't a button.
class Pressable extends StatefulWidget {
  const Pressable({
    super.key,
    required this.child,
    required this.onTap,
    this.label,
  });
  final Widget child;
  final VoidCallback? onTap;
  final String? label;
  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool down = false;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: widget.label,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTapDown: widget.onTap == null
          ? null
          : (_) => setState(() => down = true),
      onTapCancel: () => setState(() => down = false),
      onTapUp: (_) => setState(() => down = false),
      onTap: widget.onTap == null
          ? null
          : () {
              HapticFeedback.selectionClick();
              widget.onTap!();
            },
      child: AnimatedScale(
        scale: down ? Motion.pressScale : 1,
        duration: const Duration(milliseconds: 120),
        curve: Motion.standard,
        child: widget.child,
      ),
    ),
  );
}

/// A round clear-glass icon button (back, close, share, heart). Over photos or cover art ([onMedia])
/// it turns to dark tinted glass with a white icon, as iOS does, so it stays visible in either theme.
class GlassIcon extends StatelessWidget {
  const GlassIcon({
    super.key,
    required this.icon,
    required this.onTap,
    required this.label,
    this.color,
    this.onMedia = false,
  });
  final IconData icon;
  final VoidCallback onTap;
  final String label;
  final Color? color;
  final bool onMedia;
  @override
  Widget build(BuildContext context) => Tooltip(
    message: label,
    child: Pressable(
      label: label,
      onTap: onTap,
      child: AnimatedSwitcher(
        duration: Motion.base,
        child: Glass(
          key: ValueKey(onMedia),
          radius: 99,
          clear: true,
          tint: onMedia ? Colors.black.withValues(alpha: 0.38) : null,
          child: SizedBox(
            width: 44,
            height: 44,
            child: Icon(
              icon,
              size: 22,
              color: color ?? (onMedia ? Colors.white : context.c.foreground),
            ),
          ),
        ),
      ),
    ),
  );
}

/// Back for every inner page: pops if it can, otherwise goes home (deep links, cold starts).
class BackGlass extends StatelessWidget {
  const BackGlass({super.key, this.close = false, this.onMedia = false});
  final bool close, onMedia;
  @override
  Widget build(BuildContext context) => GlassIcon(
    // iOS shows a chevron, Android an arrow, as each platform expects.
    icon: close
        ? LucideIcons.x
        : Theme.of(context).platform == TargetPlatform.iOS
        ? LucideIcons.chevronLeft
        : LucideIcons.arrowLeft,
    label: close ? t('actions.close') : t('actions.back'),
    onMedia: onMedia,
    onTap: () => context.canPop() ? context.pop() : context.go('/'),
  );
}

/// An inner page: the warm backdrop, a floating back button, a large title that the glass bar picks up
/// when you scroll, then the content. Pull to refresh when [onRefresh] is given.
class InnerPage extends StatefulWidget {
  const InnerPage({
    super.key,
    required this.title,
    required this.children,
    this.lead,
    this.onRefresh,
    this.trailing,
    this.close = false,
    this.bottom,
  });
  final String title;
  final String? lead;
  final List<Widget> children;
  final Future<void> Function()? onRefresh;
  final Widget? trailing;
  final bool close;
  final Widget? bottom;
  @override
  State<InnerPage> createState() => _InnerPageState();
}

class _InnerPageState extends State<InnerPage> {
  final scroll = ScrollController();
  bool scrolled = false;
  @override
  void initState() {
    super.initState();
    scroll.addListener(() {
      final s = scroll.offset > 56;
      if (s != scrolled) setState(() => scrolled = s);
    });
  }

  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final top = MediaQuery.viewPaddingOf(context).top;
    Widget list = ListView(
      controller: scroll,
      physics: const AlwaysScrollableScrollPhysics(
        parent: BouncingScrollPhysics(),
      ),
      padding: EdgeInsets.fromLTRB(
        16,
        top + 68,
        16,
        48 + MediaQuery.viewPaddingOf(context).bottom,
      ),
      children: [
        LargeTitle(widget.title, lead: widget.lead),
        ...widget.children,
      ],
    );
    if (widget.onRefresh != null) {
      list = RefreshIndicator(
        onRefresh: widget.onRefresh!,
        color: c.primary,
        edgeOffset: top + 60,
        child: list,
      );
    }
    return Scaffold(
      body: Aurora(
        child: Stack(
          children: [
            list,
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: TopBar(
                title: widget.title,
                showTitle: scrolled,
                leading: BackGlass(close: widget.close),
                trailing: widget.trailing,
              ),
            ),
            if (widget.bottom != null)
              Positioned(
                left: 16,
                right: 16,
                bottom: MediaQuery.viewPaddingOf(context).bottom + 12,
                child: widget.bottom!,
              ),
          ],
        ),
      ),
    );
  }
}

/// The floating bar: a back button and, once the big title has scrolled away, the title in clear glass.
class TopBar extends StatelessWidget {
  const TopBar({
    super.key,
    required this.title,
    required this.showTitle,
    this.leading,
    this.trailing,
  });
  final String title;
  final bool showTitle;
  final Widget? leading, trailing;
  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 6, 12, 6),
        child: Row(
          children: [
            ?leading,
            const SizedBox(width: 10),
            Expanded(
              child: AnimatedOpacity(
                opacity: showTitle ? 1 : 0,
                duration: Motion.fast,
                child: Center(
                  child: Glass(
                    radius: 99,
                    clear: true,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 10,
                    ),
                    child: Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            trailing ?? const SizedBox(width: 44),
          ],
        ),
      ),
    );
  }
}

class LargeTitle extends StatelessWidget {
  const LargeTitle(this.text, {super.key, this.lead});
  final String text;
  final String? lead;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          text,
          style: const TextStyle(
            fontSize: 34,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.8,
            height: 1.1,
          ),
        ),
        if (lead != null)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text(
              lead!,
              style: TextStyle(
                color: context.c.muted,
                fontSize: 16,
                height: 1.35,
              ),
            ),
          ),
      ],
    ),
  );
}

/// A labelled text field: filled, a primary focus ring, an error line under it.
class StyraField extends StatefulWidget {
  const StyraField({
    super.key,
    required this.label,
    required this.controller,
    this.hint,
    this.keyboard,
    this.autofill,
    this.obscure = false,
    this.suffix,
    this.error,
    this.capitalization = TextCapitalization.none,
    this.onChanged,
    this.mono = false,
    this.action,
    this.onSubmitted,
    this.enabled = true,
    this.helper,
    this.ring,
  });
  final String label;
  final String? hint, error, helper;
  final TextEditingController controller;
  final TextInputType? keyboard;
  final Iterable<String>? autofill;
  final bool obscure, mono, enabled;
  final Widget? suffix;
  final TextCapitalization capitalization;
  final ValueChanged<String>? onChanged;
  final TextInputAction? action;
  final ValueChanged<String>? onSubmitted;

  /// Overrides the outline colour (the password strength meter).
  final Color? ring;
  @override
  State<StyraField> createState() => _StyraFieldState();
}

class _StyraFieldState extends State<StyraField> {
  final focus = FocusNode();
  @override
  void initState() {
    super.initState();
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final ring = widget.error != null
        ? c.danger
        : widget.ring ??
              (focus.hasFocus
                  ? c.primary
                  : c.foreground.withValues(alpha: 0.10));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 6, left: 2),
          child: Text(
            widget.label,
            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
          ),
        ),
        AnimatedContainer(
          duration: Motion.base,
          curve: Motion.standard,
          decoration: BoxDecoration(
            color: c.surface.withValues(
              alpha: Theme.of(context).brightness == Brightness.dark
                  ? 0.7
                  : 0.85,
            ),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: ring,
              width:
                  focus.hasFocus || widget.ring != null || widget.error != null
                  ? 2
                  : 1,
            ),
            boxShadow: focus.hasFocus
                ? [
                    BoxShadow(
                      color: c.primary.withValues(alpha: 0.12),
                      blurRadius: 0,
                      spreadRadius: 4,
                    ),
                  ]
                : null,
          ),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  focusNode: focus,
                  enabled: widget.enabled,
                  controller: widget.controller,
                  keyboardType: widget.keyboard,
                  autofillHints: widget.autofill,
                  obscureText: widget.obscure,
                  obscuringCharacter: '•',
                  autocorrect: false,
                  enableSuggestions: !widget.obscure,
                  textCapitalization: widget.capitalization,
                  textInputAction: widget.action,
                  onSubmitted: widget.onSubmitted,
                  onChanged: widget.onChanged,
                  cursorColor: c.primary,
                  style: TextStyle(
                    fontSize: 17,
                    fontFamily: widget.mono && widget.controller.text.isNotEmpty
                        ? 'Menlo'
                        : null,
                    letterSpacing:
                        widget.mono && widget.controller.text.isNotEmpty
                        ? 0.8
                        : null,
                  ),
                  decoration: InputDecoration(
                    hintText: widget.hint,
                    hintStyle: TextStyle(
                      color: c.muted,
                      fontFamily: null,
                      letterSpacing: 0,
                    ),
                    border: InputBorder.none,
                    isDense: true,
                    contentPadding: const EdgeInsets.fromLTRB(16, 16, 12, 16),
                  ),
                ),
              ),
              if (widget.suffix != null)
                Padding(
                  padding: const EdgeInsets.only(right: 4),
                  child: widget.suffix!,
                ),
            ],
          ),
        ),
        AnimatedSize(
          duration: Motion.base,
          curve: Motion.standard,
          child: widget.error != null || widget.helper != null
              ? Padding(
                  padding: const EdgeInsets.only(top: 6, left: 4),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (widget.error != null)
                        Padding(
                          padding: const EdgeInsets.only(right: 6, top: 1),
                          child: Icon(
                            LucideIcons.circleAlert,
                            size: 16,
                            color: c.danger,
                          ),
                        ),
                      Expanded(
                        child: Text(
                          widget.error ?? widget.helper!,
                          style: TextStyle(
                            fontSize: 13,
                            color: widget.error != null ? c.danger : c.muted,
                            fontWeight: widget.error != null
                                ? FontWeight.w600
                                : null,
                          ),
                        ),
                      ),
                    ],
                  ),
                )
              : const SizedBox(width: double.infinity),
        ),
      ],
    );
  }
}

/// A glass group of rows (settings, profile hub).
class GroupCard extends StatelessWidget {
  const GroupCard({super.key, required this.children});
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Glass(
    clear: true,
    radius: 24,
    child: Column(
      children: [
        for (final (i, w) in children.indexed) ...[
          if (i > 0)
            Divider(
              height: 1,
              thickness: 0.6,
              indent: 56,
              color: context.c.hairline,
            ),
          w,
        ],
      ],
    ),
  );
}

class NavRow extends StatelessWidget {
  const NavRow({
    super.key,
    required this.icon,
    required this.label,
    required this.onTap,
    this.value,
    this.tone,
    this.badge = 0,
  });
  final IconData icon;
  final String label;
  final String? value;
  final VoidCallback onTap;
  final Color? tone;
  final int badge;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Pressable(
      label: label,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        child: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: (tone ?? c.primary).withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, size: 18, color: tone ?? c.link),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: tone ?? c.foreground,
                ),
              ),
            ),
            if (badge > 0) CountBadge(badge),
            if (value != null) Text(value!, style: TextStyle(color: c.muted)),
            const SizedBox(width: 4),
            Icon(LucideIcons.chevronRight, color: c.muted),
          ],
        ),
      ),
    );
  }
}

/// A count in clear liquid glass, the same as the web's badge: mostly see-through with a faint accent
/// wash and a bright rim; the number is terracotta on light and white on dark so it reads on any bar.
class CountBadge extends StatelessWidget {
  const CountBadge(this.count, {super.key});
  final int count;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final dark = Theme.of(context).brightness == Brightness.dark;
    final solid = MediaQuery.of(context).highContrast;
    final shape = BorderRadius.circular(99);
    final fill = solid
        ? c.primary
        : dark
        ? c.primary.withValues(alpha: 0.26)
        : Color.alphaBlend(
            c.primary.withValues(alpha: 0.18),
            Colors.white.withValues(alpha: 0.35),
          );
    return Container(
      decoration: BoxDecoration(
        borderRadius: shape,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: dark ? 0.22 : 0.12),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: shape,
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
          child: Container(
            constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              borderRadius: shape,
              color: fill,
              border: Border.all(
                color: Colors.white.withValues(alpha: dark ? 0.45 : 0.85),
                width: 1,
              ),
            ),
            child: Text(
              count > 99 ? '99+' : '$count',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                height: 1.2,
                color: solid
                    ? c.onPrimary
                    : dark
                    ? Colors.white
                    : c.link,
                shadows: dark && !solid
                    ? [
                        Shadow(
                          color: Colors.black.withValues(alpha: 0.3),
                          blurRadius: 1,
                          offset: const Offset(0, 1),
                        ),
                      ]
                    : null,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A selectable pill (filters, days, staff).
/// A team member's round avatar: their photo, or their initial on a tint.
class StaffAvatar extends StatelessWidget {
  const StaffAvatar({
    super.key,
    required this.name,
    this.photoUrl,
    this.size = 36,
  });
  final String name;
  final String? photoUrl;
  final double size;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final initial = Text(
      name.isEmpty ? '?' : name.characters.first.toUpperCase(),
      style: TextStyle(
        fontWeight: FontWeight.w700,
        fontSize: size * 0.42,
        color: c.foreground,
      ),
    );
    return ClipOval(
      child: Container(
        width: size,
        height: size,
        color: c.foreground.withValues(alpha: 0.1),
        alignment: Alignment.center,
        child: photoUrl == null || photoUrl!.isEmpty
            ? initial
            : Image.network(
                photoUrl!,
                width: size,
                height: size,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => initial,
              ),
      ),
    );
  }
}

/// Who does the service: a pill with the person's avatar (or a group icon for "Anyone") and name.
class PersonPill extends StatelessWidget {
  const PersonPill({
    super.key,
    required this.name,
    required this.on,
    required this.onTap,
    this.photoUrl,
    this.anyone = false,
  });
  final String name;
  final String? photoUrl;
  final bool on;
  final bool anyone;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Pressable(
      label: name,
      onTap: onTap,
      child: AnimatedContainer(
        duration: Motion.fast,
        curve: Motion.standard,
        padding: const EdgeInsets.fromLTRB(4, 4, 16, 4),
        decoration: BoxDecoration(
          color: on ? c.primary : c.foreground.withValues(alpha: 0.07),
          borderRadius: BorderRadius.circular(99),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            anyone
                ? Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: (on ? c.onPrimary : c.foreground).withValues(
                        alpha: 0.12,
                      ),
                    ),
                    child: Icon(
                      LucideIcons.users,
                      size: 18,
                      color: on ? c.onPrimary : c.foreground,
                    ),
                  )
                : StaffAvatar(name: name, photoUrl: photoUrl),
            const SizedBox(width: 8),
            Text(
              name,
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: on ? c.onPrimary : c.foreground,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class ChoicePill extends StatelessWidget {
  const ChoicePill({
    super.key,
    required this.label,
    required this.on,
    required this.onTap,
    this.icon,
  });
  final String label;
  final bool on;
  final VoidCallback? onTap;
  final IconData? icon;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Pressable(
      label: label,
      onTap: onTap,
      child: AnimatedContainer(
        duration: Motion.fast,
        curve: Motion.standard,
        constraints: const BoxConstraints(minHeight: 44),
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(
          color: on ? c.primary : c.foreground.withValues(alpha: 0.07),
          borderRadius: BorderRadius.circular(99),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null || on) ...[
              Icon(
                on ? LucideIcons.check : icon,
                size: 16,
                color: on ? c.onPrimary : c.foreground,
              ),
              const SizedBox(width: 6),
            ],
            Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.w600,
                fontSize: 15,
                color: on ? c.onPrimary : c.foreground,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Segmented control in clear glass with a sliding thumb (appearance, upcoming/past).
class Segmented<T> extends StatelessWidget {
  const Segmented({
    super.key,
    required this.values,
    required this.labels,
    required this.value,
    required this.onChanged,
  });
  final List<T> values;
  final List<String> labels;
  final T value;
  final ValueChanged<T> onChanged;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final i = values.indexOf(value);
    return Glass(
      radius: 99,
      clear: true,
      padding: const EdgeInsets.all(4),
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth / values.length;
          return SizedBox(
            height: 40,
            child: Stack(
              children: [
                AnimatedPositioned(
                  duration: Motion.base,
                  curve: Motion.spring,
                  left: w * i,
                  width: w,
                  top: 0,
                  bottom: 0,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: c.surface,
                      borderRadius: BorderRadius.circular(99),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.10),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                  ),
                ),
                Row(
                  children: [
                    for (final (j, v) in values.indexed)
                      Expanded(
                        child: Semantics(
                          selected: j == i,
                          button: true,
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () {
                              HapticFeedback.selectionClick();
                              onChanged(v);
                            },
                            child: Center(
                              child: Text(
                                labels[j],
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14,
                                  color: j == i ? c.foreground : c.muted,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// A loading shape with a soft moving sheen. Still under reduced motion.
class Skeleton extends StatefulWidget {
  const Skeleton({super.key, this.height = 16, this.width, this.radius = 12});
  final double height;
  final double? width;
  final double radius;
  @override
  State<Skeleton> createState() => _SkeletonState();
}

class _SkeletonState extends State<Skeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController a = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1400),
  )..repeat();
  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final base = context.c.foreground.withValues(alpha: dark ? 0.07 : 0.10);
    final shine = dark
        ? context.c.foreground.withValues(alpha: 0.13)
        : Colors.white.withValues(alpha: 0.85);
    final still = MediaQuery.of(context).disableAnimations;
    return AnimatedBuilder(
      animation: a,
      builder: (context, _) => Container(
        height: widget.height,
        width: widget.width,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(widget.radius),
          color: base,
          gradient: still
              ? null
              : LinearGradient(
                  begin: Alignment(-1.5 + a.value * 3, 0),
                  end: Alignment(-0.5 + a.value * 3, 0),
                  colors: [base, Color.alphaBlend(shine, base), base],
                ),
        ),
      ),
    );
  }
}

/// Opens a glass sheet with a grabber. Content scrolls if it is tall; the keyboard pushes it up.
Future<T?> showGlassSheet<T>(
  BuildContext context, {
  required Widget Function(BuildContext) builder,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    barrierColor: Colors.black.withValues(alpha: 0.35),
    builder: (ctx) => Padding(
      padding: EdgeInsets.fromLTRB(
        8,
        0,
        8,
        8 + MediaQuery.of(ctx).viewInsets.bottom,
      ),
      child: Glass(
        radius: 36,
        clear: true,
        tint: Theme.of(ctx).brightness == Brightness.dark
            ? const Color(0xB31E1C1A)
            : const Color(0x9EFFFFFF),
        child: SafeArea(
          top: false,
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 10, 20, 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 5,
                    margin: const EdgeInsets.only(bottom: 14),
                    decoration: BoxDecoration(
                      color: ctx.c.foreground.withValues(alpha: 0.25),
                      borderRadius: BorderRadius.circular(9),
                    ),
                  ),
                ),
                builder(ctx),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/// A brief glass toast at the top (saved, sent, copied). Replaces the Material snackbar.
void showToast(
  BuildContext context,
  String message, {
  bool error = false,
  String? body,
  VoidCallback? onTap,
  IconData? icon,
}) {
  final overlay = Overlay.of(context, rootOverlay: true);
  late OverlayEntry entry;
  entry = OverlayEntry(
    builder: (ctx) => _Toast(
      message: message,
      body: body,
      icon: icon,
      onTap: onTap,
      error: error,
      onDone: () => entry.remove(),
    ),
  );
  overlay.insert(entry);
  HapticFeedback.lightImpact();
}

class _Toast extends StatefulWidget {
  const _Toast({
    required this.message,
    required this.error,
    required this.onDone,
    this.body,
    this.onTap,
    this.icon,
  });
  final String message;
  final String? body;
  final VoidCallback? onTap;
  final IconData? icon;
  final bool error;
  final VoidCallback onDone;
  @override
  State<_Toast> createState() => _ToastState();
}

class _ToastState extends State<_Toast> with SingleTickerProviderStateMixin {
  late final AnimationController a = AnimationController(
    vsync: this,
    duration: Motion.slow,
  )..forward();
  @override
  void initState() {
    super.initState();
    Future.delayed(
      Duration(milliseconds: widget.onTap != null ? 5000 : 2600),
      () async {
        if (!mounted) return;
        await a.reverse();
        widget.onDone();
      },
    );
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final curve = CurvedAnimation(
      parent: a,
      curve: Motion.spring,
      reverseCurve: Motion.exit,
    );
    return Positioned(
      top: MediaQuery.viewPaddingOf(context).top + 8,
      left: 16,
      right: 16,
      child: SlideTransition(
        position: Tween(
          begin: const Offset(0, -1.4),
          end: Offset.zero,
        ).animate(curve),
        child: FadeTransition(
          opacity: a,
          child: Material(
            type: MaterialType.transparency,
            child: Semantics(
              liveRegion: true,
              child: Glass(
                radius: 22,
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 14,
                ),
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: widget.onTap == null
                      ? null
                      : () async {
                          widget.onTap!();
                          await a.reverse();
                          widget.onDone();
                        },
                  child: Row(
                    children: [
                      Icon(
                        widget.icon ??
                            (widget.error
                                ? LucideIcons.circleAlert
                                : LucideIcons.circleCheck),
                        color: widget.error
                            ? c.danger
                            : widget.icon != null
                            ? c.link
                            : c.success,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              widget.message,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            if (widget.body != null)
                              Text(
                                widget.body!,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(color: c.muted, fontSize: 13),
                              ),
                          ],
                        ),
                      ),
                      if (widget.onTap != null)
                        Icon(LucideIcons.chevronRight, color: c.muted),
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

/// The STYRA logo, drawn from the brand geometry (never retyped or redrawn). [symbol] shows only the
/// mark; otherwise the full lockup with the wordmark.
class StyraLogo extends StatelessWidget {
  const StyraLogo({super.key, this.height = 28, this.symbol = false});
  final double height;
  final bool symbol;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    // Lockup viewBox: symbol spans x -123..-57, word to ~x 225; height -12.5..112.5.
    final aspect = symbol ? 1.0 : 2.75;
    return Semantics(
      label: t('brand.name'),
      image: true,
      child: SizedBox(
        height: height,
        width: height * aspect,
        child: CustomPaint(
          painter: _LogoPainter(
            ink: c.foreground,
            accent: c.primary,
            symbol: symbol,
          ),
        ),
      ),
    );
  }
}

final _pUpper = parseSvgPathData(logoCrescentUpper);
final _pLower = parseSvgPathData(logoCrescentLower);
final _pCore = parseSvgPathData(logoCore);
final _pWord = parseSvgPathData(logoWordmark);

class _LogoPainter extends CustomPainter {
  _LogoPainter({required this.ink, required this.accent, required this.symbol});
  final Color ink, accent;
  final bool symbol;
  @override
  void paint(Canvas canvas, Size size) {
    final sym = _pUpper
        .getBounds()
        .expandToInclude(_pLower.getBounds())
        .expandToInclude(_pCore.getBounds());
    final all = symbol ? sym : sym.expandToInclude(_pWord.getBounds());
    final scale = (size.height / all.height).clamp(0.0, size.width / all.width);
    canvas.save();
    canvas.translate(
      (size.width - all.width * scale) / 2,
      (size.height - all.height * scale) / 2,
    );
    canvas.scale(scale);
    canvas.translate(-all.left, -all.top);
    final paint = Paint()..color = ink;
    canvas.drawPath(_pUpper, paint);
    canvas.drawPath(_pLower, paint);
    canvas.drawPath(_pCore, Paint()..color = accent);
    if (!symbol) canvas.drawPath(_pWord, paint);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_LogoPainter old) =>
      old.ink != ink || old.accent != accent || old.symbol != symbol;
}

/// A checkbox row: the box fills with the accent and the tick draws in. The whole row is the target,
/// and it reads as a checkbox to VoiceOver and TalkBack. [label] can hold links.
class StyraCheck extends StatelessWidget {
  const StyraCheck({
    super.key,
    required this.value,
    required this.onChanged,
    required this.label,
    this.semantic,
    this.invalid = false,
  });
  final bool value;
  final ValueChanged<bool> onChanged;
  final Widget label;
  final String? semantic;
  final bool invalid;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Semantics(
      checked: value,
      label: semantic,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          HapticFeedback.selectionClick();
          onChanged(!value);
        },
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 44),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              AnimatedContainer(
                duration: Motion.fast,
                curve: Motion.standard,
                width: 24,
                height: 24,
                decoration: BoxDecoration(
                  color: value ? c.primary : Colors.transparent,
                  borderRadius: BorderRadius.circular(7),
                  border: Border.all(
                    color: invalid
                        ? c.danger
                        : value
                        ? c.primary
                        : c.foreground.withValues(alpha: 0.4),
                    width: 1.6,
                  ),
                ),
                child: AnimatedSwitcher(
                  duration: Motion.fast,
                  transitionBuilder: (w, a) => ScaleTransition(
                    scale: CurvedAnimation(parent: a, curve: Motion.spring),
                    child: w,
                  ),
                  child: value
                      ? Icon(
                          LucideIcons.check,
                          key: const ValueKey(true),
                          size: 18,
                          color: c.onPrimary,
                        )
                      : const SizedBox.shrink(key: ValueKey(false)),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ExcludeSemantics(
                  excluding: semantic != null,
                  child: label,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

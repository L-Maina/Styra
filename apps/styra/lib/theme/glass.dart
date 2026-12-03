import 'dart:ui';
import 'package:flutter/material.dart';
import 'tokens.dart';

/// Liquid Glass for the functional layer (bars, sheets, controls) and, where it reads well, cards.
/// Blur and saturate what's behind, tint lightly, and draw a specular rim: bright at the top-left,
/// fading round the shape. High contrast or reduced transparency get an opaque surface instead.
class Glass extends StatelessWidget {
  const Glass({
    super.key,
    required this.child,
    this.radius = 28,
    this.clear = false,
    this.padding,
    this.tint,
  });

  final Widget child;
  final double radius;

  /// Clear glass (bars, chips): less tint, more of the page shows through.
  final bool clear;
  final EdgeInsetsGeometry? padding;
  final Color? tint;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final media = MediaQuery.of(context);
    final opaque = media.highContrast;
    final dark = Theme.of(context).brightness == Brightness.dark;
    final shape = BorderRadius.circular(radius);
    // A box with a gradient ignores its colour, so the fill is carried inside the gradient: the specular
    // sheen at the top-left blended over the fill, fading to the plain fill.
    final fill = tint ?? (clear ? c.glassBarFill : c.glassFill);
    final sheen = Colors.white.withValues(alpha: dark ? 0.10 : 0.35);
    final body = Container(
      padding: padding,
      decoration: BoxDecoration(
        borderRadius: shape,
        color: opaque ? c.surface : null,
        border: Border.all(
          color: opaque
              ? c.foreground.withValues(alpha: 0.4)
              // A clear edge on both themes: a bright rim on dark, an ink hairline on light.
              : dark
              ? Colors.white.withValues(alpha: 0.16)
              : c.foreground.withValues(alpha: 0.12),
          width: opaque ? 1.5 : 1,
        ),
        gradient: opaque
            ? null
            : LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color.alphaBlend(sheen, fill), fill],
                stops: const [0, 0.45],
              ),
      ),
      child: child,
    );
    if (opaque) return ClipRRect(borderRadius: shape, child: body);
    // Depth: a soft shadow under the pane so glass reads as a layer, most of all on the light theme.
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: shape,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: dark ? 0.28 : 0.07),
            blurRadius: dark ? 24 : 20,
            offset: const Offset(0, 8),
          ),
          if (!dark)
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.04),
              blurRadius: 2,
              offset: const Offset(0, 1),
            ),
        ],
      ),
      child: ClipRRect(
        borderRadius: shape,
        child: BackdropFilter(
          filter: ImageFilter.blur(
            sigmaX: clear ? 18 : 14,
            sigmaY: clear ? 18 : 14,
          ),
          child: body,
        ),
      ),
    );
  }
}

/// The warm, slowly drifting backdrop behind every screen (terracotta and gold light).
class Aurora extends StatefulWidget {
  const Aurora({super.key, required this.child});
  final Widget child;
  @override
  State<Aurora> createState() => _AuroraState();
}

class _AuroraState extends State<Aurora> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 40),
  )..repeat(reverse: true);
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final still = MediaQuery.of(context).disableAnimations;
    return AnimatedBuilder(
      animation: _c,
      builder: (context, child) {
        final t = still ? 0.5 : _c.value;
        final dark = Theme.of(context).brightness == Brightness.dark;
        // The web's three aurora lights (globals.css .aurora): terracotta, champagne and clay, drifting.
        final a = dark ? 0.42 : 0.5;
        Widget light(Alignment at, double r, Color col, double alpha) =>
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: at,
                    radius: r,
                    colors: [
                      col.withValues(alpha: alpha),
                      col.withValues(alpha: 0),
                    ],
                    stops: const [0, 0.65],
                  ),
                ),
              ),
            );
        return ColoredBox(
          color: c.background,
          child: Stack(
            children: [
              light(
                Alignment(-0.7 + t * 0.7, -0.95 + t * 0.4),
                1.1,
                const Color(0xFFC77A5E),
                a,
              ),
              light(
                Alignment(0.9 - t * 0.8, -0.2 + t * 0.3),
                1.0,
                const Color(0xFFD8C4A2),
                a * 0.8,
              ),
              light(
                Alignment(-0.1 + t * 0.4, 1.05 - t * 0.5),
                1.2,
                const Color(0xFFA47767),
                a * 0.6,
              ),
              Positioned.fill(child: child!),
            ],
          ),
        );
      },
      child: widget.child,
    );
  }
}

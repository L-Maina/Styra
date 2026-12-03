import 'package:flutter/material.dart';
import '../core/copy.dart';
import '../core/format.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';

/// The tonal cover art: a two-light gradient in the category's hue with the business's big initial.
/// Used wherever a business has no photo yet (the user's favourite placeholder).
class TonalCover extends StatelessWidget {
  const TonalCover({
    super.key,
    required this.name,
    required this.category,
    this.height = 160,
    this.radius = 24,
    this.letterSize = 96,
  });
  final String name, category;
  final double height, radius, letterSize;

  static const _hues = {
    'BARBER': [200.0, 230.0],
    'HAIR': [330.0, 20.0],
    'BRAIDS': [25.0, 340.0],
    'NAILS': [300.0, 330.0],
    'SPA': [160.0, 190.0],
    'MASSAGE': [140.0, 170.0],
    'MAKEUP': [350.0, 15.0],
    'OTHER': [40.0, 20.0],
  };

  @override
  Widget build(BuildContext context) {
    final h = _hues[category] ?? _hues['OTHER']!;
    final shift = (name.codeUnits.fold<int>(0, (a, b) => a + b) % 24) - 12.0;
    Color hsl(double hue, double s, double l) =>
        HSLColor.fromAHSL(1, (hue + shift) % 360, s, l).toColor();
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: Container(
        height: height,
        decoration: BoxDecoration(color: hsl(h[0], 0.30, 0.14)),
        child: Stack(
          children: [
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: const Alignment(-0.6, -0.8),
                    radius: 1.1,
                    colors: [hsl(h[0], 0.55, 0.42), Colors.transparent],
                  ),
                ),
              ),
            ),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: const Alignment(0.9, 1.0),
                    radius: 0.9,
                    colors: [hsl(h[1], 0.55, 0.32), Colors.transparent],
                  ),
                ),
              ),
            ),
            Positioned(
              right: 14,
              bottom: -letterSize * 0.18,
              child: Text(
                name.isEmpty ? 'S' : name[0].toUpperCase(),
                style: TextStyle(
                  fontSize: letterSize,
                  fontWeight: FontWeight.w800,
                  color: Colors.white.withValues(alpha: 0.22),
                  height: 1,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class StatusPill extends StatelessWidget {
  const StatusPill(this.label, {super.key, this.tone});
  final String label;
  final Color? tone;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final color = tone ?? c.muted;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(99),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: c.foreground,
            ),
          ),
        ],
      ),
    );
  }
}

/// Rating text, "New" only in a business's first 30 days (same rule as the web).
String ratingLabel(Map<String, dynamic> rating) {
  final count = (rating['count'] as num?)?.toInt() ?? 0;
  if (count > 0) {
    return '${((rating['avg'] as num?) ?? 0).toStringAsFixed(1)} ($count)';
  }
  final since = DateTime.tryParse('${rating['since'] ?? ''}');
  return since != null && DateTime.now().difference(since).inDays < 30
      ? t('browse.new')
      : t('browse.noRatings');
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key});
  final String text;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 24, bottom: 10),
    child: Text(
      text,
      style: const TextStyle(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.2,
      ),
    ),
  );
}

class EmptyNote extends StatelessWidget {
  const EmptyNote({
    super.key,
    required this.title,
    required this.body,
    this.action,
  });
  final String title, body;
  final Widget? action;
  @override
  Widget build(BuildContext context) => Glass(
    clear: true,
    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 32),
    child: Column(
      children: [
        Text(
          title,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 6),
        Text(
          body,
          textAlign: TextAlign.center,
          style: TextStyle(color: context.c.muted),
        ),
        if (action != null) ...[const SizedBox(height: 16), action!],
      ],
    ),
  );
}

String money(num minor) => formatMoney(minor.toInt());

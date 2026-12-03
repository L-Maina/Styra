import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:path_drawing/path_drawing.dart';
import '../theme/logo_geometry.dart';
import '../theme/tokens.dart';

final _upper = parseSvgPathData(logoCrescentUpper);
final _lower = parseSvgPathData(logoCrescentLower);
final _core = parseSvgPathData(logoCore);
final _word = parseSvgPathData(logoWordmark);

/// The Orbital Reveal (about 1.2 s, first launch only): the terracotta core sharpens in, both crescents
/// orbit out from behind it into the S, the S glides left drawing the wordmark out behind it, then the
/// logo eases forward into the app. Real logo geometry; reduced motion shows the finished logo briefly.
class LaunchReveal extends StatefulWidget {
  const LaunchReveal({super.key, required this.onDone});
  final VoidCallback onDone;
  @override
  State<LaunchReveal> createState() => _LaunchRevealState();
}

class _LaunchRevealState extends State<LaunchReveal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1250),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_c.isAnimating || _c.isCompleted) return;
    if (MediaQuery.of(context).disableAnimations) {
      _c.value = 0.74;
      Future.delayed(const Duration(milliseconds: 500), widget.onDone);
    } else {
      _c.forward().whenComplete(widget.onDone);
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return ColoredBox(
      color: c.background,
      child: Center(
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, _) {
            final t = _c.value;
            final fade = t < 0.75 ? 1.0 : 1 - (t - 0.75) / 0.25;
            return Opacity(
              opacity: fade.clamp(0, 1),
              child: Transform.scale(
                scale: 1 + (t > 0.75 ? (t - 0.75) * 0.16 : 0),
                child: SizedBox(
                  width: 300,
                  height: 52,
                  child: CustomPaint(
                    painter: _RevealPainter(t, c.foreground, c.primary),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

double _seg(double t, double a, double b, Curve curve) =>
    curve.transform(((t - a) / (b - a)).clamp(0, 1));

class _RevealPainter extends CustomPainter {
  _RevealPainter(this.t, this.ink, this.accent);
  final double t;
  final Color ink, accent;

  @override
  void paint(Canvas canvas, Size size) {
    // Lockup viewBox: x -122.919..606.492 (729.411 wide), y -12.5..112.5.
    final s = size.width / 729.411;
    canvas.scale(s);
    canvas.translate(122.919, 12.5);
    final core = _seg(t, 0, 0.2, Motion.standard);
    final orbit = _seg(t, 0.15, 0.55, const Cubic(0.6, 0, 0.15, 1));
    final glide = _seg(t, 0.37, 0.75, const Cubic(0.65, 0, 0.25, 1));
    // The S starts at the centre of the lockup (331.9 units right) and glides home.
    final dx = 331.9 * (1 - glide);

    // Wordmark: unmasked from the right, in step with the symbol.
    if (glide > 0) {
      canvas.save();
      final left = 5 + (601 * (1 - glide));
      canvas.clipRect(Rect.fromLTRB(left, -20, 620, 120));
      canvas.translate(12 * (1 - glide), 0);
      canvas.drawPath(_word, Paint()..color = ink);
      canvas.restore();
    }

    canvas.save();
    canvas.translate(dx, 0);
    for (final (path, delay) in [(_upper, 0.0), (_lower, 0.03)]) {
      final o = _seg(
        t,
        0.15 + delay,
        0.55 + delay,
        const Cubic(0.6, 0, 0.15, 1),
      );
      if (o <= 0) continue;
      canvas.save();
      canvas.translate(logoCentreX, logoCentreY);
      canvas.rotate((1 - o) * -200 * math.pi / 180);
      canvas.scale(0.3 + 0.7 * o);
      canvas.translate(-logoCentreX, -logoCentreY);
      canvas.drawPath(
        path,
        Paint()..color = ink.withValues(alpha: (o * 3).clamp(0, 1)),
      );
      canvas.restore();
    }
    canvas.save();
    canvas.translate(logoCentreX, logoCentreY);
    final pop = core < 1 ? 0.5 + 0.56 * core : 1.0;
    canvas.scale(pop);
    canvas.translate(-logoCentreX, -logoCentreY);
    canvas.drawPath(_core, Paint()..color = accent.withValues(alpha: core));
    canvas.restore();
    canvas.restore();
    // Orbit variable keeps the lint quiet while documenting the phase.
    assert(orbit >= 0);
  }

  @override
  bool shouldRepaint(_RevealPainter old) => old.t != t;
}

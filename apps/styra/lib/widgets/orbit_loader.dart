import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:path_drawing/path_drawing.dart';
import '../theme/logo_geometry.dart';
import '../theme/tokens.dart';

final _upper = parseSvgPathData(logoCrescentUpper);
final _lower = parseSvgPathData(logoCrescentLower);
final _core = parseSvgPathData(logoCore);

/// The orbit loader: the logo's crescents turn around the terracotta core while the core breathes.
/// Real logo geometry. [slow] is the calmer search pace. Reduced motion: a still mark.
class OrbitLoader extends StatefulWidget {
  const OrbitLoader({super.key, this.size = 24, this.slow = false, this.color});
  final double size;
  final bool slow;
  final Color? color;
  @override
  State<OrbitLoader> createState() => _OrbitLoaderState();
}

class _OrbitLoaderState extends State<OrbitLoader>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: Duration(milliseconds: widget.slow ? 2800 : 1200),
  )..repeat();
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final still = MediaQuery.of(context).disableAnimations;
    return Semantics(
      label: 'Loading',
      child: SizedBox.square(
        dimension: widget.size,
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, _) => CustomPaint(
            painter: _OrbitPainter(
              still ? 0 : Curves.easeInOutCubic.transform(_c.value),
              widget.color ?? context.c.foreground,
              context.c.primary,
            ),
          ),
        ),
      ),
    );
  }
}

class _OrbitPainter extends CustomPainter {
  _OrbitPainter(this.t, this.ink, this.accent);
  final double t;
  final Color ink, accent;

  @override
  void paint(Canvas canvas, Size size) {
    // The symbol box is 125 units square around the centre.
    final scale = size.width / 125;
    canvas.translate(size.width / 2, size.height / 2);
    canvas.scale(scale);
    canvas.translate(-logoCentreX, -logoCentreY);
    canvas.save();
    canvas.translate(logoCentreX, logoCentreY);
    canvas.rotate(t * 2 * math.pi);
    canvas.translate(-logoCentreX, -logoCentreY);
    final p = Paint()..color = ink;
    canvas.drawPath(_upper, p);
    canvas.drawPath(_lower, p);
    canvas.restore();
    final breathe = 1 - 0.18 * math.sin(t * math.pi);
    canvas.translate(logoCentreX, logoCentreY);
    canvas.scale(breathe);
    canvas.translate(-logoCentreX, -logoCentreY);
    canvas.drawPath(_core, Paint()..color = accent);
  }

  @override
  bool shouldRepaint(_OrbitPainter old) => old.t != t || old.ink != ink;
}

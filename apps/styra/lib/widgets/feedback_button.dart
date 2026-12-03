import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:flutter/services.dart';
import '../theme/glass.dart';
import '../theme/tokens.dart';
import 'orbit_loader.dart';

enum ButtonTone { primary, secondary, danger }

/// The Magnetic Morph button. Press: 0.97. Working: the label fades and the button contracts to a
/// circle with the orbit loader, disabled so nothing is sent twice. Success (only when the server
/// says so): a check, then [doneLabel]. Failure: the label returns; the caller shows why.
class FeedbackButton extends StatefulWidget {
  const FeedbackButton({
    super.key,
    required this.label,
    required this.onAction,
    this.tone = ButtonTone.primary,
    this.doneLabel,
    this.enabled = true,
    this.icon,
    this.expand = true,
  });
  final String label;
  final String? doneLabel;
  final Future<bool> Function() onAction;
  final ButtonTone tone;
  final bool enabled;
  final IconData? icon;
  final bool expand;
  @override
  State<FeedbackButton> createState() => _FeedbackButtonState();
}

enum _S { idle, busy, done }

class _FeedbackButtonState extends State<FeedbackButton> {
  _S s = _S.idle;
  bool pressed = false;

  Future<void> _run() async {
    if (s != _S.idle || !widget.enabled) return;
    HapticFeedback.selectionClick();
    setState(() => s = _S.busy);
    final ok = await widget.onAction().catchError((_) => false);
    if (!mounted) return;
    if (!ok) return setState(() => s = _S.idle);
    HapticFeedback.mediumImpact();
    setState(() => s = _S.done);
    await Future<void>.delayed(
      Duration(milliseconds: widget.doneLabel != null ? 1600 : 1100),
    );
    if (mounted) setState(() => s = _S.idle);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final fg = widget.tone == ButtonTone.primary
        ? c.onPrimary
        : widget.tone == ButtonTone.danger
        ? c.danger
        : c.foreground;
    final label = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.icon != null) ...[
          Icon(widget.icon, size: 18, color: fg),
          const SizedBox(width: 8),
        ],
        Flexible(
          child: Text(
            widget.label,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: fg,
              fontWeight: FontWeight.w600,
              fontSize: 16,
            ),
          ),
        ),
      ],
    );
    final inner = AnimatedSwitcher(
      duration: Motion.fast,
      switchInCurve: Motion.standard,
      transitionBuilder: (child, a) => FadeTransition(
        opacity: a,
        child: ScaleTransition(
          scale: Tween(begin: 0.7, end: 1.0).animate(a),
          child: child,
        ),
      ),
      child: switch (s) {
        _S.busy => OrbitLoader(
          key: const ValueKey('busy'),
          size: 22,
          color: fg,
        ),
        _S.done => Row(
          key: const ValueKey('done'),
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(LucideIcons.check, color: fg, size: 22),
            if (widget.doneLabel != null) ...[
              const SizedBox(width: 6),
              Text(
                widget.doneLabel!,
                style: TextStyle(
                  color: fg,
                  fontWeight: FontWeight.w600,
                  fontSize: 16,
                ),
              ),
            ],
          ],
        ),
        _S.idle => KeyedSubtree(key: const ValueKey('idle'), child: label),
      },
    );
    return Semantics(
      button: true,
      enabled: widget.enabled && s == _S.idle,
      label: widget.label,
      child: GestureDetector(
        onTapDown: (_) => setState(() => pressed = true),
        onTapCancel: () => setState(() => pressed = false),
        onTapUp: (_) => setState(() => pressed = false),
        onTap: _run,
        child: AnimatedScale(
          scale: pressed ? Motion.pressScale : 1,
          duration: const Duration(milliseconds: 120),
          child: AnimatedOpacity(
            opacity: widget.enabled || s != _S.idle ? 1 : 0.5,
            duration: Motion.fast,
            child: LayoutBuilder(
              builder: (context, box) {
                final full = widget.expand && box.hasBoundedWidth
                    ? box.maxWidth
                    : null;
                final width = s == _S.busy ? 52.0 : full;
                final shape = BorderRadius.circular(26);
                final fill = widget.tone == ButtonTone.primary
                    ? BoxDecoration(
                        color: c.primary,
                        borderRadius: shape,
                        boxShadow: [
                          BoxShadow(
                            color: Colors.white.withValues(alpha: 0.28),
                            offset: const Offset(0, -0.5),
                            blurRadius: 0,
                          ),
                        ],
                      )
                    : BoxDecoration(
                        borderRadius: shape,
                        border: Border.all(
                          color: widget.tone == ButtonTone.danger
                              ? c.danger.withValues(alpha: 0.6)
                              : c.foreground.withValues(alpha: 0.35),
                        ),
                      );
                final body = AnimatedContainer(
                  duration: const Duration(milliseconds: 320),
                  curve: Motion.sheet,
                  width: width,
                  height: 52,
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  alignment: Alignment.center,
                  decoration: fill,
                  child: inner,
                );
                final centred = Align(
                  alignment: Alignment.center,
                  widthFactor: full == null ? 1 : null,
                  child: body,
                );
                return widget.tone == ButtonTone.primary
                    ? centred
                    : Align(
                        alignment: Alignment.center,
                        widthFactor: full == null ? 1 : null,
                        child: Glass(radius: 26, clear: true, child: body),
                      );
              },
            ),
          ),
        ),
      ),
    );
  }
}

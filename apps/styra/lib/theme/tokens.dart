import 'package:flutter/material.dart';

/// The user's exact palette (2026-11-21): Warm Stone (light) and Midnight Espresso (dark),
/// terracotta / coral-clay accent, brushed / champagne gold for VIP. Same values as the web.
class StyraColors extends ThemeExtension<StyraColors> {
  const StyraColors({
    required this.background,
    required this.surface,
    required this.surface2,
    required this.foreground,
    required this.muted,
    required this.primary,
    required this.onPrimary,
    required this.link,
    required this.vip,
    required this.success,
    required this.warning,
    required this.danger,
    required this.hairline,
    required this.glassFill,
    required this.glassBarFill,
  });

  final Color background,
      surface,
      surface2,
      foreground,
      muted,
      primary,
      onPrimary,
      link,
      vip,
      success,
      warning,
      danger,
      hairline,
      glassFill,
      glassBarFill;

  static const dark = StyraColors(
    background: Color(0xFF121110),
    surface: Color(0xFF1E1C1A),
    surface2: Color(0xFF282522),
    foreground: Color(0xFFF5F3EF),
    muted: Color(0xFFA39E93),
    primary: Color(0xFFE08265),
    onPrimary: Color(0xFF121110),
    link: Color(0xFFE08265),
    vip: Color(0xFFD4B475),
    success: Color(0xFF7BCB9A),
    warning: Color(0xFFE9B35C),
    danger: Color(0xFFFF8A80),
    hairline: Color(0x1AFFFFFF),
    glassFill: Color(0xA31E1C1A),
    glassBarFill: Color(0x5C1E1C1A),
  );

  static const light = StyraColors(
    background: Color(0xFFFAF8F5),
    surface: Color(0xFFFFFFFF),
    surface2: Color(0xFFF3F0EB),
    foreground: Color(0xFF1A1918),
    muted: Color(0xFF6E6A63),
    primary: Color(0xFFC86D51),
    onPrimary: Color(0xFF1A1918),
    link: Color(0xFFA9563D),
    vip: Color(0xFFB5945B),
    success: Color(0xFF1F6E47),
    warning: Color(0xFF8F5A06),
    danger: Color(0xFFB4312B),
    hairline: Color(0x1A1A1918),
    glassFill: Color(0x85FFFFFF),
    glassBarFill: Color(0x66FFFFFF),
  );

  @override
  StyraColors copyWith() => this;
  @override
  StyraColors lerp(ThemeExtension<StyraColors>? other, double t) =>
      t < 0.5 ? this : (other as StyraColors);
}

extension StyraTheme on BuildContext {
  StyraColors get c => Theme.of(this).extension<StyraColors>()!;
}

/// Motion tokens: the same numbers as src/lib/motion.ts and the CSS variables.
class Motion {
  static const fast = Duration(milliseconds: 150);
  static const base = Duration(milliseconds: 250);
  static const slow = Duration(milliseconds: 400);
  static const standard = Cubic(0.2, 0, 0, 1);
  static const spring = Cubic(0.34, 1.56, 0.64, 1);
  static const exit = Cubic(0.4, 0, 1, 1);
  static const sheet = Cubic(0.32, 0.72, 0, 1);
  static const pressScale = 0.97;
  static const rowStagger = Duration(milliseconds: 30);
}

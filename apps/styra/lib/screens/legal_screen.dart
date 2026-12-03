import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../core/copy.dart';
import '../theme/tokens.dart';
import '../widgets/kit.dart';

const _docs = ['terms', 'privacy', 'cookies'];

/// Terms, Privacy and Cookies: the same words as the website (copy/en.json). Pills switch between the
/// three; the plain-language summary comes first, then the numbered sections on an opaque card.
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key, required this.doc});
  final String doc;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final d = _docs.contains(doc) ? doc : 'terms';
    final sections = Copy.list('legal.$d');
    return InnerPage(
      title: t('legal.${d}Title'),
      lead: t('legal.${d}Lead'),
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: Text(
            t('legal.updated'),
            style: TextStyle(color: c.muted, fontSize: 13),
          ),
        ),
        SizedBox(
          height: 44,
          child: ListView(
            scrollDirection: Axis.horizontal,
            children: [
              for (final k in _docs)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoicePill(
                    label: t('legal.${k}Title'),
                    on: k == d,
                    onTap: k == d
                        ? null
                        : () => context.pushReplacement('/legal/$k'),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: c.primary.withValues(alpha: 0.10),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: c.hairline),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                t('legal.summary'),
                style: TextStyle(color: c.link, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                t('legal.${d}Summary'),
                style: const TextStyle(fontSize: 16, height: 1.45),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.fromLTRB(18, 6, 18, 6),
          decoration: BoxDecoration(
            color: c.surface,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: c.hairline),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final (i, s) in sections.indexed) ...[
                if (i > 0) Divider(height: 1, color: c.hairline),
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Semantics(
                        header: true,
                        child: Text(
                          '${s['q']}',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.2,
                          ),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${s['a']}',
                        style: TextStyle(
                          fontSize: 16,
                          height: 1.5,
                          color: c.foreground.withValues(alpha: 0.9),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.only(top: 18),
          child: Center(
            child: Text(
              t('legal.contact'),
              style: TextStyle(color: c.muted, fontSize: 13),
            ),
          ),
        ),
      ],
    );
  }
}

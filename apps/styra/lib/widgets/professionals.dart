import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../core/api.dart';
import '../core/copy.dart';
import '../core/format.dart';
import '../theme/tokens.dart';
import 'kit.dart';

/// The choice made in the professional sheet: [id] is null for "Anyone available".
class ProChoice {
  const ProChoice(this.id);
  final String? id;
}

/// Who does the service: a glass sheet listing "Anyone available" and each professional as a card
/// (photo, role, rating). "View profile" shows their profile in the same sheet. Returns null when the
/// sheet is dismissed without a choice.
Future<ProChoice?> pickProfessional(
  BuildContext context, {
  required String slug,
  required List<Map<String, dynamic>> staff,
  required String? current,
}) {
  return showGlassSheet<ProChoice>(
    context,
    builder: (ctx) => _ProSheet(slug: slug, staff: staff, current: current),
  );
}

class _ProSheet extends StatefulWidget {
  const _ProSheet({
    required this.slug,
    required this.staff,
    required this.current,
  });
  final String slug;
  final List<Map<String, dynamic>> staff;
  final String? current;
  @override
  State<_ProSheet> createState() => _ProSheetState();
}

class _ProSheetState extends State<_ProSheet> {
  String? viewing;

  void choose(String? id) => Navigator.of(context).pop(ProChoice(id));

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: Motion.base,
      switchInCurve: Motion.standard,
      child: viewing == null
          ? _list(context)
          : _ProProfile(
              key: ValueKey(viewing),
              slug: widget.slug,
              id: viewing!,
              onBack: () => setState(() => viewing = null),
              onChoose: choose,
            ),
    );
  }

  Widget _list(BuildContext context) {
    return Column(
      key: const ValueKey('list'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          t('booking.sheet.whoTitle'),
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 14),
        _ProCard(
          on: widget.current == null,
          onTap: () => choose(null),
          leading: Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: context.c.primary.withValues(alpha: 0.16),
            ),
            child: Icon(LucideIcons.shuffle, color: context.c.link),
          ),
          title: t('booking.sheet.anyoneTitle'),
          subtitle: t('booking.sheet.anyoneBody'),
        ),
        for (final m in widget.staff)
          _ProCard(
            on: widget.current == m['id'],
            onTap: () => choose(m['id'] as String),
            leading: _AvatarWithRating(member: m, size: 56),
            title: '${m['name']}',
            subtitle: m['title'] as String?,
            onView: () => setState(() => viewing = m['id'] as String),
          ),
      ],
    );
  }
}

class _AvatarWithRating extends StatelessWidget {
  const _AvatarWithRating({required this.member, required this.size});
  final Map<String, dynamic> member;
  final double size;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final rating = member['rating'] as Map<String, dynamic>?;
    final count = (rating?['count'] as num?)?.toInt() ?? 0;
    return SizedBox(
      width: size,
      height: size + 6,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.topCenter,
        children: [
          StaffAvatar(
            name: '${member['name']}',
            photoUrl: member['photoUrl'] as String?,
            size: size,
          ),
          if (count > 0)
            Positioned(
              bottom: 0,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: c.surface,
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(color: c.hairline),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(LucideIcons.star, size: 11, color: c.link),
                    const SizedBox(width: 2),
                    Text(
                      (rating!['avg'] as num).toStringAsFixed(1),
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ProCard extends StatelessWidget {
  const _ProCard({
    required this.on,
    required this.onTap,
    required this.leading,
    required this.title,
    this.subtitle,
    this.onView,
  });
  final bool on;
  final VoidCallback onTap;
  final Widget leading;
  final String title;
  final String? subtitle;
  final VoidCallback? onView;
  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Pressable(
        label: title,
        onTap: onTap,
        child: AnimatedContainer(
          duration: Motion.fast,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: c.surface,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(
              color: on ? c.primary : c.hairline,
              width: on ? 2 : 1,
            ),
          ),
          child: Row(
            children: [
              leading,
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    if (subtitle != null && subtitle!.isNotEmpty)
                      Text(
                        subtitle!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: c.muted, fontSize: 14),
                      ),
                    if (onView != null)
                      GestureDetector(
                        onTap: onView,
                        behavior: HitTestBehavior.opaque,
                        child: Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: Text(
                            t('booking.sheet.viewProfile'),
                            style: TextStyle(
                              color: c.link,
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              on
                  ? Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: c.primary,
                      ),
                      child: Icon(
                        LucideIcons.check,
                        size: 18,
                        color: c.onPrimary,
                      ),
                    )
                  : Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 7,
                      ),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(99),
                        border: Border.all(
                          color: c.foreground.withValues(alpha: 0.3),
                        ),
                      ),
                      child: Text(
                        t('booking.sheet.choose'),
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ProProfile extends StatefulWidget {
  const _ProProfile({
    super.key,
    required this.slug,
    required this.id,
    required this.onBack,
    required this.onChoose,
  });
  final String slug;
  final String id;
  final VoidCallback onBack;
  final void Function(String id) onChoose;
  @override
  State<_ProProfile> createState() => _ProProfileState();
}

class _ProProfileState extends State<_ProProfile> {
  Map<String, dynamic>? p;
  bool failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await Api.instance.get(
        '/businesses/${widget.slug}/staff/${widget.id}',
      );
      if (mounted) {
        setState(() => p = d['professional'] as Map<String, dynamic>);
      }
    } catch (_) {
      if (mounted) setState(() => failed = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final back = Align(
      alignment: Alignment.centerLeft,
      child: TextButton.icon(
        onPressed: widget.onBack,
        icon: const Icon(LucideIcons.chevronLeft, size: 20),
        label: Text(t('booking.professional.back')),
        style: TextButton.styleFrom(foregroundColor: c.foreground),
      ),
    );
    if (failed) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [back, Text(t('errors.NETWORK'))],
      );
    }
    if (p == null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          back,
          const SizedBox(height: 8),
          const Skeleton(height: 112, width: 112, radius: 56),
          const SizedBox(height: 12),
          const Skeleton(height: 22, width: 160),
          const SizedBox(height: 120),
        ],
      );
    }
    final name = '${p!['name']}';
    final first = name.split(' ').first;
    final rating = p!['rating'] as Map<String, dynamic>;
    final reviews = (p!['reviews'] as List).cast<Map<String, dynamic>>();
    final biz = p!['business'] as Map<String, dynamic>;
    Widget stat(String label, Object value) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 16),
      child: Row(
        children: [
          Expanded(child: Text(label)),
          Text(
            '$value',
            style: const TextStyle(
              fontWeight: FontWeight.w700,
              fontFeatures: [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        back,
        Center(
          child: StaffAvatar(
            name: name,
            photoUrl: p!['photoUrl'] as String?,
            size: 112,
          ),
        ),
        const SizedBox(height: 12),
        Text(
          name,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
        ),
        if (p!['title'] != null)
          Text('${p!['title']}', textAlign: TextAlign.center),
        Text(
          [
            biz['name'],
            biz['area'],
          ].where((v) => v != null && '$v'.isNotEmpty).join(' · '),
          textAlign: TextAlign.center,
          style: TextStyle(color: c.muted, fontSize: 14),
        ),
        if ((rating['count'] as num) > 0)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(LucideIcons.star, size: 15, color: c.link),
                const SizedBox(width: 4),
                Text(
                  '${(rating['avg'] as num).toStringAsFixed(1)} (${rating['count']})',
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
        const SizedBox(height: 18),
        Container(
          decoration: BoxDecoration(
            color: c.surface,
            borderRadius: BorderRadius.circular(18),
          ),
          child: Column(
            children: [
              stat(t('booking.professional.completed'), p!['completed']),
              Divider(height: 1, color: c.hairline),
              stat(t('booking.professional.clients'), p!['clients']),
            ],
          ),
        ),
        const SizedBox(height: 20),
        Text(
          t('booking.professional.reviews'),
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        if (reviews.isEmpty)
          Text(
            t('booking.professional.noReviews', {'name': first}),
            style: TextStyle(color: c.muted),
          )
        else
          for (final r in reviews)
            Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: c.surface,
                borderRadius: BorderRadius.circular(18),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          '${r['author']}',
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                      ),
                      Icon(LucideIcons.star, size: 13, color: c.link),
                      const SizedBox(width: 3),
                      Text(
                        '${r['rating']} · ${formatDate(DateTime.parse('${r['createdAt']}'))}',
                        style: TextStyle(color: c.muted, fontSize: 13),
                      ),
                    ],
                  ),
                  if (r['comment'] != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text('${r['comment']}'),
                    ),
                ],
              ),
            ),
        const SizedBox(height: 18),
        FilledButton(
          onPressed: () => widget.onChoose(widget.id),
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
          child: Text(t('booking.professional.bookWith', {'name': first})),
        ),
      ],
    );
  }
}

// Tactile Starter Kit · Social & Discovery Deck
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: Physics Card Deck(좋아요·패스) + Confetti Burst(서로 좋아요 매칭 축하)
//       + Long-Press Context Menu(매칭 목록에서 메시지·프로필·매칭 취소)
// 페르소나: Bouncy & Playful (400/18) — 매칭 배너가 통통 튀며 들어온다.
//
// 사용법: 템플릿 4개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const SocialDiscoveryApp());
// 실제 앱에서는 SocialDiscoveryScreen(profiles: ..., onLike: (p) async => api.like(p.id)) 만 가져다 쓴다.
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import 'confetti_burst.dart';
import 'context_menu.dart';
import 'swipe_card_deck.dart';

const kSocialBrand = Color(0xFFFF4F6D);
const _bouncy = SpringDescription(mass: 1, stiffness: 400, damping: 18);

class Profile {
  const Profile({required this.id, required this.name, required this.age, required this.tags, required this.emoji, required this.color});
  final String id;
  final String name;
  final int age;
  final String tags;
  final String emoji;
  final Color color;
}

const demoProfiles = [
  Profile(id: 'jiwoo', name: '지우', age: 27, tags: '러닝 · 카페 투어', emoji: '🏃‍♀️', color: Color(0xFFFFE3D3)),
  Profile(id: 'minjun', name: '민준', age: 29, tags: '보드게임 · 재즈', emoji: '🎷', color: Color(0xFFDDE8FF)),
  Profile(id: 'seoyeon', name: '서연', age: 26, tags: '사진 · 여행', emoji: '📷', color: Color(0xFFE5F8EC)),
  Profile(id: 'doyun', name: '도윤', age: 31, tags: '요리 · 캠핑', emoji: '🏕️', color: Color(0xFFF1E6FF)),
  Profile(id: 'haeun', name: '하은', age: 28, tags: '필라테스 · 전시', emoji: '🎨', color: Color(0xFFFFF2C7)),
];

class SocialDiscoveryApp extends StatelessWidget {
  const SocialDiscoveryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Social',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kSocialBrand, primary: kSocialBrand)),
      home: Scaffold(
        backgroundColor: const Color(0xFFF7F7F9),
        body: SafeArea(
          child: SocialDiscoveryScreen(
            profiles: demoProfiles,
            // 데모: 짝수 번째 사람은 이미 나를 좋아한다.
            onLike: (p) async => demoProfiles.indexOf(p).isEven,
          ),
        ),
      ),
    );
  }
}

/// 발견 덱 + 매칭 목록. 좋아요가 서로 맞으면 축하 파티클과 매칭 배너.
class SocialDiscoveryScreen extends StatefulWidget {
  const SocialDiscoveryScreen({
    super.key,
    required this.profiles,
    required this.onLike,
    this.onMessage,
    this.onPass,
  });

  final List<Profile> profiles;

  /// 좋아요를 보내고, 상대도 나를 좋아했으면(매칭) true.
  final Future<bool> Function(Profile profile) onLike;
  final void Function(Profile profile)? onMessage;
  final void Function(Profile profile)? onPass;

  @override
  State<SocialDiscoveryScreen> createState() => SocialDiscoveryScreenState();
}

class SocialDiscoveryScreenState extends State<SocialDiscoveryScreen> with SingleTickerProviderStateMixin {
  final _deck = GlobalKey<SwipeCardDeckState<Profile>>();
  final _confetti = GlobalKey<ConfettiBurstState>();
  final List<Profile> _matches = [];
  Profile? _banner;
  Timer? _bannerTimer;
  bool _empty = false;
  late final AnimationController _pop = AnimationController.unbounded(vsync: this);

  /// 지금까지 매칭된 사람들 (최근 순).
  List<Profile> get matches => List.unmodifiable(_matches);

  /// 매칭 배너가 떠 있으면 그 사람.
  Profile? get banner => _banner;

  @override
  void dispose() {
    _bannerTimer?.cancel();
    _pop.dispose();
    super.dispose();
  }

  Future<void> _onSwipe(Profile p, SwipeDirection dir) async {
    if (dir == SwipeDirection.left) {
      widget.onPass?.call(p);
      return;
    }
    final matched = await widget.onLike(p);
    if (!matched || !mounted) return;
    // 진동은 ConfettiBurst.burst() 가 heavyImpact 한 번으로 낸다 (겹치지 않게).
    setState(() {
      _matches.insert(0, p);
      _banner = p;
    });
    _confetti.currentState?.burst();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pop.value = 1;
    } else {
      _pop.value = 0;
      _pop.animateWith(SpringSimulation(_bouncy, 0, 1, 0));
    }
    _bannerTimer?.cancel();
    _bannerTimer = Timer(const Duration(milliseconds: 2600), _closeBanner);
  }

  void _closeBanner() {
    if (!mounted) return;
    _bannerTimer?.cancel();
    setState(() => _banner = null);
  }

  void _unmatch(Profile p) {
    HapticFeedback.mediumImpact();
    setState(() => _matches.remove(p));
  }

  @override
  Widget build(BuildContext context) {
    return ConfettiBurst(
      key: _confetti,
      colors: const [kSocialBrand, Color(0xFFFFC53D), Color(0xFF7C5CFF), Color(0xFF16C784), Color(0xFF3182F6)],
      child: Stack(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(20, 12, 20, 8),
                child: Text('발견', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
              ),
              _MatchStrip(matches: _matches, onMessage: widget.onMessage, onUnmatch: _unmatch),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
                  child: _empty
                      ? const _EmptyDeck()
                      : SwipeCardDeck<Profile>(
                          key: _deck,
                          items: widget.profiles,
                          spring: _bouncy,
                          builder: (context, p) => _ProfileCard(profile: p),
                          onSwipe: _onSwipe,
                          onEmpty: () => setState(() => _empty = true),
                        ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 18),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _RoundButton(
                      icon: Icons.close_rounded,
                      color: const Color(0xFFF04452),
                      tooltip: '패스',
                      onTap: _empty ? null : () => _deck.currentState?.swipe(SwipeDirection.left),
                    ),
                    const SizedBox(width: 28),
                    _RoundButton(
                      icon: Icons.favorite_rounded,
                      color: kSocialBrand,
                      tooltip: '좋아요',
                      onTap: _empty ? null : () => _deck.currentState?.swipe(SwipeDirection.right),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (_banner != null)
            Positioned.fill(
              child: GestureDetector(
                onTap: _closeBanner,
                child: ColoredBox(
                  color: Colors.black.withValues(alpha: 0.35),
                  child: Center(
                    child: AnimatedBuilder(
                      animation: _pop,
                      builder: (context, child) => Transform.scale(scale: 0.6 + 0.4 * _pop.value, child: child),
                      child: Semantics(
                        liveRegion: true,
                        label: '${_banner!.name}님과 서로 좋아요! 매칭됐어요',
                        excludeSemantics: true,
                        child: _MatchBanner(profile: _banner!),
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ProfileCard extends StatelessWidget {
  const _ProfileCard({required this.profile});
  final Profile profile;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        boxShadow: const [BoxShadow(color: Color(0x14000000), blurRadius: 24, offset: Offset(0, 8))],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: ColoredBox(
                color: profile.color,
                child: Center(child: Text(profile.emoji, style: const TextStyle(fontSize: 96))),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text.rich(TextSpan(children: [
                    TextSpan(text: profile.name, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                    TextSpan(text: '  ${profile.age}', style: const TextStyle(fontSize: 20, color: Color(0xFF8B95A1))),
                  ])),
                  const SizedBox(height: 4),
                  Text(profile.tags, style: const TextStyle(fontSize: 15, color: Color(0xFF6B7684))),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 매칭된 사람들. 길게 누르면 메뉴(메시지·매칭 취소).
class _MatchStrip extends StatelessWidget {
  const _MatchStrip({required this.matches, required this.onMessage, required this.onUnmatch});
  final List<Profile> matches;
  final void Function(Profile)? onMessage;
  final void Function(Profile) onUnmatch;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 84,
      child: matches.isEmpty
          ? const Padding(
              padding: EdgeInsets.symmetric(horizontal: 20),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text('서로 좋아요를 누르면 여기에 모여요', style: TextStyle(color: Color(0xFF8B95A1), fontSize: 14)),
              ),
            )
          : ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 20),
              itemCount: matches.length,
              separatorBuilder: (_, i) => const SizedBox(width: 12),
              itemBuilder: (context, i) {
                final p = matches[i];
                return TactileContextMenu(
                  key: ValueKey(p.id),
                  borderRadius: 32,
                  actions: [
                    TactileMenuAction(label: '메시지 보내기', icon: Icons.chat_bubble_outline_rounded, onTap: () => onMessage?.call(p)),
                    TactileMenuAction(label: '매칭 취소', icon: Icons.heart_broken_outlined, destructive: true, onTap: () => onUnmatch(p)),
                  ],
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 56,
                        height: 56,
                        decoration: BoxDecoration(
                          color: p.color,
                          shape: BoxShape.circle,
                          border: Border.all(color: kSocialBrand, width: 2),
                        ),
                        alignment: Alignment.center,
                        child: Text(p.emoji, style: const TextStyle(fontSize: 26)),
                      ),
                      const SizedBox(height: 4),
                      Text(p.name, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                    ],
                  ),
                );
              },
            ),
    );
  }
}

class _MatchBanner extends StatelessWidget {
  const _MatchBanner({required this.profile});
  final Profile profile;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 280,
      padding: const EdgeInsets.fromLTRB(24, 28, 24, 24),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(28)),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const _Avatar(emoji: '🙂', color: Color(0xFFF2F4F6)),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 8),
                child: Icon(Icons.favorite_rounded, color: kSocialBrand, size: 28),
              ),
              _Avatar(emoji: profile.emoji, color: profile.color),
            ],
          ),
          const SizedBox(height: 16),
          const Text('서로 좋아요!', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: kSocialBrand)),
          const SizedBox(height: 6),
          Text('${profile.name}님과 매칭됐어요', style: const TextStyle(fontSize: 15, color: Color(0xFF6B7684))),
        ],
      ),
    );
  }
}

class _Avatar extends StatelessWidget {
  const _Avatar({required this.emoji, required this.color});
  final String emoji;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
        width: 64,
        height: 64,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        alignment: Alignment.center,
        child: Text(emoji, style: const TextStyle(fontSize: 30)),
      );
}

class _RoundButton extends StatelessWidget {
  const _RoundButton({required this.icon, required this.color, required this.tooltip, required this.onTap});
  final IconData icon;
  final Color color;
  final String tooltip;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: const CircleBorder(),
      elevation: 2,
      shadowColor: const Color(0x33000000),
      child: IconButton(
        onPressed: onTap, // 덱이 넘길 때 heavyImpact 를 낸다
        tooltip: tooltip,
        iconSize: 30,
        padding: const EdgeInsets.all(16),
        icon: Icon(icon, color: onTap == null ? const Color(0xFFD1D6DB) : color),
      ),
    );
  }
}

class _EmptyDeck extends StatelessWidget {
  const _EmptyDeck();

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text('🌙', style: TextStyle(fontSize: 44)),
          SizedBox(height: 8),
          Text('오늘의 추천을 모두 봤어요', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          SizedBox(height: 4),
          Text('내일 새로운 사람을 보여 드릴게요', style: TextStyle(fontSize: 14, color: Color(0xFF8B95A1))),
        ],
      ),
    );
  }
}

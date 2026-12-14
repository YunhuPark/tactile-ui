// Tactile Starter Kit · Delivery & Live Status
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: Morphing Action Button(주문하기 → 로딩 → 완료) + Dynamic Island형 Floating Pill(실시간 진행률)
//       + Multi-Detent Snapping Sheet(지도 위 주문 상태 시트)
// 페르소나: Crisp & Reliable (320/30) — 진행 상황은 믿음직하게, 도착만 크게(heavyImpact).
//
// 사용법: 템플릿 4개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const DeliveryStatusApp());
// 실제 앱에서는 DeliveryTrackingScreen(onOrder: api.placeOrder, track: (id) => api.watch(id)) 만 가져다 쓴다.
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'floating_pill.dart';
import 'morphing_action_button.dart';
import 'snapping_sheet.dart';

const kDeliveryBrand = Color(0xFF00B493);

enum DeliveryStage { ordered, accepted, cooking, onTheWay, arrived }

class DeliveryUpdate {
  const DeliveryUpdate(this.stage, {required this.progress, required this.detail});
  final DeliveryStage stage;

  /// 전체 진행률 0..1 (지도 위 라이더 위치와 알약 진행률).
  final double progress;
  final String detail;
}

const _stageTitle = {
  DeliveryStage.ordered: '주문 전',
  DeliveryStage.accepted: '주문 접수',
  DeliveryStage.cooking: '조리 중',
  DeliveryStage.onTheWay: '배달 중',
  DeliveryStage.arrived: '도착했어요',
};

/// 데모용 배달 진행 (실제 앱에서는 서버 스트림).
Stream<DeliveryUpdate> demoDeliveryStream({Duration step = const Duration(seconds: 2)}) async* {
  const steps = [
    DeliveryUpdate(DeliveryStage.accepted, progress: 0.1, detail: '가게에서 주문을 확인했어요'),
    DeliveryUpdate(DeliveryStage.cooking, progress: 0.3, detail: '18분 후 도착 예정'),
    DeliveryUpdate(DeliveryStage.onTheWay, progress: 0.55, detail: '라이더가 출발했어요 · 9분'),
    DeliveryUpdate(DeliveryStage.onTheWay, progress: 0.8, detail: '거의 다 왔어요 · 3분'),
    DeliveryUpdate(DeliveryStage.arrived, progress: 1, detail: '맛있게 드세요!'),
  ];
  for (final s in steps) {
    yield s;
    if (s.stage != DeliveryStage.arrived) await Future<void>.delayed(step);
  }
}

class DeliveryStatusApp extends StatelessWidget {
  const DeliveryStatusApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Delivery',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kDeliveryBrand, primary: kDeliveryBrand)),
      home: Scaffold(
        body: DeliveryTrackingScreen(
          onOrder: () => Future<void>.delayed(const Duration(milliseconds: 1200)),
          track: () => demoDeliveryStream(),
        ),
      ),
    );
  }
}

/// 지도 + 상태 시트 + 상단 진행 알약.
class DeliveryTrackingScreen extends StatefulWidget {
  const DeliveryTrackingScreen({
    super.key,
    required this.onOrder,
    required this.track,
    this.storeName = 'Tactile 분식',
    this.items = const ['진한 사골 칼국수 × 1', '고기 왕만두 × 1'],
    this.total = '18,000원',
  });

  /// 주문을 넣는다. 예외를 던지면 버튼이 실패로 흔들린다.
  final Future<void> Function() onOrder;

  /// 주문 뒤 진행 상황을 흘려보내는 스트림.
  final Stream<DeliveryUpdate> Function() track;
  final String storeName;
  final List<String> items;
  final String total;

  @override
  State<DeliveryTrackingScreen> createState() => DeliveryTrackingScreenState();
}

class DeliveryTrackingScreenState extends State<DeliveryTrackingScreen> {
  final _pill = FloatingPillController();
  final _sheet = GlobalKey<SnappingSheetState>();
  StreamSubscription<DeliveryUpdate>? _sub;
  DeliveryUpdate _status = const DeliveryUpdate(DeliveryStage.ordered, progress: 0, detail: '');

  /// 지금 단계.
  DeliveryStage get stage => _status.stage;

  /// 진행 알약 컨트롤러 (테스트·외부 제어용).
  FloatingPillController get pill => _pill;

  @override
  void dispose() {
    _sub?.cancel();
    _pill.dispose();
    super.dispose();
  }

  Future<void> _order() async {
    await widget.onOrder();
    // 버튼이 체크로 바뀌는 걸 본 뒤 추적을 시작한다.
    Timer(const Duration(milliseconds: 700), _startTracking);
  }

  void _startTracking() {
    if (!mounted) return;
    _sub?.cancel();
    _sub = widget.track().listen(_onUpdate);
  }

  void _onUpdate(DeliveryUpdate u) {
    if (!mounted) return;
    final changed = u.stage != _status.stage;
    setState(() => _status = u);
    final title = _stageTitle[u.stage]!;
    if (u.stage == DeliveryStage.arrived) {
      _pill.complete(title, detail: u.detail); // heavyImpact
      _sheet.currentState?.snapTo(1);
      return;
    }
    if (!_pill.visible) {
      _pill.show(PillContent(icon: Icons.delivery_dining_rounded, title: title, detail: u.detail, progress: u.progress));
    } else {
      _pill.update(title: title, detail: u.detail, progress: u.progress);
    }
    if (changed) HapticFeedback.selectionClick();
  }

  @override
  Widget build(BuildContext context) {
    return FloatingPillHost(
      controller: _pill,
      color: kDeliveryBrand,
      child: SnappingSheet(
        key: _sheet,
        detents: const [0.34, 0.62, 0.9],
        initialDetent: 1,
        body: _DeliveryMap(progress: _status.progress, moving: _status.stage.index >= DeliveryStage.onTheWay.index),
        sheet: _StatusSheet(
          status: _status,
          storeName: widget.storeName,
          items: widget.items,
          total: widget.total,
          onOrder: _order,
        ),
      ),
    );
  }
}

class _StatusSheet extends StatelessWidget {
  const _StatusSheet({required this.status, required this.storeName, required this.items, required this.total, required this.onOrder});
  final DeliveryUpdate status;
  final String storeName;
  final List<String> items;
  final String total;
  final Future<void> Function() onOrder;

  @override
  Widget build(BuildContext context) {
    final ordered = status.stage != DeliveryStage.ordered;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
      children: [
        Semantics(
          liveRegion: true,
          child: Text(
            ordered ? _stageTitle[status.stage]! : storeName,
            style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800),
          ),
        ),
        const SizedBox(height: 4),
        Text(ordered ? status.detail : '배달 25~35분 · 배달비 무료', style: const TextStyle(fontSize: 15, color: Color(0xFF6B7684))),
        const SizedBox(height: 20),
        if (ordered) _Timeline(stage: status.stage) else ...[
          for (final i in items)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(i, style: const TextStyle(fontSize: 16)),
            ),
          const Divider(height: 28),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('결제 금액', style: TextStyle(fontSize: 16, color: Color(0xFF6B7684))),
              Text(total, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
            ],
          ),
          const SizedBox(height: 20),
          MorphingActionButton(
            label: '$total 주문하기',
            successLabel: '주문 완료',
            color: kDeliveryBrand,
            onPressed: onOrder,
          ),
        ],
      ],
    );
  }
}

class _Timeline extends StatelessWidget {
  const _Timeline({required this.stage});
  final DeliveryStage stage;

  @override
  Widget build(BuildContext context) {
    const shown = [DeliveryStage.accepted, DeliveryStage.cooking, DeliveryStage.onTheWay, DeliveryStage.arrived];
    return Column(
      children: [
        for (final s in shown)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(
              children: [
                AnimatedContainer(
                  duration: const Duration(milliseconds: 260),
                  curve: Curves.easeOutCubic,
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: s.index <= stage.index ? kDeliveryBrand : const Color(0xFFE5E8EB),
                  ),
                  child: s.index <= stage.index ? const Icon(Icons.check_rounded, size: 16, color: Colors.white) : null,
                ),
                const SizedBox(width: 12),
                Text(
                  _stageTitle[s]!,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: s == stage ? FontWeight.w700 : FontWeight.w500,
                    color: s.index <= stage.index ? const Color(0xFF191F28) : const Color(0xFFB0B8C1),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// 간단한 지도: 길, 가게 → 집 경로, 진행률만큼 움직이는 라이더.
class _DeliveryMap extends StatelessWidget {
  const _DeliveryMap({required this.progress, required this.moving});
  final double progress;
  final bool moving;

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Semantics(
      label: '배달 지도',
      child: TweenAnimationBuilder<double>(
        tween: Tween(end: moving ? progress : 0),
        duration: reduce ? Duration.zero : const Duration(milliseconds: 900),
        curve: Curves.easeInOutCubic,
        builder: (context, p, _) => CustomPaint(painter: _MapPainter(p), size: Size.infinite),
      ),
    );
  }
}

class _MapPainter extends CustomPainter {
  _MapPainter(this.p);
  final double p;

  // 경로 (화면 비율 좌표): 가게 → 꺾이는 길 → 집. 시트가 기본 62% 를 덮으므로 위쪽 38% 안에 둔다.
  static const _route = [Offset(0.16, 0.1), Offset(0.16, 0.2), Offset(0.6, 0.2), Offset(0.6, 0.3), Offset(0.84, 0.3)];

  Offset _at(Size s, double t) {
    final pts = [for (final o in _route) Offset(o.dx * s.width, o.dy * s.height)];
    var total = 0.0;
    for (var i = 1; i < pts.length; i++) {
      total += (pts[i] - pts[i - 1]).distance;
    }
    var left = total * t.clamp(0.0, 1.0);
    for (var i = 1; i < pts.length; i++) {
      final seg = (pts[i] - pts[i - 1]).distance;
      if (left <= seg) return Offset.lerp(pts[i - 1], pts[i], seg == 0 ? 0 : left / seg)!;
      left -= seg;
    }
    return pts.last;
  }

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = const Color(0xFFEEF1F4));
    final road = Paint()
      ..color = Colors.white
      ..strokeWidth = 14;
    for (var i = 1; i < 6; i++) {
      canvas.drawLine(Offset(0, size.height * i / 6 * 0.9), Offset(size.width, size.height * i / 6 * 0.9), road);
      canvas.drawLine(Offset(size.width * i / 5, 0), Offset(size.width * i / 5, size.height), road);
    }
    final route = Path()..moveTo(_route.first.dx * size.width, _route.first.dy * size.height);
    for (final o in _route.skip(1)) {
      route.lineTo(o.dx * size.width, o.dy * size.height);
    }
    canvas.drawPath(
      route,
      Paint()
        ..color = kDeliveryBrand.withValues(alpha: 0.35)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 6
        ..strokeJoin = StrokeJoin.round,
    );
    void pin(Offset o, Color c, String label) {
      canvas.drawCircle(o, 14, Paint()..color = c);
      final tp = TextPainter(text: TextSpan(text: label, style: const TextStyle(fontSize: 14)), textDirection: TextDirection.ltr)..layout();
      tp.paint(canvas, o - Offset(tp.width / 2, tp.height / 2));
    }

    pin(Offset(_route.first.dx * size.width, _route.first.dy * size.height), Colors.white, '🍜');
    pin(Offset(_route.last.dx * size.width, _route.last.dy * size.height), Colors.white, '🏠');
    final rider = _at(size, p);
    canvas.drawCircle(rider, 20, Paint()..color = kDeliveryBrand.withValues(alpha: 0.25));
    pin(rider, kDeliveryBrand, '🛵');
  }

  @override
  bool shouldRepaint(_MapPainter oldDelegate) => oldDelegate.p != p;
}

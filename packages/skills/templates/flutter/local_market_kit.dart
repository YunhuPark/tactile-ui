// Tactile Starter Kit · Local Commerce & Market
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: Parallax Card(동네 장터 배너) + Swipe Action Row(목록에서 밀어 찜·채팅)
//       + Pinch-to-Zoom(상품 사진) + Multi-Detent Snapping Sheet(옵션 선택 시트)
// 페르소나: Bouncy & Playful (400/18) — 찜 하트가 통통 튄다.
//
// 사용법: 템플릿 5개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const LocalMarketApp());
// 실제 앱에서는 MarketHomeScreen(products: ..., onChat: ..., onBuy: (p, option) async => api.order(...)) 만 가져다 쓴다.
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import 'parallax_card.dart';
import 'pinch_zoom.dart';
import 'snapping_sheet.dart';
import 'swipe_action_row.dart';

const kMarketBrand = Color(0xFFFF6F0F);
const _bouncy = SpringDescription(mass: 1, stiffness: 400, damping: 18);

class Product {
  const Product({
    required this.id,
    required this.title,
    required this.place,
    required this.price,
    required this.emoji,
    required this.color,
    this.options = const ['기본'],
  });
  final String id;
  final String title;
  final String place;
  final int price;
  final String emoji;
  final Color color;
  final List<String> options;
}

String won(int v) {
  final s = v.toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
    b.write(s[i]);
  }
  return '$b원';
}

const demoProducts = [
  Product(id: 'chair', title: '원목 의자 2개', place: '역삼동 · 3분 전', price: 35000, emoji: '🪑', color: Color(0xFFFFE9D6), options: ['1개만', '2개 모두']),
  Product(id: 'plant', title: '몬스테라 화분 (중)', place: '논현동 · 12분 전', price: 18000, emoji: '🪴', color: Color(0xFFE3F6E8), options: ['화분 포함', '식물만']),
  Product(id: 'camera', title: '필름 카메라 · 작동 확인', place: '삼성동 · 1시간 전', price: 120000, emoji: '📷', color: Color(0xFFE6ECF8), options: ['본체', '본체 + 필름 3롤']),
  Product(id: 'bike', title: '접이식 자전거', place: '대치동 · 어제', price: 90000, emoji: '🚲', color: Color(0xFFFFF2C7)),
  Product(id: 'lamp', title: '단스탠드 조명', place: '역삼동 · 어제', price: 15000, emoji: '💡', color: Color(0xFFF1E6FF), options: ['전구 색', '주광색']),
];

class LocalMarketApp extends StatelessWidget {
  const LocalMarketApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Market',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kMarketBrand, primary: kMarketBrand)),
      home: Scaffold(
        body: SafeArea(
          bottom: false,
          child: MarketHomeScreen(
            products: demoProducts,
            onBuy: (p, option) => Future<void>.delayed(const Duration(milliseconds: 400)),
          ),
        ),
      ),
    );
  }
}

/// 동네 장터 목록. 행을 왼쪽으로 밀면 찜·채팅, 누르면 상세.
class MarketHomeScreen extends StatefulWidget {
  const MarketHomeScreen({super.key, required this.products, required this.onBuy, this.onChat, this.initialLiked = const {}});

  final List<Product> products;

  /// 옵션 시트에서 [구매하기]. 예외를 던지면 시트가 닫히지 않고 안내를 띄운다.
  final Future<void> Function(Product product, String option) onBuy;
  final void Function(Product product)? onChat;
  final Set<String> initialLiked;

  @override
  State<MarketHomeScreen> createState() => MarketHomeScreenState();
}

class MarketHomeScreenState extends State<MarketHomeScreen> {
  late final Set<String> _liked = {...widget.initialLiked};

  /// 찜한 상품 id.
  Set<String> get liked => Set.unmodifiable(_liked);

  void toggleLike(Product p) {
    HapticFeedback.lightImpact();
    setState(() => _liked.contains(p.id) ? _liked.remove(p.id) : _liked.add(p.id));
  }

  void _chat(Product p) {
    widget.onChat?.call(p);
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(SnackBar(content: Text('${p.title} 판매자와 채팅을 시작했어요'), duration: const Duration(seconds: 2)));
  }

  void _open(Product p) {
    Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => ProductDetailPage(
        product: p,
        liked: () => _liked.contains(p.id),
        onLike: () => toggleLike(p),
        onBuy: widget.onBuy,
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(20, 12, 20, 4),
          child: Text('역삼동', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
        ),
        ParallaxCard(
          height: 160,
          background: const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [Color(0xFFFFB36B), kMarketBrand], begin: Alignment.topLeft, end: Alignment.bottomRight),
            ),
            child: Align(alignment: Alignment(0.8, 0), child: Text('🧺', style: TextStyle(fontSize: 88))),
          ),
          child: const Padding(
            padding: EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Text('이번 주말 동네 장터', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
                SizedBox(height: 2),
                Text('토요일 10시 · 역삼 어린이공원', style: TextStyle(color: Colors.white, fontSize: 14)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        for (final p in widget.products)
          SwipeActionRow(
            key: ValueKey(p.id),
            actions: [
              SwipeAction(
                label: _liked.contains(p.id) ? '찜 해제' : '찜',
                icon: _liked.contains(p.id) ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                color: kMarketBrand,
                onTap: () => toggleLike(p),
              ),
              SwipeAction(label: '채팅', icon: Icons.chat_bubble_rounded, color: const Color(0xFF4E5968), onTap: () => _chat(p)),
            ],
            child: _ProductRow(product: p, liked: _liked.contains(p.id), onTap: () => _open(p)),
          ),
      ],
    );
  }
}

class _ProductRow extends StatelessWidget {
  const _ProductRow({required this.product, required this.liked, required this.onTap});
  final Product product;
  final bool liked;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          child: Row(
            children: [
              Hero(
                tag: 'market-${product.id}',
                child: Container(
                  width: 84,
                  height: 84,
                  decoration: BoxDecoration(color: product.color, borderRadius: BorderRadius.circular(14)),
                  alignment: Alignment.center,
                  child: Text(product.emoji, style: const TextStyle(fontSize: 40)),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(product.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 2),
                    Text(product.place, style: const TextStyle(fontSize: 13, color: Color(0xFF8B95A1))),
                    const SizedBox(height: 4),
                    Text(won(product.price), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  ],
                ),
              ),
              _LikeHeart(liked: liked, size: 20),
            ],
          ),
        ),
      ),
    );
  }
}

/// 찜이 켜질 때 통통 튀는 하트 (Bouncy 400/18).
class _LikeHeart extends StatefulWidget {
  const _LikeHeart({required this.liked, this.size = 24});
  final bool liked;
  final double size;

  @override
  State<_LikeHeart> createState() => _LikeHeartState();
}

class _LikeHeartState extends State<_LikeHeart> with SingleTickerProviderStateMixin {
  late final AnimationController _pop = AnimationController.unbounded(vsync: this, value: 1);

  @override
  void didUpdateWidget(_LikeHeart oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.liked && !oldWidget.liked && !MediaQuery.disableAnimationsOf(context)) {
      _pop.value = 0.5;
      _pop.animateWith(SpringSimulation(_bouncy, 0.5, 1, 0));
    }
  }

  @override
  void dispose() {
    _pop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ScaleTransition(
      scale: _pop,
      child: Icon(
        widget.liked ? Icons.favorite_rounded : Icons.favorite_border_rounded,
        size: widget.size,
        color: widget.liked ? kMarketBrand : const Color(0xFFB0B8C1),
      ),
    );
  }
}

/// 상품 상세: 핀치 줌 사진 + 정보 + 옵션 시트.
class ProductDetailPage extends StatefulWidget {
  const ProductDetailPage({super.key, required this.product, required this.liked, required this.onLike, required this.onBuy});

  final Product product;

  /// 목록과 찜 상태를 공유하려고 값 대신 읽는 함수를 받는다.
  final bool Function() liked;
  final VoidCallback onLike;
  final Future<void> Function(Product product, String option) onBuy;

  @override
  State<ProductDetailPage> createState() => ProductDetailPageState();
}

class ProductDetailPageState extends State<ProductDetailPage> {
  final _sheet = GlobalKey<SnappingSheetState>();
  bool _sheetOpen = false;
  late String _option = widget.product.options.first;
  bool _buying = false;
  String? _error;

  bool get sheetOpen => _sheetOpen;
  String get option => _option;

  void openSheet() {
    HapticFeedback.lightImpact();
    setState(() {
      _sheetOpen = true;
      _error = null;
    });
  }

  Future<void> _buy() async {
    if (_buying) return;
    setState(() => _buying = true);
    try {
      await widget.onBuy(widget.product, _option);
      if (!mounted) return;
      HapticFeedback.heavyImpact();
      await _sheet.currentState?.dismiss();
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        SnackBar(content: Text('${widget.product.title} · $_option 구매를 요청했어요'), duration: const Duration(seconds: 2)),
      );
    } catch (_) {
      if (!mounted) return;
      HapticFeedback.mediumImpact();
      setState(() => _error = '구매 요청에 실패했어요. 다시 시도해 주세요');
    } finally {
      if (mounted) setState(() => _buying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.product;
    final liked = widget.liked();
    final page = Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(backgroundColor: Colors.white, surfaceTintColor: Colors.white, elevation: 0),
      body: ListView(
        children: [
          Hero(
            tag: 'market-${p.id}',
            child: AspectRatio(
              aspectRatio: 1,
              child: ClipRect(
                child: PinchZoom(
                  semanticLabel: '${p.title} 사진',
                  child: ColoredBox(
                    color: p.color,
                    child: Center(child: Text(p.emoji, style: const TextStyle(fontSize: 150))),
                  ),
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 120),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(p.place, style: const TextStyle(fontSize: 13, color: Color(0xFF8B95A1))),
                const SizedBox(height: 6),
                Text(p.title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                Text(won(p.price), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                const SizedBox(height: 16),
                const Text('사진을 두 손가락으로 벌리거나 두 번 눌러 자세히 볼 수 있어요. 직거래는 공개된 장소에서 해 주세요.',
                    style: TextStyle(fontSize: 15, height: 1.5, color: Color(0xFF4E5968))),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 20, 8),
          child: Row(
            children: [
              IconButton(
                tooltip: liked ? '찜 해제' : '찜하기',
                onPressed: () {
                  widget.onLike();
                  setState(() {});
                },
                icon: _LikeHeart(liked: liked, size: 28),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: kMarketBrand,
                    minimumSize: const Size.fromHeight(54),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: openSheet,
                  child: const Text('옵션 선택', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                ),
              ),
            ],
          ),
        ),
      ),
    );

    return Stack(
      children: [
        page,
        if (_sheetOpen)
          Positioned.fill(
            child: Material(
              type: MaterialType.transparency,
              child: SnappingSheet(
                key: _sheet,
                detents: const [0.45, 0.85],
                animateIn: true,
                spring: _bouncy,
                onDismiss: () => setState(() => _sheetOpen = false),
                body: Semantics(
                  label: '옵션 시트 닫기',
                  button: true,
                  child: GestureDetector(
                    onTap: () => _sheet.currentState?.dismiss(),
                    child: const ColoredBox(color: Color(0x66000000)),
                  ),
                ),
                sheet: _OptionSheet(
                  product: p,
                  option: _option,
                  buying: _buying,
                  error: _error,
                  onOption: (o) {
                    if (o == _option) return;
                    HapticFeedback.selectionClick();
                    setState(() => _option = o);
                  },
                  onBuy: _buy,
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class _OptionSheet extends StatelessWidget {
  const _OptionSheet({
    required this.product,
    required this.option,
    required this.buying,
    required this.error,
    required this.onOption,
    required this.onBuy,
  });
  final Product product;
  final String option;
  final bool buying;
  final String? error;
  final ValueChanged<String> onOption;
  final VoidCallback onBuy;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
      children: [
        const Text('옵션 선택', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 14),
        for (final o in product.options)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Semantics(
              selected: o == option,
              inMutuallyExclusiveGroup: true,
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () => onOption(o),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: o == option ? kMarketBrand : const Color(0xFFE5E8EB), width: o == option ? 2 : 1),
                    color: o == option ? kMarketBrand.withValues(alpha: 0.06) : Colors.white,
                  ),
                  child: Row(
                    children: [
                      Expanded(child: Text(o, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600))),
                      if (o == option) const Icon(Icons.check_circle_rounded, color: kMarketBrand),
                    ],
                  ),
                ),
              ),
            ),
          ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Semantics(liveRegion: true, child: Text(error!, style: const TextStyle(color: Color(0xFFF04452), fontSize: 14))),
          ),
        const SizedBox(height: 6),
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: kMarketBrand,
            minimumSize: const Size.fromHeight(54),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
          onPressed: buying ? null : onBuy,
          child: buying
              ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
              : Text('${won(product.price)} 구매하기', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
        ),
      ],
    );
  }
}

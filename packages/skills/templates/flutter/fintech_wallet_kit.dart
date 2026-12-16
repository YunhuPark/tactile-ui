// Tactile Starter Kit · Fintech & Wallet
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 킬러 모션 5종 조립: Collapsing Sliver Header + Rolling Counter + Hero Card
//                    + Snapping Bottom Sheet + Slide to Act (+ Skeleton 로딩, 탭바 햅틱)
//
// 사용법: 템플릿 6개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const FintechWalletApp());
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'collapsing_sliver_header.dart';
import 'hero_card.dart';
import 'rolling_counter.dart';
import 'slide_to_act.dart';
import 'snapping_sheet.dart';

const kBrand = Color(0xFF3182F6);

class FintechWalletApp extends StatelessWidget {
  const FintechWalletApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Wallet',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: kBrand, primary: kBrand),
        scaffoldBackgroundColor: const Color(0xFFF2F4F6),
      ),
      home: const _Shell(),
    );
  }
}

class _Tx {
  const _Tx(this.id, this.name, this.amount, this.date, this.icon);
  final int id;
  final String name;
  final int amount;
  final String date;
  final IconData icon;
}

class _Shell extends StatefulWidget {
  const _Shell();

  @override
  State<_Shell> createState() => _ShellState();
}

class _ShellState extends State<_Shell> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _tab,
        children: const [
          _WalletHome(),
          Center(child: Text('혜택')),
          Center(child: Text('전체')),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) {
          if (i != _tab) HapticFeedback.selectionClick();
          setState(() => _tab = i);
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_rounded), label: '홈'),
          NavigationDestination(icon: Icon(Icons.redeem_rounded), label: '혜택'),
          NavigationDestination(icon: Icon(Icons.menu_rounded), label: '전체'),
        ],
      ),
    );
  }
}

class _WalletHome extends StatefulWidget {
  const _WalletHome();

  @override
  State<_WalletHome> createState() => _WalletHomeState();
}

class _WalletHomeState extends State<_WalletHome> {
  int _balance = 1284500;
  bool _loading = true;
  final List<_Tx> _txs = [
    const _Tx(1, '모퉁이카페 역삼점', -6500, '오늘', Icons.local_cafe_rounded),
    const _Tx(2, '월급', 3200000, '12월 10일', Icons.payments_rounded),
    const _Tx(3, '한빛마트', -42800, '12월 9일', Icons.shopping_bag_rounded),
    const _Tx(4, '김하늘', -30000, '12월 8일', Icons.person_rounded),
    const _Tx(5, '골목편의점', -3200, '12월 8일', Icons.storefront_rounded),
    const _Tx(6, '무비플러스', -17000, '12월 7일', Icons.movie_rounded),
  ];

  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 1200), () {
      if (mounted) setState(() => _loading = false);
    });
  }

  void _openSend() {
    showTactileSheet<void>(context, builder: (sheetContext) {
      return _SendSheet(onSent: (amount) {
        setState(() {
          _balance -= amount;
          _txs.insert(0, _Tx(_txs.length + 10, '김하늘', -amount, '방금', Icons.person_rounded));
        });
        Navigator.of(sheetContext).pop();
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    final platform = Theme.of(context).platform;
    final physics = platform == TargetPlatform.iOS || platform == TargetPlatform.macOS
        ? const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics())
        : const ClampingScrollPhysics();
    return CustomScrollView(
      physics: physics,
      slivers: [
        const CollapsingSliverHeader(
          title: '내 자산',
          subtitle: 'Tactile 뱅크',
          backgroundColor: Color(0xFFF2F4F6),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          sliver: SliverToBoxAdapter(child: _balanceCard()),
        ),
        const SliverPadding(
          padding: EdgeInsets.fromLTRB(20, 24, 20, 8),
          sliver: SliverToBoxAdapter(
            child: Text('최근 내역', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          sliver: SliverList.separated(
            itemCount: _loading ? 5 : _txs.length,
            separatorBuilder: (context, index) => const SizedBox(height: 8),
            itemBuilder: (context, i) => _loading ? const _TxSkeleton() : _txTile(_txs[i]),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 32)),
      ],
    );
  }

  Widget _balanceCard() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('입출금 통장', style: TextStyle(color: Colors.black.withValues(alpha: 0.5))),
          const SizedBox(height: 6),
          _loading
              ? const Skeleton(width: 200, height: 34)
              : RollingCounter(
                  value: _balance,
                  suffix: '원',
                  style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800, letterSpacing: -0.5),
                ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TactilePressable(
                  onTap: _openSend,
                  child: Container(
                    height: 48,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: kBrand, borderRadius: BorderRadius.circular(14)),
                    child: const Text('송금',
                        style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: TactilePressable(
                  onTap: () => setState(() => _balance += 50000),
                  child: Container(
                    height: 48,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                        color: kBrand.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(14)),
                    child: const Text('채우기 +5만',
                        style: TextStyle(color: kBrand, fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _txTile(_Tx tx) {
    return HeroCard(
      tag: 'tx-${tx.id}',
      color: Colors.white,
      onTap: () => Navigator.of(context).push(TactilePageRoute(builder: (_) => _TxDetail(tx))),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            CircleAvatar(
              backgroundColor: kBrand.withValues(alpha: 0.1),
              child: Icon(tx.icon, color: kBrand, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tx.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                  Text(tx.date,
                      style: TextStyle(fontSize: 13, color: Colors.black.withValues(alpha: 0.45))),
                ],
              ),
            ),
            Text(
              '${tx.amount > 0 ? '+' : ''}${RollingCounter.format(tx.amount)}원',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: tx.amount > 0 ? kBrand : Colors.black87,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TxSkeleton extends StatelessWidget {
  const _TxSkeleton();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
      child: const Row(
        children: [
          Skeleton(width: 40, height: 40, radius: 20),
          SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Skeleton(width: 120, height: 14),
                SizedBox(height: 6),
                Skeleton(width: 60, height: 12),
              ],
            ),
          ),
          Skeleton(width: 70, height: 16),
        ],
      ),
    );
  }
}

class _TxDetail extends StatelessWidget {
  const _TxDetail(this.tx);
  final _Tx tx;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(backgroundColor: Colors.white, surfaceTintColor: Colors.transparent),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          HeroSurface(
            tag: 'tx-${tx.id}',
            color: kBrand.withValues(alpha: 0.08),
            radius: 28,
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: Colors.white,
                    child: Icon(tx.icon, color: kBrand, size: 28),
                  ),
                  const SizedBox(height: 12),
                  Text(tx.name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 4),
                  Text(
                    '${tx.amount > 0 ? '+' : ''}${RollingCounter.format(tx.amount)}원',
                    style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          ListTile(title: const Text('거래 일시'), trailing: Text(tx.date)),
          const ListTile(title: Text('거래 유형'), trailing: Text('체크카드')),
          const ListTile(title: Text('메모'), trailing: Text('없음')),
        ],
      ),
    );
  }
}

class _SendSheet extends StatefulWidget {
  const _SendSheet({required this.onSent});
  final ValueChanged<int> onSent;

  @override
  State<_SendSheet> createState() => _SendSheetState();
}

class _SendSheetState extends State<_SendSheet> {
  int _amount = 30000;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('김하늘님에게', style: TextStyle(fontSize: 15, color: Colors.black54)),
          const SizedBox(height: 4),
          RollingCounter(
            value: _amount,
            suffix: '원',
            style: const TextStyle(fontSize: 34, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            children: [
              for (final step in const [10000, 50000, 100000])
                ActionChip(
                  label: Text('+${RollingCounter.format(step)}'),
                  onPressed: () {
                    HapticFeedback.selectionClick();
                    setState(() => _amount += step);
                  },
                ),
            ],
          ),
          // 첫 디텐트(60%)에서도 CTA 가 보이도록 Spacer 대신 고정 간격.
          const SizedBox(height: 28),
          SlideToAct(
            label: '밀어서 송금하기',
            completedLabel: '송금 완료',
            onCompleted: () async {
              await Future<void>.delayed(const Duration(milliseconds: 500));
              widget.onSent(_amount);
            },
          ),
        ],
      ),
    );
  }
}

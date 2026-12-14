import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/container_transform.dart';
import 'package:tactile_harness/tactile/haptic_slider.dart';
import 'package:tactile_harness/tactile/media_reader_kit.dart';

import 'helpers.dart';

void main() {
  late PlayerController player;
  setUp(() => player = PlayerController(tick: const Duration(milliseconds: 100)));
  tearDown(() => player.dispose());

  Widget host() => MaterialApp(home: MediaHomeScreen(albums: demoAlbums, player: player));

  Future<void> openAlbum(WidgetTester tester) async {
    await tester.tap(find.text('🌅'));
    await frames(tester, 40);
  }

  testWidgets('앨범 카드를 누르면 앨범 화면으로 날아가고, 처음엔 미니 플레이어가 없다', (tester) async {
    await pumpPhone(tester, host());
    expect(find.byType(ContainerTransform), findsNothing);
    expect(find.text('첫 버스'), findsNothing);
    await openAlbum(tester);
    expect(find.byType(AlbumPage), findsOneWidget);
    expect(find.text('첫 버스'), findsOneWidget);
    expect(player.album, isNull);
  });

  testWidgets('곡을 누르면 재생되고 미니 플레이어가 떠오른다. 시간이 흐르고 일시정지된다', (tester) async {
    await pumpPhone(tester, host());
    await openAlbum(tester);
    await tester.tap(find.text('젖은 보도블록'));
    await frames(tester, 60);
    expect(player.playing, isTrue);
    expect(player.track!.title, '젖은 보도블록');
    // 미니 바에 곡 제목 (목록과 미니 바 두 군데)
    expect(find.text('젖은 보도블록'), findsNWidgets(2));
    final before = player.position;
    await tester.pump(const Duration(milliseconds: 350));
    expect(player.position - before, inInclusiveRange(3, 4)); // 100ms 틱, 시작 위상에 따라
    final paused = player.position;

    await tester.tap(find.byTooltip('일시정지').first);
    await tester.pump();
    expect(player.playing, isFalse);
    await tester.pump(const Duration(milliseconds: 500));
    expect(player.position, paused);
  });

  testWidgets('미니 플레이어를 누르면 전체 플레이어로 커지고, 슬라이더로 탐색, 닫으면 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await openAlbum(tester);
    await tester.tap(find.text('첫 버스'));
    await frames(tester, 60);
    await tester.tap(find.byTooltip('일시정지').first); // 위치를 고정
    await tester.pump();
    await tester.tap(find.text('첫 버스').last); // 미니 바 (목록 위에 떠 있다)
    await frames(tester, 60);
    expect(find.byType(FullPlayer), findsOneWidget);

    final slider = find.byType(HapticSlider);
    final r = tester.getRect(slider);
    await tester.tapAt(Offset(r.left + r.width / 2, r.center.dy));
    await frames(tester, 20);
    expect(player.position, greaterThan(60));

    await tester.tap(find.byTooltip('플레이어 닫기'));
    await frames(tester, 60);
    expect(find.byType(FullPlayer), findsNothing);
  });

  testWidgets('앨범 끝까지 재생하면 다음 곡으로 넘어가고, 마지막 곡 뒤엔 멈춘다', (tester) async {
    final a = demoAlbums[3]; // 2곡
    player.play(a, 1);
    player.seek(a.tracks[1].seconds - 2);
    await pumpPhone(tester, host());
    await tester.pump(const Duration(milliseconds: 350));
    expect(player.playing, isFalse);
    player.play(a, 0);
    player.seek(a.tracks[0].seconds - 1);
    await tester.pump(const Duration(milliseconds: 150));
    expect(player.track!.title, '모래 위 발자국');
    expect(player.playing, isTrue);
    player.toggle();
  });
}

// Tactile Starter Kit · Media & Editorial Reader
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: Shared Element Hero(앨범 카드 → 앨범 화면 헤더) + 플로팅 미니 플레이어 바
//       + Container Transform(미니 플레이어 → 전체 플레이어) + Haptic Slider(10초 눈금 탐색)
// 페르소나: Fluid & Editorial (180/24) — 미니 플레이어가 부드럽게 떠오른다.
//
// 사용법: 템플릿 4개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const MediaReaderApp());
// 실제 앱에서는 PlayerController 를 오디오 엔진에 연결하고 MediaHomeScreen(albums: ..., player: ...) 만 가져다 쓴다.
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import 'container_transform.dart';
import 'haptic_slider.dart';
import 'hero_card.dart';

const kMediaBrand = Color(0xFF7C5CFF);
const _fluid = SpringDescription(mass: 1, stiffness: 180, damping: 24);

class Track {
  const Track(this.title, this.seconds);
  final String title;
  final int seconds;
}

class Album {
  const Album({required this.id, required this.title, required this.artist, required this.emoji, required this.colors, required this.tracks});
  final String id;
  final String title;
  final String artist;
  final String emoji;
  final List<Color> colors;
  final List<Track> tracks;
}

const demoAlbums = [
  Album(
    id: 'dawn',
    title: '새벽 산책',
    artist: 'Tactile Trio',
    emoji: '🌅',
    colors: [Color(0xFFFFB36B), Color(0xFFFF6F91)],
    tracks: [Track('첫 버스', 184), Track('젖은 보도블록', 212), Track('편의점 불빛', 167), Track('해가 뜨기 전', 240)],
  ),
  Album(
    id: 'city',
    title: '도시의 밤',
    artist: 'Night Shift',
    emoji: '🌃',
    colors: [Color(0xFF3B4CCA), Color(0xFF7C5CFF)],
    tracks: [Track('막차', 198), Track('네온', 205), Track('창문 너머', 231)],
  ),
  Album(
    id: 'forest',
    title: '숲의 오후',
    artist: '초록 소리',
    emoji: '🌲',
    colors: [Color(0xFF16C784), Color(0xFF0B8457)],
    tracks: [Track('나뭇잎 사이', 176), Track('작은 개울', 189), Track('바람이 지나간 자리', 226)],
  ),
  Album(
    id: 'sea',
    title: '바다 편지',
    artist: 'Blue Note Club',
    emoji: '🌊',
    colors: [Color(0xFF00B4D8), Color(0xFF0077B6)],
    tracks: [Track('파도 소리', 201), Track('모래 위 발자국', 187)],
  ),
];

String mmss(num s) => '${s ~/ 60}:${(s % 60).toInt().toString().padLeft(2, '0')}';

/// 재생 상태. 실제 앱에서는 오디오 엔진 이벤트로 [position] 을 갱신한다.
class PlayerController extends ChangeNotifier {
  PlayerController({this.tick = const Duration(seconds: 1)});
  final Duration tick;
  Album? _album;
  int _index = 0;
  double _position = 0;
  bool _playing = false;
  Timer? _timer;

  Album? get album => _album;
  Track? get track => _album?.tracks[_index];
  double get position => _position;
  bool get playing => _playing;

  void play(Album album, int index) {
    _album = album;
    _index = index;
    _position = 0;
    _playing = true;
    _restart();
    notifyListeners();
  }

  void toggle() {
    if (_album == null) return;
    HapticFeedback.lightImpact();
    _playing = !_playing;
    _restart();
    notifyListeners();
  }

  void seek(double seconds) {
    final t = track;
    if (t == null) return;
    _position = seconds.clamp(0, t.seconds.toDouble());
    notifyListeners();
  }

  void _restart() {
    _timer?.cancel();
    if (!_playing) return;
    _timer = Timer.periodic(tick, (_) {
      final t = track!;
      _position += 1;
      if (_position >= t.seconds) {
        final next = _index + 1;
        if (next < _album!.tracks.length) {
          _index = next;
          _position = 0;
        } else {
          _position = t.seconds.toDouble();
          _playing = false;
          _timer?.cancel();
        }
      }
      notifyListeners();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

class MediaReaderApp extends StatefulWidget {
  const MediaReaderApp({super.key});

  @override
  State<MediaReaderApp> createState() => _MediaReaderAppState();
}

class _MediaReaderAppState extends State<MediaReaderApp> {
  final _player = PlayerController();

  @override
  void dispose() {
    _player.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Media',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kMediaBrand, primary: kMediaBrand)),
      home: MediaHomeScreen(albums: demoAlbums, player: _player),
    );
  }
}

/// 앨범 목록 + 아래에 떠 있는 미니 플레이어.
class MediaHomeScreen extends StatelessWidget {
  const MediaHomeScreen({super.key, required this.albums, required this.player});
  final List<Album> albums;
  final PlayerController player;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: MiniPlayerHost(
        player: player,
        child: SafeArea(
          bottom: false,
          child: CustomScrollView(
            slivers: [
              const SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.fromLTRB(20, 12, 20, 16),
                  child: Text('듣기', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 120),
                sliver: SliverGrid.count(
                  crossAxisCount: 2,
                  mainAxisSpacing: 18,
                  crossAxisSpacing: 14,
                  childAspectRatio: 0.78,
                  children: [
                    for (final a in albums)
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // 글자 크기를 키워도 넘치지 않게, 남는 높이 안에서 정사각형으로.
                          Expanded(
                            child: Align(
                              alignment: Alignment.topLeft,
                              child: AspectRatio(
                                aspectRatio: 1,
                                child: HeroCard(
                                  tag: 'album-${a.id}',
                                  radius: 16,
                                  onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => AlbumPage(album: a, player: player))),
                                  child: Semantics(label: '${a.title}, ${a.artist}', button: true, child: _Cover(album: a, size: 64)),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(a.title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700), maxLines: 1, overflow: TextOverflow.ellipsis),
                          Text(a.artist, style: const TextStyle(fontSize: 13, color: Color(0xFF8B95A1)), maxLines: 1),
                        ],
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Cover extends StatelessWidget {
  const _Cover({required this.album, required this.size});
  final Album album;
  final double size;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(gradient: LinearGradient(colors: album.colors, begin: Alignment.topLeft, end: Alignment.bottomRight)),
      child: Center(child: ExcludeSemantics(child: Text(album.emoji, style: TextStyle(fontSize: size)))),
    );
  }
}

/// 앨범 화면: 카드가 날아와 헤더가 된다.
class AlbumPage extends StatelessWidget {
  const AlbumPage({super.key, required this.album, required this.player});
  final Album album;
  final PlayerController player;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: MiniPlayerHost(
        player: player,
        child: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(
              child: Stack(
                children: [
                  AspectRatio(aspectRatio: 1.1, child: HeroSurface(tag: 'album-${album.id}', radius: 0, child: _Cover(album: album, size: 120))),
                  Positioned(
                    top: MediaQuery.paddingOf(context).top + 4,
                    left: 4,
                    child: const BackButton(color: Colors.white),
                  ),
                ],
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(album.title, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 2),
                    Text(album.artist, style: const TextStyle(fontSize: 15, color: Color(0xFF8B95A1))),
                  ],
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.only(bottom: 120),
              sliver: ListenableBuilder(
                listenable: player,
                builder: (context, _) => SliverList.list(
                  children: [
                    for (var i = 0; i < album.tracks.length; i++)
                      _TrackRow(
                        index: i,
                        track: album.tracks[i],
                        current: player.album?.id == album.id && player.track == album.tracks[i],
                        onTap: () {
                          HapticFeedback.selectionClick();
                          player.play(album, i);
                        },
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TrackRow extends StatelessWidget {
  const _TrackRow({required this.index, required this.track, required this.current, required this.onTap});
  final int index;
  final Track track;
  final bool current;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      selected: current,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          child: Row(
            children: [
              SizedBox(
                width: 28,
                child: current
                    ? const Icon(Icons.graphic_eq_rounded, color: kMediaBrand, size: 20)
                    : Text('${index + 1}', style: const TextStyle(fontSize: 15, color: Color(0xFF8B95A1))),
              ),
              Expanded(
                child: Text(
                  track.title,
                  style: TextStyle(fontSize: 16, fontWeight: current ? FontWeight.w700 : FontWeight.w500, color: current ? kMediaBrand : null),
                ),
              ),
              Text(mmss(track.seconds), style: const TextStyle(fontSize: 14, color: Color(0xFF8B95A1))),
            ],
          ),
        ),
      ),
    );
  }
}

/// 자식 위에 미니 플레이어를 띄운다. 처음 재생되면 아래에서 Fluid 스프링으로 떠오른다.
class MiniPlayerHost extends StatefulWidget {
  const MiniPlayerHost({super.key, required this.player, required this.child});
  final PlayerController player;
  final Widget child;

  @override
  State<MiniPlayerHost> createState() => _MiniPlayerHostState();
}

class _MiniPlayerHostState extends State<MiniPlayerHost> with SingleTickerProviderStateMixin {
  late final AnimationController _rise = AnimationController.unbounded(vsync: this, value: widget.player.album == null ? 0 : 1);

  @override
  void initState() {
    super.initState();
    widget.player.addListener(_onPlayer);
  }

  @override
  void dispose() {
    widget.player.removeListener(_onPlayer);
    _rise.dispose();
    super.dispose();
  }

  void _onPlayer() {
    final target = widget.player.album == null ? 0.0 : 1.0;
    if (_rise.value == target || _rise.isAnimating) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _rise.value = target;
    } else {
      _rise.animateWith(SpringSimulation(_fluid, _rise.value, target, 0));
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.paddingOf(context).bottom;
    return Stack(
      children: [
        widget.child,
        Positioned(
          left: 12,
          right: 12,
          bottom: bottom + 12,
          child: AnimatedBuilder(
            animation: _rise,
            builder: (context, child) => _rise.value <= 0.001
                ? const SizedBox.shrink()
                : Transform.translate(offset: Offset(0, (1 - _rise.value) * 120), child: child),
            child: ContainerTransform(
              closedRadius: 16,
              closedElevation: 6,
              closedColor: Colors.white,
              openColor: Colors.white,
              tappable: false,
              closedBuilder: (context, open) => _MiniBar(player: widget.player, onOpen: open),
              openBuilder: (context, close) => FullPlayer(player: widget.player, onClose: close),
            ),
          ),
        ),
      ],
    );
  }
}

class _MiniBar extends StatelessWidget {
  const _MiniBar({required this.player, required this.onOpen});
  final PlayerController player;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: player,
      builder: (context, _) {
        final a = player.album;
        final t = player.track;
        if (a == null || t == null) return const SizedBox(height: 64);
        // 전환 중에는 Material 바깥에서 그려지므로 직접 감싼다 (InkWell·IconButton 용).
        return Material(
          type: MaterialType.transparency,
          child: SizedBox(
          height: 64,
          child: Stack(
            children: [
              Row(
                children: [
                  Expanded(
                    child: Semantics(
                      button: true,
                      label: '${t.title}, ${a.artist}. 전체 플레이어 열기',
                      excludeSemantics: true,
                      child: InkWell(
                        onTap: onOpen,
                        child: Row(
                          children: [
                            const SizedBox(width: 8),
                            ClipRRect(borderRadius: BorderRadius.circular(10), child: SizedBox(width: 48, height: 48, child: _Cover(album: a, size: 24))),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(t.title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700), maxLines: 1, overflow: TextOverflow.ellipsis),
                                  Text(a.artist, style: const TextStyle(fontSize: 13, color: Color(0xFF8B95A1)), maxLines: 1),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: player.playing ? '일시정지' : '재생',
                    onPressed: player.toggle,
                    icon: Icon(player.playing ? Icons.pause_rounded : Icons.play_arrow_rounded, size: 30),
                  ),
                  const SizedBox(width: 4),
                ],
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                child: LinearProgressIndicator(
                  value: player.position / t.seconds,
                  minHeight: 2,
                  color: kMediaBrand,
                  backgroundColor: const Color(0x11000000),
                ),
              ),
            ],
          ),
        ),
        );
      },
    );
  }
}

/// 전체 플레이어. 미니 바가 그대로 커져서 이 화면이 된다.
class FullPlayer extends StatelessWidget {
  const FullPlayer({super.key, required this.player, required this.onClose});
  final PlayerController player;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: ListenableBuilder(
          listenable: player,
          builder: (context, _) {
            final a = player.album;
            final t = player.track;
            if (a == null || t == null) return const SizedBox.shrink();
            return Padding(
              padding: const EdgeInsets.fromLTRB(24, 4, 24, 24),
              child: Column(
                children: [
                  Align(
                    alignment: Alignment.centerLeft,
                    child: IconButton(
                      tooltip: '플레이어 닫기',
                      onPressed: onClose,
                      icon: const Icon(Icons.keyboard_arrow_down_rounded, size: 32),
                    ),
                  ),
                  const SizedBox(height: 12),
                  AspectRatio(
                    aspectRatio: 1,
                    child: ClipRRect(borderRadius: BorderRadius.circular(24), child: _Cover(album: a, size: 120)),
                  ),
                  const SizedBox(height: 28),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(t.title, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                        Text('${a.artist} · ${a.title}', style: const TextStyle(fontSize: 15, color: Color(0xFF8B95A1))),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  HapticSlider(
                    value: (player.position / 10).round() * 10.0,
                    min: 0,
                    max: (t.seconds / 10).floor() * 10.0,
                    step: 10,
                    color: kMediaBrand,
                    format: mmss,
                    semanticLabel: '재생 위치',
                    onChanged: player.seek,
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(mmss(player.position), style: const TextStyle(fontSize: 13, color: Color(0xFF8B95A1))),
                      Text('-${mmss(t.seconds - player.position)}', style: const TextStyle(fontSize: 13, color: Color(0xFF8B95A1))),
                    ],
                  ),
                  const Spacer(),
                  IconButton.filled(
                    tooltip: player.playing ? '일시정지' : '재생',
                    style: IconButton.styleFrom(backgroundColor: kMediaBrand, fixedSize: const Size(76, 76)),
                    onPressed: player.toggle,
                    icon: Icon(player.playing ? Icons.pause_rounded : Icons.play_arrow_rounded, size: 40, color: Colors.white),
                  ),
                  const Spacer(),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

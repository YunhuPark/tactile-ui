// Tactile Starter Kit · Media & Editorial Reader
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (오디오·내비게이션 라이브러리 없음)
// 조립: Hero Card(앨범 카드 → 앨범 화면) + 떠오르는 미니 플레이어 바
//       + Container Transform(미니 플레이어 → 전체 플레이어) + Haptic Slider(10초 눈금 탐색)
// 페르소나: Fluid & Editorial (180/24) — 미니 플레이어가 부드럽게 떠오른다.
//
// 사용법: npx tactile-ui add media-reader  (구성 템플릿 3개가 함께 복사된다)
//   const player = usePlayer();   // 실제 앱에서는 expo-audio 등 오디오 엔진 상태로 바꿔 끼운다
//   <MediaHomeScreen albums={albums} player={player} />
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ContainerTransform } from "./ContainerTransform";
import { HapticSlider } from "./HapticSlider";
import { HeroCard } from "./HeroCard";

export const MEDIA_BRAND = "#7C5CFF";
const FLUID = { stiffness: 180, damping: 24 };

export type Track = { title: string; seconds: number };
export type Album = { id: string; title: string; artist: string; emoji: string; color: string; tracks: Track[] };

export const demoAlbums: Album[] = [
  { id: "dawn", title: "새벽 산책", artist: "Tactile Trio", emoji: "🌅", color: "#FF8F80", tracks: [{ title: "첫 버스", seconds: 184 }, { title: "젖은 보도블록", seconds: 212 }, { title: "편의점 불빛", seconds: 167 }, { title: "해가 뜨기 전", seconds: 240 }] },
  { id: "city", title: "도시의 밤", artist: "Night Shift", emoji: "🌃", color: "#5B54E0", tracks: [{ title: "막차", seconds: 198 }, { title: "네온", seconds: 205 }, { title: "창문 너머", seconds: 231 }] },
  { id: "forest", title: "숲의 오후", artist: "초록 소리", emoji: "🌲", color: "#11A66E", tracks: [{ title: "나뭇잎 사이", seconds: 176 }, { title: "작은 개울", seconds: 189 }, { title: "바람이 지나간 자리", seconds: 226 }] },
  { id: "sea", title: "바다 편지", artist: "Blue Note Club", emoji: "🌊", color: "#0096C7", tracks: [{ title: "파도 소리", seconds: 201 }, { title: "모래 위 발자국", seconds: 187 }] },
];

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export type Player = {
  album: Album | null;
  index: number;
  track: Track | null;
  position: number;
  playing: boolean;
  play: (album: Album, index: number) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
};

/** 데모 플레이어: 1초마다 위치가 흐르고, 곡이 끝나면 다음 곡으로. */
export function usePlayer(tickMs = 1000): Player {
  const [album, setAlbum] = useState<Album | null>(null);
  const [index, setIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const live = useRef({ album, index });
  live.current = { album, index };

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setPosition((p) => {
        const { album: a, index: i } = live.current;
        if (!a) return p;
        const len = a.tracks[i].seconds;
        if (p + 1 < len) return p + 1;
        if (i + 1 < a.tracks.length) {
          setIndex(i + 1);
          return 0;
        }
        setPlaying(false);
        return len;
      });
    }, tickMs);
    return () => clearInterval(id);
  }, [playing, tickMs]);

  const play = useCallback((a: Album, i: number) => {
    setAlbum(a);
    setIndex(i);
    setPosition(0);
    setPlaying(true);
  }, []);
  const toggle = useCallback(() => {
    if (!live.current.album) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPlaying((p) => !p);
  }, []);
  const seek = useCallback((s: number) => {
    const { album: a, index: i } = live.current;
    if (!a) return;
    setPosition(Math.min(Math.max(s, 0), a.tracks[i].seconds));
  }, []);

  return { album, index, track: album ? album.tracks[index] : null, position, playing, play, toggle, seek };
}

function Cover({ album, size }: { album: Album; size: number }) {
  return (
    <View style={[styles.fill, styles.center, { backgroundColor: album.color }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Text style={{ fontSize: size }}>{album.emoji}</Text>
    </View>
  );
}

export function MediaHomeScreen({ albums, player, topInset = 0 }: { albums: Album[]; player: Player; topInset?: number }) {
  return (
    <View style={[styles.fill, styles.white]}>
      <ScrollView contentContainerStyle={{ paddingTop: topInset, paddingBottom: 120 }}>
        <Text style={styles.h1} accessibilityRole="header">
          듣기
        </Text>
        <View style={styles.grid}>
          {albums.map((a) => (
            <View key={a.id} style={styles.cell}>
              <HeroCard
                radius={16}
                backgroundColor={a.color}
                style={styles.square}
                accessibilityLabel={`${a.title}, ${a.artist}`}
                renderDetail={({ close }) => <AlbumPage album={a} player={player} onBack={close} topInset={topInset} />}
              >
                <Cover album={a} size={64} />
              </HeroCard>
              <Text style={styles.albumTitle} numberOfLines={1}>
                {a.title}
              </Text>
              <Text style={styles.muted} numberOfLines={1}>
                {a.artist}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <MiniPlayer player={player} />
    </View>
  );
}

/** 앨범 화면: 카드가 그 자리에서 커져 헤더가 된다 */
export function AlbumPage({ album, player, onBack, topInset = 0 }: { album: Album; player: Player; onBack: () => void; topInset?: number }) {
  return (
    <View style={[styles.fill, styles.white]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.albumHero}>
          <Cover album={album} size={120} />
          <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onBack} hitSlop={12} style={[styles.back, { top: topInset + 4 }]}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        </View>
        <View style={styles.albumInfo}>
          <Text style={styles.albumH} accessibilityRole="header">
            {album.title}
          </Text>
          <Text style={styles.muted}>{album.artist}</Text>
        </View>
        {album.tracks.map((t, i) => {
          const current = player.album?.id === album.id && player.index === i;
          return (
            <Pressable
              key={t.title}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}번, ${t.title}, ${mmss(t.seconds)}`}
              accessibilityState={{ selected: current }}
              onPress={() => {
                Haptics.selectionAsync();
                player.play(album, i);
              }}
              style={({ pressed }) => [styles.track, pressed && styles.pressed]}
            >
              <Text style={[styles.trackNo, current && { color: MEDIA_BRAND }]}>{current ? "♪" : i + 1}</Text>
              <Text style={[styles.trackTitle, current && styles.trackOn]}>{t.title}</Text>
              <Text style={styles.muted}>{mmss(t.seconds)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <MiniPlayer player={player} />
    </View>
  );
}

/** 아래에 떠 있는 미니 플레이어. 처음 재생되면 Fluid 스프링으로 떠오르고, 누르면 그대로 전체 플레이어가 된다. */
export function MiniPlayer({ player }: { player: Player }) {
  const rise = useRef(new Animated.Value(player.album ? 1 : 0)).current;
  const shown = player.album != null;
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) rise.setValue(shown ? 1 : 0);
      else Animated.spring(rise, { toValue: shown ? 1 : 0, ...FLUID, mass: 1, useNativeDriver: true }).start();
    });
  }, [shown, rise]);
  if (!shown) return null;
  return (
    <Animated.View style={[styles.mini, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) }] }]}>
      <ContainerTransform
        closedRadius={16}
        closedColor="#fff"
        openColor="#fff"
        style={styles.miniShadow}
        renderClosed={(open) => <MiniBar player={player} onOpen={open} />}
        renderOpen={(close) => <FullPlayer player={player} onClose={close} />}
      />
    </Animated.View>
  );
}

function MiniBar({ player, onOpen }: { player: Player; onOpen: () => void }) {
  const a = player.album;
  const t = player.track;
  if (!a || !t) return <View style={{ height: 64 }} />;
  return (
    <View style={styles.miniBar}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t.title}, ${a.artist}. 전체 플레이어 열기`} onPress={onOpen} style={styles.miniMain}>
        <View style={styles.miniCover}>
          <Cover album={a} size={24} />
        </View>
        <View style={styles.fill}>
          <Text style={styles.miniTitle} numberOfLines={1}>
            {t.title}
          </Text>
          <Text style={styles.muted} numberOfLines={1}>
            {a.artist}
          </Text>
        </View>
      </Pressable>
      <PlayButton player={player} size={44} />
      <View style={styles.progressTrack}>
        <View style={[styles.progress, { width: `${(player.position / t.seconds) * 100}%` }]} />
      </View>
    </View>
  );
}

function PlayButton({ player, size, filled = false }: { player: Player; size: number; filled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={player.playing ? "일시정지" : "재생"}
      onPress={player.toggle}
      hitSlop={8}
      style={({ pressed }) => [styles.center, { width: size, height: size, borderRadius: size / 2 }, filled && { backgroundColor: MEDIA_BRAND }, { transform: [{ scale: pressed ? 0.92 : 1 }] }]}
    >
      <Text style={{ fontSize: size * 0.42, color: filled ? "#fff" : "#191F28", fontWeight: "800" }}>{player.playing ? "❚❚" : "▶"}</Text>
    </Pressable>
  );
}

/** 전체 플레이어: 10초 눈금 탐색 슬라이더(HapticSlider) */
export function FullPlayer({ player, onClose }: { player: Player; onClose: () => void }) {
  const a = player.album;
  const t = player.track;
  if (!a || !t) return null;
  return (
    <View style={[styles.fill, styles.white, styles.full]}>
      <Pressable accessibilityRole="button" accessibilityLabel="플레이어 닫기" onPress={onClose} hitSlop={12} style={styles.closeBtn}>
        <Text style={styles.closeText}>⌄</Text>
      </Pressable>
      <View style={styles.bigCover}>
        <Cover album={a} size={120} />
      </View>
      <Text style={styles.fullTitle} accessibilityRole="header">
        {t.title}
      </Text>
      <Text style={styles.muted}>
        {a.artist} · {a.title}
      </Text>
      <View style={{ height: 20 }} />
      <HapticSlider
        value={Math.round(player.position / 10) * 10}
        min={0}
        max={Math.floor(t.seconds / 10) * 10}
        step={10}
        color={MEDIA_BRAND}
        format={mmss}
        accessibilityLabel="재생 위치"
        onValueChange={player.seek}
      />
      <View style={styles.times}>
        <Text style={styles.muted}>{mmss(player.position)}</Text>
        <Text style={styles.muted}>-{mmss(t.seconds - player.position)}</Text>
      </View>
      <View style={[styles.fill, styles.center]}>
        <PlayButton player={player} size={76} filled />
      </View>
    </View>
  );
}

/** 데모 앱 */
export function MediaReaderApp({ topInset = 0 }: { topInset?: number }): ReactNode {
  const player = usePlayer();
  return <MediaHomeScreen albums={demoAlbums} player={player} topInset={topInset} />;
}

const styles = StyleSheet.create({
  albumH: { color: "#191F28", fontSize: 26, fontWeight: "800" },
  albumHero: { aspectRatio: 1.1 },
  albumInfo: { paddingBottom: 8, paddingHorizontal: 20, paddingTop: 18 },
  albumTitle: { color: "#191F28", fontSize: 15, fontWeight: "700", marginTop: 8 },
  back: { alignItems: "center", height: 44, justifyContent: "center", left: 4, position: "absolute", width: 44 },
  backText: { color: "#fff", fontSize: 32 },
  bigCover: { aspectRatio: 1, borderRadius: 24, marginBottom: 20, overflow: "hidden" },
  cell: { width: "47%" },
  center: { alignItems: "center", justifyContent: "center" },
  closeBtn: { height: 44, justifyContent: "center", width: 44 },
  closeText: { color: "#191F28", fontSize: 32 },
  fill: { flex: 1 },
  full: { paddingBottom: 24, paddingHorizontal: 24, paddingTop: 48 },
  fullTitle: { color: "#191F28", fontSize: 24, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 18, justifyContent: "space-between", paddingHorizontal: 20 },
  h1: { color: "#191F28", fontSize: 28, fontWeight: "800", paddingBottom: 16, paddingHorizontal: 20, paddingTop: 12 },
  mini: { bottom: 24, left: 12, position: "absolute", right: 12 },
  miniBar: { alignItems: "center", flexDirection: "row", height: 64, paddingHorizontal: 8 },
  miniCover: { borderRadius: 10, height: 48, overflow: "hidden", width: 48 },
  miniMain: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12 },
  miniShadow: { elevation: 6, shadowColor: "#000", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.14, shadowRadius: 16 },
  miniTitle: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  muted: { color: "#8B95A1", fontSize: 13 },
  pressed: { backgroundColor: "#F9FAFB" },
  progress: { backgroundColor: MEDIA_BRAND, height: 2 },
  progressTrack: { backgroundColor: "rgba(0,0,0,0.07)", bottom: 0, height: 2, left: 0, position: "absolute", right: 0 },
  square: { aspectRatio: 1 },
  times: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  track: { alignItems: "center", flexDirection: "row", gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
  trackNo: { color: "#8B95A1", fontSize: 15, width: 24 },
  trackOn: { color: MEDIA_BRAND, fontWeight: "700" },
  trackTitle: { color: "#191F28", flex: 1, fontSize: 16, fontWeight: "500" },
  white: { backgroundColor: "#fff" },
});

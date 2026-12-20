"use client";

import type { ComponentType, ReactNode } from "react";
import { FRAMES } from "@/lib/frames";
import { HomesMap, PlacesMap, RideMap, TrailMap, TransitMap, TripMap } from "@/components/frames/map";
import { MusicHome, MusicProvider, PlayerOverlay } from "@/components/frames/music";
import { AiChat, ChatRoom, ClubFinder, DatingDeck, JobsDeck, MarketChat, SchoolNotes, SurveyFlow } from "@/components/frames/talk";
import { BeautyTry, FashionLook, GiftCard, GroceryList, OrderMenu, RoomTags, ShopDetail, Waitlist } from "@/components/frames/shop";
import { BabyLog, CareJournal, CookSteps, DietLog, GolfDial, HealthRings, PetHome, PillCheck, SleepBreath, WorkoutTimer } from "@/components/frames/body";
import { DonateTap, DrawPad, GameReward, LessonQuiz, MatchLive, PianoPractice, TarotPick } from "@/components/frames/play";
import { BookingFlow, CalendarDay, ClockInOut, DiaryMood, TodoList, WeatherSky } from "@/components/frames/time";
import { ScanCamera } from "@/components/frames/scan";
import { BookShelf, FandomLive, NewsCards, PhotoEditor, SeatPicker, ToonViewer, VideoHome } from "@/components/frames/media";

/** 화면 틀 이름 → 첫 탭 화면(그리고 탭을 넘어 남는 겉싸개) */
type Entry = { screen: ComponentType<{ id: string }>; wrap?: ComponentType<{ children: ReactNode }> };

const REGISTRY: Record<string, Entry> = {
  places: { screen: PlacesMap },
  homes: { screen: HomesMap },
  trip: { screen: TripMap },
  ride: { screen: RideMap },
  transit: { screen: TransitMap },
  trail: { screen: TrailMap },
  chat: { screen: ChatRoom },
  ai: { screen: AiChat },
  market: { screen: MarketChat },
  club: { screen: ClubFinder },
  dating: { screen: DatingDeck },
  survey: { screen: SurveyFlow },
  jobs: { screen: JobsDeck },
  school: { screen: SchoolNotes },
  shop: { screen: ShopDetail },
  grocery: { screen: GroceryList },
  order: { screen: OrderMenu },
  gift: { screen: GiftCard },
  waitlist: { screen: Waitlist },
  fashion: { screen: FashionLook },
  beauty: { screen: BeautyTry },
  hotspot: { screen: RoomTags },
  health: { screen: HealthRings },
  diet: { screen: DietLog },
  pills: { screen: PillCheck },
  workout: { screen: WorkoutTimer },
  golf: { screen: GolfDial },
  sleep: { screen: SleepBreath },
  cooking: { screen: CookSteps },
  baby: { screen: BabyLog },
  care: { screen: CareJournal },
  pet: { screen: PetHome },
  game: { screen: GameReward },
  match: { screen: MatchLive },
  piano: { screen: PianoPractice },
  tarot: { screen: TarotPick },
  lesson: { screen: LessonQuiz },
  donate: { screen: DonateTap },
  draw: { screen: DrawPad },
  calendar: { screen: CalendarDay },
  booking: { screen: BookingFlow },
  clock: { screen: ClockInOut },
  todo: { screen: TodoList },
  diary: { screen: DiaryMood },
  weather: { screen: WeatherSky },
  scan: { screen: ScanCamera },
  video: { screen: VideoHome },
  toon: { screen: ToonViewer },
  book: { screen: BookShelf },
  news: { screen: NewsCards },
  photo: { screen: PhotoEditor },
  fandom: { screen: FandomLive },
  seats: { screen: SeatPicker },
  music: {
    screen: () => <MusicHome />,
    wrap: ({ children }) => (
      <MusicProvider>
        {children}
        <PlayerOverlay navHeight={84} />
      </MusicProvider>
    ),
  },
};

/** 이 분야에 만들어 둔 화면 틀이 있으면 돌려준다 */
export function frameOf(id?: string | null) {
  if (!id) return null;
  const f = FRAMES[id];
  const e = f && REGISTRY[f.kind];
  return e ? { ...f, ...e } : null;
}

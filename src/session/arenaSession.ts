import { FIRST_MAP, mapAfter } from '../arena/maps';
import { BOT_ROSTER } from '../bots/botSquad';
import { botReactionTo, EMOTES } from '../emotes/emotes';
import type { Contestant, MatchEvent } from '../match/match';
import type { ContestantSnapshot, SessionEvent, WorldSnapshot } from '../net/protocol';
import { FIXED_TIMESTEP_SECONDS } from '../shared/simulationClock';
import type { DriveControls } from '../vehicles/driveControls';
import type { VehicleKind } from '../vehicles/vehicleCatalog';
import type { ArenaMap } from '../arena/arenaMap';
import type { PlayerSeat, Round } from './round';
import { coinsAfter, startRound } from './round';

/** The most vehicles an arena holds. Bots fill whatever seats the humans leave empty. */
export const ARENA_CAPACITY = 8;
export const INTERMISSION_SECONDS = 8;

export interface SessionOptions {
  readonly withBots: boolean;
  readonly random: () => number;
}

/**
 * Round after round of play for a changing set of human players. This is the whole game with no
 * screen and no network attached: it runs in the browser for solo play and on the server online.
 */
export class ArenaSession {
  private readonly players = new Map<string, PlayerSeat>();
  private round: Round;
  private intermissionSecondsLeft: number | null = null;
  private events: SessionEvent[] = [];

  constructor(private readonly options: SessionOptions) {
    this.round = this.beginRound(FIRST_MAP, 1, new Map());
  }

  get playerCount(): number {
    return this.players.size;
  }

  hasPlayer(id: string): boolean {
    return this.players.has(id);
  }

  /** Seats a human, who can then buy a vehicle. They join the round already in progress. */
  addPlayer(seat: PlayerSeat): void {
    this.players.set(seat.id, seat);
    this.round.match.addContestant({ ...seat, isBot: false, coins: 0 });
    this.events.push({ type: 'joined', name: seat.name });
  }

  removePlayer(id: string): void {
    const seat = this.players.get(id);
    if (!seat) return;
    this.players.delete(id);
    this.round.match.removeContestant(id);
    this.events.push({ type: 'left', name: seat.name });
  }

  /** Buys a vehicle for a player and drops them in. Returns whether it happened. */
  spawn(playerId: string, kind: VehicleKind): boolean {
    return this.players.has(playerId) && this.round.match.spawn(playerId, kind);
  }

  /** Flashes a sticker above a player's vehicle, if they have one. */
  emote(playerId: string, emoteIndex: number): void {
    const { match } = this.round;
    if (!this.players.has(playerId) || !EMOTES[emoteIndex]) return;
    if (!match.contestant(playerId).rig) return;
    this.events.push({ type: 'emote', contestantId: playerId, emoteIndex });
  }

  /** Advances the session by one fixed timestep. */
  step(controlsFor: (playerId: string) => DriveControls): void {
    if (this.intermissionSecondsLeft !== null) {
      this.countDownIntermission();
      return;
    }

    const { match, bots } = this.round;
    bots.think();
    match.step((id) => (this.players.has(id) ? controlsFor(id) : bots.controlsFor(id)));
    for (const event of match.drainEvents()) {
      this.events.push(event);
      this.letBotsReact(event);
      if (event.type === 'roundOver') this.intermissionSecondsLeft = INTERMISSION_SECONDS;
    }
  }

  /** Returns everything that happened since the last call. */
  drainEvents(): SessionEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  snapshot(): WorldSnapshot {
    const { match, number } = this.round;
    return {
      mapId: match.map.id,
      roundNumber: number,
      secondsRemaining: rounded(match.secondsRemaining),
      intermission:
        this.intermissionSecondsLeft === null
          ? null
          : {
              secondsLeft: rounded(this.intermissionSecondsLeft),
              nextMapId: mapAfter(match.map).id,
            },
      contestants: match.contestants.map(contestantSnapshot),
      pickupsAvailable: match.pickups.map((pickup) => pickup.isAvailable),
    };
  }

  private beginRound(map: ArenaMap, number: number, coinsById: ReadonlyMap<string, number>): Round {
    const emptySeats = Math.max(0, ARENA_CAPACITY - this.players.size);
    const round = startRound(
      map,
      number,
      {
        players: [...this.players.values()],
        bots: this.options.withBots ? BOT_ROSTER.slice(0, emptySeats) : [],
        coinsById,
      },
      this.options.random,
    );
    this.events.push({ type: 'roundStarted', number, mapId: map.id, boss: round.boss });
    return round;
  }

  private countDownIntermission(): void {
    if (this.intermissionSecondsLeft === null) return;
    this.intermissionSecondsLeft -= FIXED_TIMESTEP_SECONDS;
    if (this.intermissionSecondsLeft > 0) return;

    this.intermissionSecondsLeft = null;
    const finished = this.round;
    this.round = this.beginRound(
      mapAfter(finished.match.map),
      finished.number + 1,
      coinsAfter(finished),
    );
  }

  private letBotsReact(event: MatchEvent): void {
    const { match } = this.round;
    const isBot = (id: string): boolean => match.hasContestant(id) && match.contestant(id).isBot;
    const reaction = botReactionTo(event, isBot, this.options.random);
    if (!reaction) return;
    this.events.push({
      type: 'emote',
      contestantId: reaction.contestantId,
      emoteIndex: EMOTES.indexOf(reaction.emote),
    });
  }
}

function contestantSnapshot(contestant: Contestant): ContestantSnapshot {
  const { rig } = contestant;
  return {
    id: contestant.id,
    name: contestant.name,
    isBot: contestant.isBot,
    coins: contestant.coins,
    score: rounded(contestant.score),
    streak: contestant.streak,
    nitro: rounded(contestant.nitro),
    isBoosting: contestant.isBoosting,
    effects: [...contestant.effects].map(([kind, secondsLeft]) => ({
      kind,
      secondsLeft: rounded(secondsLeft),
    })),
    vehicle: rig && {
      kind: rig.spec.kind,
      position: [
        rounded(rig.body.position.x),
        rounded(rig.body.position.y),
        rounded(rig.body.position.z),
      ],
      quaternion: [
        precise(rig.body.quaternion.x),
        precise(rig.body.quaternion.y),
        precise(rig.body.quaternion.z),
        precise(rig.body.quaternion.w),
      ],
      forwardSpeed: rounded(rig.forwardSpeed()),
      health: rounded(contestant.health),
    },
  };
}

/** Two decimal places: a centimetre is plenty, and it keeps network messages small. */
function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

function precise(value: number): number {
  return Math.round(value * 10000) / 10000;
}

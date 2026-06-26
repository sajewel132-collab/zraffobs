/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'operator' | 'viewer';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
}

export interface TournamentSettings {
  title: string;
  sponsor: string;
  logo: string; // Base64 or URL
  sponsorLogo: string; // Base64 or URL
  themeColor: string; // Hex color
  obsTheme: 'premium' | 'transparent';
  knockoutGenerated: boolean;
}

export interface Team {
  id: string;
  teamName: string;
  logo: string; // Base64 resized image
  manager: string;
  country: string;
  createdAt: number;
}

export interface Group {
  id: string; // 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
  groupName: string;
  slot1: string | null; // Team ID
  slot2: string | null; // Team ID
}

export interface GoalEvent {
  scorer: string;
  minute: number;
  teamId: string;
}

export interface CardEvent {
  player: string;
  minute: number;
  type: 'yellow' | 'red';
  teamId: string;
}

export interface Fixture {
  id: string;
  matchNumber: number;
  teamHomeId: string | null; // null if TBD
  teamAwayId: string | null; // null if TBD
  teamHomePlaceholder?: string; // e.g. "Winner QF1" or "A1"
  teamAwayPlaceholder?: string; // e.g. "Runner-up QF2"
  group: string; // "A"-"H" or "Quarterfinal" or "Semifinal" or "Final"
  stage: 'group' | 'quarter' | 'semi' | 'final';
  date: string;
  time: string;
  status: 'scheduled' | 'live' | 'finished';
  winnerId: string | null;
  scoreHome: number;
  scoreAway: number;
  penaltiesHome?: number;
  penaltiesAway?: number;
  isExtraTime?: boolean;
  timerMinutes: number;
  timerSeconds: number;
  timerRunning: boolean;
  timerLastUpdated?: number; // timestamp
  goals: GoalEvent[];
  cards: CardEvent[];
}

export interface GroupStanding {
  teamId: string;
  teamName: string;
  logo: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  writeBatch
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { db, auth } from './config';
import {
  UserProfile,
  TournamentSettings,
  Team,
  Group,
  Fixture,
  UserRole,
  GoalEvent,
  CardEvent,
  GroupStanding
} from '../types';

// ==========================================
// 1. AUTHENTICATION & USER PROFILE SERVICES
// ==========================================

export async function registerUser(email: string, pass: string, role: UserRole = 'admin'): Promise<UserProfile> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  const user = userCredential.user;
  
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email || email,
    role: role
  };
  
  await setDoc(doc(db, 'users', user.uid), profile);
  return profile;
}

export async function loginUser(email: string, pass: string): Promise<UserProfile> {
  const userCredential = await signInWithEmailAndPassword(auth, email, pass);
  const user = userCredential.user;
  
  // Try to retrieve existing profile
  const docRef = doc(db, 'users', user.uid);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  } else {
    // Fallback: create profile if missing
    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || email,
      role: 'admin' // default for preview
    };
    await setDoc(docRef, profile);
    return profile;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export function subscribeToAuth(callback: (user: UserProfile | null) => void): () => void {
  return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }
    
    try {
      const docRef = doc(db, 'users', firebaseUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        callback(docSnap.data() as UserProfile);
      } else {
        const profile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          role: 'admin'
        };
        await setDoc(docRef, profile);
        callback(profile);
      }
    } catch (e) {
      console.error("Error fetching user profile:", e);
      callback({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        role: 'admin'
      });
    }
  });
}

// ==========================================
// 2. TOURNAMENT SETTINGS SERVICES
// ==========================================

const DEFAULT_SETTINGS: TournamentSettings = {
  title: "Champions Cup",
  sponsor: "AISTUDIO SPORTS NETWORK",
  logo: "",
  sponsorLogo: "",
  themeColor: "#00E5FF",
  obsTheme: "premium",
  knockoutGenerated: false
};

export async function getTournamentSettings(): Promise<TournamentSettings> {
  const docRef = doc(db, 'settings', 'tournament');
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data() as TournamentSettings;
  } else {
    await setDoc(docRef, DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
}

export function subscribeTournamentSettings(callback: (settings: TournamentSettings) => void): () => void {
  const docRef = doc(db, 'settings', 'tournament');
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as TournamentSettings);
    } else {
      setDoc(docRef, DEFAULT_SETTINGS).then(() => {
        callback(DEFAULT_SETTINGS);
      });
    }
  });
}

export async function updateTournamentSettings(settings: Partial<TournamentSettings>): Promise<void> {
  const docRef = doc(db, 'settings', 'tournament');
  await setDoc(docRef, settings, { merge: true });
}

// ==========================================
// 3. TEAM COLLECTION SERVICES
// ==========================================

export function subscribeTeams(callback: (teams: Team[]) => void): () => void {
  const q = query(collection(db, 'teams'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const teams: Team[] = [];
    snapshot.forEach((docSnap) => {
      teams.push(docSnap.data() as Team);
    });
    callback(teams);
  });
}

export async function createTeam(teamName: string, logo: string, manager: string, country: string): Promise<Team> {
  // Check max limit 16
  const teamsSnap = await getDocs(collection(db, 'teams'));
  if (teamsSnap.size >= 16) {
    throw new Error("Tournament is limited to a maximum of 16 teams.");
  }
  
  const id = doc(collection(db, 'teams')).id;
  const newTeam: Team = {
    id,
    teamName,
    logo,
    manager,
    country,
    createdAt: Date.now()
  };
  
  await setDoc(doc(db, 'teams', id), newTeam);
  return newTeam;
}

export async function updateTeam(id: string, teamData: Partial<Team>): Promise<void> {
  await updateDoc(doc(db, 'teams', id), teamData);
}

export async function deleteTeam(id: string): Promise<void> {
  // First, find and remove this team from any Group slot
  const groupsSnap = await getDocs(collection(db, 'groups'));
  const batch = writeBatch(db);
  
  let groupChanged = false;
  groupsSnap.forEach((groupDoc) => {
    const group = groupDoc.data() as Group;
    let updated = false;
    const updates: Partial<Group> = {};
    if (group.slot1 === id) {
      updates.slot1 = null;
      updated = true;
    }
    if (group.slot2 === id) {
      updates.slot2 = null;
      updated = true;
    }
    if (updated) {
      batch.update(doc(db, 'groups', group.id), updates);
      groupChanged = true;
    }
  });
  
  // Delete team
  batch.delete(doc(db, 'teams', id));
  await batch.commit();
  
  // If groups were changed, re-run fixture generator
  if (groupChanged) {
    await runFixtureGenerationLogic();
  }
}

// ==========================================
// 4. GROUP COLLECTION SERVICES
// ==========================================

const GROUP_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function subscribeGroups(callback: (groups: Group[]) => void): () => void {
  const q = collection(db, 'groups');
  return onSnapshot(q, (snapshot) => {
    const groups: Group[] = [];
    snapshot.forEach((docSnap) => {
      groups.push(docSnap.data() as Group);
    });
    // Sort groups A to H
    groups.sort((a, b) => a.id.localeCompare(b.id));
    
    // Seed groups if empty
    if (groups.length === 0) {
      seedGroups().then((seeded) => {
        callback(seeded);
      });
    } else {
      callback(groups);
    }
  });
}

async function seedGroups(): Promise<Group[]> {
  const seeded: Group[] = [];
  const batch = writeBatch(db);
  
  for (const name of GROUP_NAMES) {
    const group: Group = {
      id: name,
      groupName: `Group ${name}`,
      slot1: null,
      slot2: null
    };
    batch.set(doc(db, 'groups', name), group);
    seeded.push(group);
  }
  
  await batch.commit();
  return seeded;
}

export async function assignTeamToGroupSlot(groupId: string, slot: 1 | 2, teamId: string | null): Promise<void> {
  const groupRef = doc(db, 'groups', groupId);
  const groupSnap = await getDoc(groupRef);
  if (!groupSnap.exists()) return;
  
  const group = groupSnap.data() as Group;
  
  // Ensure the team is removed from any other group or slot to prevent duplicates
  if (teamId !== null) {
    const groupsSnap = await getDocs(collection(db, 'groups'));
    const batch = writeBatch(db);
    let updatedAny = false;
    
    groupsSnap.forEach((gDoc) => {
      const g = gDoc.data() as Group;
      let updated = false;
      const updates: Partial<Group> = {};
      
      if (g.id !== groupId) {
        if (g.slot1 === teamId) {
          updates.slot1 = null;
          updated = true;
        }
        if (g.slot2 === teamId) {
          updates.slot2 = null;
          updated = true;
        }
      } else {
        // Same group, other slot
        if (slot === 1 && g.slot2 === teamId) {
          updates.slot2 = null;
          updated = true;
        }
        if (slot === 2 && g.slot1 === teamId) {
          updates.slot1 = null;
          updated = true;
        }
      }
      
      if (updated) {
        batch.update(doc(db, 'groups', g.id), updates);
        updatedAny = true;
      }
    });
    
    if (updatedAny) {
      await batch.commit();
    }
  }
  
  // Assign the new team to the slot
  if (slot === 1) {
    await updateDoc(groupRef, { slot1: teamId });
  } else {
    await updateDoc(groupRef, { slot2: teamId });
  }
  
  // Regenerate fixtures for these groups
  await runFixtureGenerationLogic();
}

// ==========================================
// 5. FIXTURE COLLECTION SERVICES & GENERATION
// ==========================================

export function subscribeFixtures(callback: (fixtures: Fixture[]) => void): () => void {
  const q = collection(db, 'fixtures');
  return onSnapshot(q, (snapshot) => {
    const fixtures: Fixture[] = [];
    snapshot.forEach((docSnap) => {
      fixtures.push(docSnap.data() as Fixture);
    });
    // Sort by matchNumber
    fixtures.sort((a, b) => a.matchNumber - b.matchNumber);
    callback(fixtures);
  });
}

export async function updateFixture(id: string, updates: Partial<Fixture>): Promise<void> {
  await updateDoc(doc(db, 'fixtures', id), updates);
}

export async function deleteFixture(id: string): Promise<void> {
  await deleteDoc(doc(db, 'fixtures', id));
}

// Automatically calculate/generate fixtures based on group slots
export async function runFixtureGenerationLogic(): Promise<void> {
  // Load groups
  const groupsSnap = await getDocs(collection(db, 'groups'));
  const groupsMap: Record<string, Group> = {};
  groupsSnap.forEach((docSnap) => {
    const g = docSnap.data() as Group;
    groupsMap[g.id] = g;
  });
  
  // Rule details
  // A1 vs B2 (Match 1)
  // A2 vs B1 (Match 2)
  // C1 vs D2 (Match 3)
  // C2 vs D1 (Match 4)
  // E1 vs F2 (Match 5)
  // E2 vs F1 (Match 6)
  // G1 vs H2 (Match 7)
  // G2 vs H1 (Match 8)
  const PAIRS = [
    { num: 1, gHome: 'A', slotHome: 1, gAway: 'B', slotAway: 2 },
    { num: 2, gHome: 'A', slotHome: 2, gAway: 'B', slotAway: 1 },
    { num: 3, gHome: 'C', slotHome: 1, gAway: 'D', slotAway: 2 },
    { num: 4, gHome: 'C', slotHome: 2, gAway: 'D', slotAway: 1 },
    { num: 5, gHome: 'E', slotHome: 1, gAway: 'F', slotAway: 2 },
    { num: 6, gHome: 'E', slotHome: 2, gAway: 'F', slotAway: 1 },
    { num: 7, gHome: 'G', slotHome: 1, gAway: 'H', slotAway: 2 },
    { num: 8, gHome: 'G', slotHome: 2, gAway: 'H', slotAway: 1 }
  ];
  
  const batch = writeBatch(db);
  
  for (const pair of PAIRS) {
    const id = `group-match-${pair.num}`;
    const groupHome = groupsMap[pair.gHome];
    const groupAway = groupsMap[pair.gAway];
    
    const teamHomeId = groupHome ? (pair.slotHome === 1 ? groupHome.slot1 : groupHome.slot2) : null;
    const teamAwayId = groupAway ? (pair.slotAway === 1 ? groupAway.slot1 : groupAway.slot2) : null;
    
    // Check if fixture already exists
    const docRef = doc(db, 'fixtures', id);
    const docSnap = await getDoc(docRef);
    
    const displayGroup = `${pair.gHome} vs ${pair.gAway}`;
    
    if (docSnap.exists()) {
      const existing = docSnap.data() as Fixture;
      // Only update if not live or finished, to prevent wiping score updates
      if (existing.status === 'scheduled') {
        batch.update(docRef, {
          teamHomeId,
          teamAwayId,
          teamHomePlaceholder: `${pair.gHome}${pair.slotHome}`,
          teamAwayPlaceholder: `${pair.gAway}${pair.slotAway}`,
          group: displayGroup
        });
      }
    } else {
      // Create new
      const newFixture: Fixture = {
        id,
        matchNumber: pair.num,
        teamHomeId,
        teamAwayId,
        teamHomePlaceholder: `${pair.gHome}${pair.slotHome}`,
        teamAwayPlaceholder: `${pair.gAway}${pair.slotAway}`,
        group: displayGroup,
        stage: 'group',
        date: new Date().toISOString().split('T')[0],
        time: "18:00",
        status: 'scheduled',
        winnerId: null,
        scoreHome: 0,
        scoreAway: 0,
        timerMinutes: 0,
        timerSeconds: 0,
        timerRunning: false,
        goals: [],
        cards: []
      };
      batch.set(docRef, newFixture);
    }
  }
  
  await batch.commit();
}

// Generate Knockout Stage (Quarterfinals, Semifinals, Final)
// Takes the standing winners and runners up from Group Stages and generates fixtures for them
export async function generateKnockoutStage(standings: Record<string, GroupStanding[]>): Promise<void> {
  const batch = writeBatch(db);
  
  // Quarterfinals (QF)
  // QF1: Winner A vs Runner-up B
  // QF2: Winner B vs Runner-up A
  // QF3: Winner C vs Runner-up D
  // QF4: Winner D vs Runner-up C
  // QF5: Winner E vs Runner-up F
  // QF6: Winner F vs Runner-up E
  // QF7: Winner G vs Runner-up H
  // QF8: Winner H vs Runner-up G
  // Wait, 8 groups, so 8 winners, 8 runners up = 16 teams.
  // Standard knockout after 8 groups is indeed round of 16 (8 matches) or quarterfinals (4 matches if only 4 groups, but since we have 8 groups, round of 16 has 8 matches, or we can jump to QFs directly by pairing Group A/B winners, etc.)
  // Let's do Quarterfinals by taking top 8 teams overall, or let's generate standard Quarterfinals by matching:
  // QF1: Winner A/B (e.g. Winner Group A vs Winner Group B, or Winner Group A vs Runner-up Group B)
  // Let's implement 4 Quarterfinals (from Groups A-H) or 8 Round of 16 matches.
  // To keep it clean and perfectly match "Knockout stage generator (Quarterfinals, Semifinals, Final)", let's map:
  // QF1: Winner Group A vs Runner-up Group B
  // QF2: Winner Group C vs Runner-up Group D
  // QF3: Winner Group E vs Runner-up Group F
  // QF4: Winner Group G vs Runner-up Group H
  // This utilizes all 8 groups perfectly and results in exactly 4 Quarterfinal matches!
  
  const QF_PAIRS = [
    { num: 9, key: 'QF1', gWin: 'A', gRun: 'B' },
    { num: 10, key: 'QF2', gWin: 'C', gRun: 'D' },
    { num: 11, key: 'QF3', gWin: 'E', gRun: 'F' },
    { num: 12, key: 'QF4', gWin: 'G', gRun: 'H' }
  ];
  
  for (const pair of QF_PAIRS) {
    const id = `knockout-match-${pair.num}`;
    
    // Get Winner of group 1 and Runner up of group 2
    const group1Standings = standings[pair.gWin] || [];
    const group2Standings = standings[pair.gRun] || [];
    
    const teamHomeId = group1Standings[0]?.teamId || null; // Winner Group 1
    const teamAwayId = group2Standings[1]?.teamId || null; // Runner Up Group 2
    
    const newFixture: Fixture = {
      id,
      matchNumber: pair.num,
      teamHomeId,
      teamAwayId,
      teamHomePlaceholder: `Winner Group ${pair.gWin}`,
      teamAwayPlaceholder: `Runner-up Group ${pair.gRun}`,
      group: `Quarterfinal ${pair.num - 8}`,
      stage: 'quarter',
      date: new Date().toISOString().split('T')[0],
      time: "20:00",
      status: 'scheduled',
      winnerId: null,
      scoreHome: 0,
      scoreAway: 0,
      timerMinutes: 0,
      timerSeconds: 0,
      timerRunning: false,
      goals: [],
      cards: []
    };
    batch.set(doc(db, 'fixtures', id), newFixture);
  }
  
  // Semifinals (SF)
  // SF1: Winner QF1 vs Winner QF2 (Match 13)
  // SF2: Winner QF3 vs Winner QF4 (Match 14)
  const SF_PAIRS = [
    { num: 13, key: 'SF1', qfHome: 'group-match-9', qfAway: 'group-match-10', pHome: 'Winner QF1', pAway: 'Winner QF2' },
    { num: 14, key: 'SF2', qfHome: 'group-match-11', qfAway: 'group-match-12', pHome: 'Winner QF3', pAway: 'Winner QF4' }
  ];
  
  for (const pair of SF_PAIRS) {
    const id = `knockout-match-${pair.num}`;
    
    const newFixture: Fixture = {
      id,
      matchNumber: pair.num,
      teamHomeId: null,
      teamAwayId: null,
      teamHomePlaceholder: pair.pHome,
      teamAwayPlaceholder: pair.pAway,
      group: `Semifinal ${pair.num - 12}`,
      stage: 'semi',
      date: new Date().toISOString().split('T')[0],
      time: "20:00",
      status: 'scheduled',
      winnerId: null,
      scoreHome: 0,
      scoreAway: 0,
      timerMinutes: 0,
      timerSeconds: 0,
      timerRunning: false,
      goals: [],
      cards: []
    };
    batch.set(doc(db, 'fixtures', id), newFixture);
  }
  
  // Final (Match 15)
  // Winner SF1 vs Winner SF2
  const finalId = `knockout-match-15`;
  const finalFixture: Fixture = {
    id: finalId,
    matchNumber: 15,
    teamHomeId: null,
    teamAwayId: null,
    teamHomePlaceholder: "Winner SF1",
    teamAwayPlaceholder: "Winner SF2",
    group: "Grand Final",
    stage: 'final',
    date: new Date().toISOString().split('T')[0],
    time: "21:00",
    status: 'scheduled',
    winnerId: null,
    scoreHome: 0,
    scoreAway: 0,
    timerMinutes: 0,
    timerSeconds: 0,
    timerRunning: false,
    goals: [],
    cards: []
  };
  batch.set(doc(db, 'fixtures', finalId), finalFixture);
  
  // Update Settings to flag that knockout is generated
  batch.update(doc(db, 'settings', 'tournament'), { knockoutGenerated: true });
  
  await batch.commit();
}

// Reset Tournament (Deletes all matches, resets groups, resets settings)
export async function resetTournamentData(): Promise<void> {
  const batch = writeBatch(db);
  
  // 1. Reset tournament settings
  batch.set(doc(db, 'settings', 'tournament'), DEFAULT_SETTINGS);
  
  // 2. Clear all teams
  const teamsSnap = await getDocs(collection(db, 'teams'));
  teamsSnap.forEach((tDoc) => {
    batch.delete(doc(db, 'teams', tDoc.id));
  });
  
  // 3. Reset groups
  for (const name of GROUP_NAMES) {
    const group: Group = {
      id: name,
      groupName: `Group ${name}`,
      slot1: null,
      slot2: null
    };
    batch.set(doc(db, 'groups', name), group);
  }
  
  // 4. Clear all fixtures
  const fixturesSnap = await getDocs(collection(db, 'fixtures'));
  fixturesSnap.forEach((fDoc) => {
    batch.delete(doc(db, 'fixtures', fDoc.id));
  });
  
  await batch.commit();
  await runFixtureGenerationLogic();
}

// Export entire database configuration as JSON
export async function exportTournamentJSON(): Promise<string> {
  const teamsSnap = await getDocs(collection(db, 'teams'));
  const groupsSnap = await getDocs(collection(db, 'groups'));
  const fixturesSnap = await getDocs(collection(db, 'fixtures'));
  const settingsSnap = await getDoc(doc(db, 'settings', 'tournament'));
  
  const teams: Team[] = [];
  teamsSnap.forEach((d) => teams.push(d.data() as Team));
  
  const groups: Group[] = [];
  groupsSnap.forEach((d) => groups.push(d.data() as Group));
  
  const fixtures: Fixture[] = [];
  fixturesSnap.forEach((d) => fixtures.push(d.data() as Fixture));
  
  const settings = settingsSnap.exists() ? settingsSnap.data() : DEFAULT_SETTINGS;
  
  const exportData = {
    version: "1.0",
    exportedAt: Date.now(),
    settings,
    teams,
    groups,
    fixtures
  };
  
  return JSON.stringify(exportData, null, 2);
}

// Import entire database configuration from JSON
export async function importTournamentJSON(jsonString: string): Promise<void> {
  const data = JSON.parse(jsonString);
  if (!data.settings || !Array.isArray(data.teams) || !Array.isArray(data.groups)) {
    throw new Error("Invalid import file format.");
  }
  
  const batch = writeBatch(db);
  
  // Import settings
  batch.set(doc(db, 'settings', 'tournament'), data.settings);
  
  // Clear and import teams
  const currentTeams = await getDocs(collection(db, 'teams'));
  currentTeams.forEach((d) => batch.delete(doc(db, 'teams', d.id)));
  for (const team of data.teams) {
    batch.set(doc(db, 'teams', team.id), team);
  }
  
  // Clear and import groups
  const currentGroups = await getDocs(collection(db, 'groups'));
  currentGroups.forEach((d) => batch.delete(doc(db, 'groups', d.id)));
  for (const group of data.groups) {
    batch.set(doc(db, 'groups', group.id), group);
  }
  
  // Clear and import fixtures
  const currentFixtures = await getDocs(collection(db, 'fixtures'));
  currentFixtures.forEach((d) => batch.delete(doc(db, 'fixtures', d.id)));
  
  if (Array.isArray(data.fixtures)) {
    for (const fixture of data.fixtures) {
      batch.set(doc(db, 'fixtures', fixture.id), fixture);
    }
  } else {
    // Generate fixtures automatically if not present
    await runFixtureGenerationLogic();
  }
  
  await batch.commit();
}

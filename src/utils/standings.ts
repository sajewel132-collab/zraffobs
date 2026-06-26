/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Fixture, Team, GroupStanding, Group } from '../types';

export function calculateGroupStandings(
  group: Group,
  teams: Team[],
  fixtures: Fixture[]
): GroupStanding[] {
  const standings: GroupStanding[] = [];
  
  // Find teams in this group
  const teamIds = [group.slot1, group.slot2].filter((id): id is string => id !== null);
  
  for (const teamId of teamIds) {
    const team = teams.find((t) => t.id === teamId);
    if (!team) continue;
    
    let played = 0;
    let won = 0;
    let drawn = 0;
    let lost = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
    
    // Find finished fixtures involving this team
    const teamFixtures = fixtures.filter(
      (f) => f.status === 'finished' && (f.teamHomeId === teamId || f.teamAwayId === teamId)
    );
    
    for (const f of teamFixtures) {
      played++;
      const isHome = f.teamHomeId === teamId;
      const myScore = isHome ? f.scoreHome : f.scoreAway;
      const oppScore = isHome ? f.scoreAway : f.scoreHome;
      
      goalsFor += myScore;
      goalsAgainst += oppScore;
      
      if (myScore > oppScore) {
        won++;
      } else if (myScore < oppScore) {
        lost++;
      } else {
        // If penalties are present
        if (f.penaltiesHome !== undefined && f.penaltiesAway !== undefined) {
          const myPen = isHome ? f.penaltiesHome : f.penaltiesAway;
          const oppPen = isHome ? f.penaltiesAway : f.penaltiesHome;
          if (myPen > oppPen) {
            won++;
          } else {
            lost++;
          }
        } else {
          drawn++;
        }
      }
    }
    
    standings.push({
      teamId,
      teamName: team.teamName,
      logo: team.logo,
      played,
      won,
      drawn,
      lost,
      goalsFor,
      goalsAgainst,
      goalDifference: goalsFor - goalsAgainst,
      points: won * 3 + drawn * 1
    });
  }
  
  // Sort standings: Points -> Goal Difference -> Goals Scored -> Team Name alphabetically
  return standings.sort((a, b) => {
    if (b.points !== a.points) {
      return b.points - a.points;
    }
    if (b.goalDifference !== a.goalDifference) {
      return b.goalDifference - a.goalDifference;
    }
    if (b.goalsFor !== a.goalsFor) {
      return b.goalsFor - a.goalsFor;
    }
    return a.teamName.localeCompare(b.teamName);
  });
}

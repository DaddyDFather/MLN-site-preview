const STORAGE_KEY = 'mln_registered_teams';
const TOURNAMENT_STORAGE_KEY = 'mln_tournaments';
const RANKINGS_STORAGE_KEY = 'mln_rankings';
const teams = loadTeams();
const tournaments = loadTournaments();
const rankings = loadRankings();
let tournament = null;

const teamList = document.getElementById('team-list');
const bracketContainer = document.getElementById('bracket-container');
const matchList = document.getElementById('match-list');
const teamCountLabel = document.getElementById('team-count');
const matchCountLabel = document.getElementById('match-count');
const bracketModeLabel = document.getElementById('bracket-mode-label');

const dashboardButton = document.getElementById('generate-tournament');
const completeTournamentButton = document.getElementById('complete-tournament');
const modeSelect = document.getElementById('mode-select');
const tournamentDate = document.getElementById('tournament-date');
const startTime = document.getElementById('start-time');

const registrationForm = document.getElementById('team-registration-form');
const registrationList = document.getElementById('registration-list');
const clearTeamsButton = document.getElementById('clear-teams');
const memberGrid = document.getElementById('member-grid');

const tournamentForm = document.getElementById('tournament-form');
const tournamentList = document.getElementById('tournament-list');
const tournamentCountLabel = document.getElementById('tournament-count');
const totalTeamsLabel = document.getElementById('total-teams');
const activeTournamentsLabel = document.getElementById('active-tournaments');
const clearTournamentsButton = document.getElementById('clear-tournaments');

function loadTeams() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function loadTournaments() {
  try {
    const stored = localStorage.getItem(TOURNAMENT_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function loadRankings() {
  try {
    const stored = localStorage.getItem(RANKINGS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function saveTeams() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
}

function saveTournaments() {
  localStorage.setItem(TOURNAMENT_STORAGE_KEY, JSON.stringify(tournaments));
}

function saveRankings() {
  localStorage.setItem(RANKINGS_STORAGE_KEY, JSON.stringify(rankings));
}

function setText(element, value) {
  if (element) element.textContent = value;
}

function renderTeamList(listElement, showPlayers = false) {
  if (!listElement) return;
  listElement.innerHTML = '';
  if (teams.length === 0) {
    const item = document.createElement('li');
    item.textContent = 'No teams registered yet.';
    item.style.opacity = '0.75';
    listElement.appendChild(item);
    return;
  }

  teams.forEach(team => {
    const item = document.createElement('li');
    item.innerHTML = `
      <strong>${team.name}</strong>
      <p class="muted">Captain: ${team.captain} • ${team.phone}${team.tag ? ' • ' + team.tag : ''}${team.tournamentName ? ' • Tournament: ' + team.tournamentName : ''}</p>
      ${showPlayers && team.members.length > 0 ? `<p>${team.members.join(' • ')}</p>` : ''}
    `;
    listElement.appendChild(item);
  });
}

function renderTournamentList() {
  if (!tournamentList) return;
  tournamentList.innerHTML = '';
  if (tournaments.length === 0) {
    const item = document.createElement('li');
    item.textContent = 'No tournaments created yet.';
    item.style.opacity = '0.75';
    tournamentList.appendChild(item);
    return;
  }

  tournaments.forEach((tourn, index) => {
    const item = document.createElement('li');
    item.innerHTML = `
      <strong>${tourn.name}</strong>
      <p class="muted">${tourn.description || 'No description'} • ${tourn.mode} • Best of ${tourn.bestOf} • Tournament: ${tourn.tournamentDate}${tourn.registrationStart ? ' • Reg starts: ' + tourn.registrationStart : ''}${tourn.registrationEnd ? ' • Reg ends: ' + tourn.registrationEnd : ''}${tourn.maxTeams ? ' • Max: ' + tourn.maxTeams : ''}</p>
      <div class="tournament-actions">
        <button class="button-secondary small" onclick="editTournament(${index})">Edit</button>
        <button class="button-secondary small" onclick="deleteTournament(${index})">Delete</button>
      </div>
    `;
    tournamentList.appendChild(item);
  });
}

function renderDashboard() {
  setText(teamCountLabel, teams.length);
  if (!matchCountLabel) return;
  const totalMatches = tournament ? tournament.matches.length : 0;
  setText(matchCountLabel, totalMatches);
  renderTeamList(teamList);
  renderBracket();
  renderMatchList();
}

function renderOrganizerDashboard() {
  setText(tournamentCountLabel, tournaments.length);
  setText(totalTeamsLabel, teams.length);
  const active = tournaments.filter(t => new Date(t.tournamentDate) >= new Date()).length;
  setText(activeTournamentsLabel, active);
  renderTournamentList();
}

function renderRegistrationPage() {
  if (!memberGrid) return;
  memberGrid.innerHTML = '';
  for (let i = 1; i <= 7; i++) {
    const label = document.createElement('label');
    label.textContent = `Player ${i} name / ID`;
    const input = document.createElement('input');
    input.className = 'member-input';
    input.type = 'text';
    input.placeholder = `Player ${i}`;
    input.name = `member-${i}`;
    label.appendChild(input);
    memberGrid.appendChild(label);
  }

  // Add tournament selection
  const tournamentSelectLabel = document.createElement('label');
  tournamentSelectLabel.textContent = 'Select tournament';
  const tournamentSelect = document.createElement('select');
  tournamentSelect.id = 'tournament-select';
  tournamentSelect.required = true;
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Choose a tournament';
  tournamentSelect.appendChild(defaultOption);
  tournaments.forEach((tourn, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = tourn.name;
    tournamentSelect.appendChild(option);
  });
  tournamentSelectLabel.appendChild(tournamentSelect);
  memberGrid.appendChild(tournamentSelectLabel);

  renderTeamList(registrationList, true);
}

function updateLocalStorageTeamCount() {
  saveTeams();
  renderDashboard();
  renderRegistrationPage();
}

function getSelectedMode() {
  return modeSelect ? modeSelect.value : 'single';
}

function buildTeamsForTournament() {
  return teams.map(team => ({ ...team }));
}

function createTournament() {
  if (teams.length < 2) {
    alert('Add at least two teams to run a tournament.');
    return;
  }

  const mode = getSelectedMode();
  const eventDate = tournamentDate.value || new Date().toISOString().slice(0, 10);
  const start = startTime.value || '12:00';
  const seedTeams = buildTeamsForTournament();

  if (mode === 'single') {
    tournament = createSingleElimination(seedTeams, eventDate, start);
  } else if (mode === 'double') {
    tournament = createDoubleElimination(seedTeams, eventDate, start);
  } else {
    tournament = createGroupStage(seedTeams, eventDate, start);
  }

  setText(bracketModeLabel, `Mode: ${modeSelect.options[modeSelect.selectedIndex].text}`);
  renderDashboard();
}

function createSingleElimination(seedTeams, date, start) {
  const rounds = Math.ceil(Math.log2(seedTeams.length));
  const matchMap = new Map();
  const matches = [];
  const bracket = [];
  const firstRound = [];

  for (let i = 0; i < Math.pow(2, rounds); i += 2) {
    const teamA = seedTeams[i] || { name: 'BYE' };
    const teamB = seedTeams[i + 1] || { name: 'BYE' };
    firstRound.push({ id: `S-1-${i / 2 + 1}`, round: 1, teamA, teamB, winner: null, nextMatchId: null, nextSlot: null, date, start });
  }

  bracket.push(firstRound);
  let previousRound = firstRound;

  for (let round = 2; round <= rounds; round++) {
    const nextRound = [];
    for (let i = 0; i < previousRound.length; i += 2) {
      const matchId = `S-${round}-${i / 2 + 1}`;
      nextRound.push({ id: matchId, round, teamA: { name: 'TBD' }, teamB: { name: 'TBD' }, winner: null, nextMatchId: null, nextSlot: null, date, start });
      previousRound[i].nextMatchId = matchId;
      previousRound[i].nextSlot = 'teamA';
      previousRound[i + 1].nextMatchId = matchId;
      previousRound[i + 1].nextSlot = 'teamB';
    }
    bracket.push(nextRound);
    previousRound = nextRound;
  }

  bracket.flat().forEach(match => matchMap.set(match.id, match));
  return { mode: 'single', bracket, matches: bracket.flat(), matchMap };
}

function createDoubleElimination(seedTeams, date, start) {
  const rounds = Math.ceil(Math.log2(seedTeams.length));
  const winners = [];
  const losers = [];
  const matchMap = new Map();

  const firstRound = [];
  for (let i = 0; i < Math.pow(2, rounds); i += 2) {
    const teamA = seedTeams[i] || { name: 'BYE' };
    const teamB = seedTeams[i + 1] || { name: 'BYE' };
    firstRound.push({ id: `D-W1-${i / 2 + 1}`, round: 1, teamA, teamB, winner: null, loserTarget: null, nextMatchId: null, nextSlot: null, date, start });
  }
  winners.push(firstRound);

  let previousRound = firstRound;
  for (let round = 2; round <= rounds; round++) {
    const nextRound = [];
    for (let i = 0; i < previousRound.length; i += 2) {
      const matchId = `D-W${round}-${i / 2 + 1}`;
      nextRound.push({ id: matchId, round, teamA: { name: 'TBD' }, teamB: { name: 'TBD' }, winner: null, loserTarget: null, nextMatchId: null, nextSlot: null, date, start });
      previousRound[i].nextMatchId = matchId;
      previousRound[i].nextSlot = 'teamA';
      previousRound[i + 1].nextMatchId = matchId;
      previousRound[i + 1].nextSlot = 'teamB';
    }
    winners.push(nextRound);
    previousRound = nextRound;
  }

  const loserRounds = rounds - 1;
  for (let round = 1; round <= loserRounds; round++) {
    const roundMatches = [];
    const matchCount = Math.pow(2, loserRounds - round);
    for (let i = 0; i < matchCount; i += 1) {
      roundMatches.push({ id: `D-L${round}-${i + 1}`, round, teamA: { name: 'TBD' }, teamB: { name: 'TBD' }, winner: null, nextMatchId: null, nextSlot: null, date, start });
    }
    losers.push(roundMatches);
  }

  winners.flat().forEach(match => matchMap.set(match.id, match));
  losers.flat().forEach(match => matchMap.set(match.id, match));

  winners[0].forEach((match, index) => {
    const targetRound = 1;
    const targetIndex = Math.floor(index / 2);
    const targetMatch = losers[targetRound - 1][targetIndex];
    if (targetMatch) {
      match.loserTarget = { matchId: targetMatch.id, slot: index % 2 === 0 ? 'teamA' : 'teamB' };
    }
  });

  for (let r = 1; r < losers.length; r++) {
    losers[r - 1].forEach((prevMatch, index) => {
      const targetMatch = losers[r][Math.floor(index / 2)];
      if (targetMatch) {
        prevMatch.nextMatchId = targetMatch.id;
        prevMatch.nextSlot = index % 2 === 0 ? 'teamA' : 'teamB';
      }
    });
  }

  return { mode: 'double', winners, losers, matches: [...winners.flat(), ...losers.flat()], matchMap };
}

function createGroupStage(seedTeams, date, start) {
  const groupSize = 4;
  const groupCount = Math.ceil(seedTeams.length / groupSize);
  const groups = [];
  const matches = [];
  const matchMap = new Map();

  for (let groupIndex = 0; groupIndex < groupCount; groupIndex++) {
    const groupTeams = seedTeams.slice(groupIndex * groupSize, groupIndex * groupSize + groupSize);
    const group = { id: `G${groupIndex + 1}`, teams: groupTeams, matches: [], standings: groupTeams.map(team => ({ name: team.name, wins: 0, losses: 0, draws: 0 })) };

    for (let i = 0; i < groupTeams.length; i++) {
      for (let j = i + 1; j < groupTeams.length; j++) {
        const matchId = `G${groupIndex + 1}-M${group.matches.length + 1}`;
        const match = { id: matchId, groupId: group.id, teamA: groupTeams[i], teamB: groupTeams[j], winner: null, date, start };
        group.matches.push(match);
        matches.push(match);
        matchMap.set(match.id, match);
      }
    }

    groups.push(group);
  }

  return { mode: 'group', groups, matches, matchMap };
}

function renderBracket() {
  if (!bracketContainer) return;
  bracketContainer.innerHTML = '';
  if (!tournament) return;

  if (tournament.mode === 'single') {
    tournament.bracket.forEach((round, index) => {
      const roundBox = document.createElement('div');
      roundBox.className = 'bracket-row';
      const title = document.createElement('div');
      title.className = 'bracket-item';
      title.textContent = `Round ${index + 1}`;
      roundBox.appendChild(title);

      round.forEach(match => {
        const item = document.createElement('div');
        item.className = 'bracket-item';
        item.innerHTML = `<strong>${match.teamA.name}</strong> vs <strong>${match.teamB.name}</strong>`;
        roundBox.appendChild(item);
      });
      bracketContainer.appendChild(roundBox);
    });
  }

  if (tournament.mode === 'double') {
    const winnersTitle = document.createElement('div');
    winnersTitle.className = 'bracket-item';
    winnersTitle.textContent = 'Winners Bracket';
    bracketContainer.appendChild(winnersTitle);
    tournament.winners.forEach((round, index) => {
      const roundBox = document.createElement('div');
      roundBox.className = 'bracket-row';
      const title = document.createElement('div');
      title.className = 'bracket-item';
      title.textContent = `W${index + 1}`;
      roundBox.appendChild(title);
      round.forEach(match => {
        const item = document.createElement('div');
        item.className = 'bracket-item';
        item.innerHTML = `<strong>${match.teamA.name}</strong> vs <strong>${match.teamB.name}</strong>`;
        roundBox.appendChild(item);
      });
      bracketContainer.appendChild(roundBox);
    });

    const losersTitle = document.createElement('div');
    losersTitle.className = 'bracket-item';
    losersTitle.textContent = 'Losers Bracket';
    bracketContainer.appendChild(losersTitle);
    tournament.losers.forEach((round, index) => {
      const roundBox = document.createElement('div');
      roundBox.className = 'bracket-row';
      const title = document.createElement('div');
      title.className = 'bracket-item';
      title.textContent = `L${index + 1}`;
      roundBox.appendChild(title);
      round.forEach(match => {
        const item = document.createElement('div');
        item.className = 'bracket-item';
        item.innerHTML = `<strong>${match.teamA.name}</strong> vs <strong>${match.teamB.name}</strong>`;
        roundBox.appendChild(item);
      });
      bracketContainer.appendChild(roundBox);
    });
  }

  if (tournament.mode === 'group') {
    tournament.groups.forEach(group => {
      const groupBox = document.createElement('div');
      groupBox.className = 'bracket-row';
      const title = document.createElement('div');
      title.className = 'bracket-item';
      title.innerHTML = `<strong>${group.id}</strong> (${group.teams.length} teams)`;
      groupBox.appendChild(title);

      group.matches.forEach(match => {
        const item = document.createElement('div');
        item.className = 'bracket-item';
        item.innerHTML = `<strong>${match.teamA.name}</strong> vs <strong>${match.teamB.name}</strong>`;
        groupBox.appendChild(item);
      });
      bracketContainer.appendChild(groupBox);
    });
  }
}

function renderMatchList() {
  if (!matchList) return;
  matchList.innerHTML = '';
  if (!tournament || !tournament.matches.length) {
    const item = document.createElement('li');
    item.textContent = 'Generate an event to see the match list.';
    item.style.opacity = '0.75';
    matchList.appendChild(item);
    return;
  }

  tournament.matches.forEach(match => {
    const item = document.createElement('li');
    const selectedA = match.winner === match.teamA.name ? 'checked' : '';
    const selectedB = match.winner === match.teamB.name ? 'checked' : '';
    item.innerHTML = `
      <div class="match-card">
        <div>
          <strong>${match.teamA.name}</strong> vs <strong>${match.teamB.name}</strong>
          <p class="muted">${match.date || ''} ${match.start || ''}</p>
        </div>
        <div class="match-actions">
          <label><input type="radio" name="winner-${match.id}" value="${match.teamA.name}" ${selectedA} /> ${match.teamA.name}</label>
          <label><input type="radio" name="winner-${match.id}" value="${match.teamB.name}" ${selectedB} /> ${match.teamB.name}</label>
        </div>
      </div>
    `;

    item.querySelectorAll('input').forEach(input => {
      input.addEventListener('change', event => {
        setMatchWinner(match.id, event.target.value);
      });
    });

    if (match.winner) {
      const resultLine = document.createElement('p');
      resultLine.className = 'muted';
      resultLine.textContent = `Winner: ${match.winner}`;
      item.appendChild(resultLine);
    }

    matchList.appendChild(item);
  });
}

function setMatchWinner(matchId, winnerName) {
  if (!tournament) return;
  const match = tournament.matchMap.get(matchId);
  if (!match || !winnerName) return;

  const loserName = match.teamA.name === winnerName ? match.teamB.name : match.teamA.name;
  match.winner = winnerName;
  match.loser = loserName;

  if (tournament.mode === 'single') {
    if (match.nextMatchId) {
      const next = tournament.matchMap.get(match.nextMatchId);
      if (next) next[match.nextSlot] = { name: winnerName };
    }
  }

  if (tournament.mode === 'double') {
    if (match.nextMatchId) {
      const next = tournament.matchMap.get(match.nextMatchId);
      if (next) next[match.nextSlot] = { name: winnerName };
    }
    if (match.loserTarget) {
      const loserMatch = tournament.matchMap.get(match.loserTarget.matchId);
      if (loserMatch) {
        loserMatch[match.loserTarget.slot] = { name: loserName };
      }
    }
  }

  if (tournament.mode === 'group') {
    const group = tournament.groups.find(g => g.id === match.groupId);
    if (group) {
      const teamAStats = group.standings.find(s => s.name === match.teamA.name);
      const teamBStats = group.standings.find(s => s.name === match.teamB.name);
      if (teamAStats && teamBStats) {
        if (winnerName === match.teamA.name) {
          teamAStats.wins += 1;
          teamBStats.losses += 1;
        } else {
          teamBStats.wins += 1;
          teamAStats.losses += 1;
        }
      }
    }
  }

  // Award ranking points for match win
  awardMatchPoints(winnerName, tournament);

  renderBracket();
  renderMatchList();
}

function addTournament(name, description, mode, tournamentDate, registrationStart, registrationEnd, bestOf, maxTeams) {
  const newTournament = {
    name,
    description,
    mode,
    tournamentDate,
    registrationStart,
    registrationEnd,
    bestOf: parseInt(bestOf),
    maxTeams: maxTeams ? parseInt(maxTeams) : null,
    createdAt: new Date().toISOString()
  };
  tournaments.push(newTournament);
  saveTournaments();
  renderOrganizerDashboard();
}

function editTournament(index) {
  const tourn = tournaments[index];
  if (!tourn) return;
  // Simple edit: prompt for new name
  const newName = prompt('Edit tournament name:', tourn.name);
  if (newName && newName.trim()) {
    tourn.name = newName.trim();
    saveTournaments();
    renderOrganizerDashboard();
  }
}

function deleteTournament(index) {
  if (confirm('Delete this tournament? This cannot be undone.')) {
    tournaments.splice(index, 1);
    saveTournaments();
    renderOrganizerDashboard();
  }
}

function getOrCreateRanking(teamName, captain) {
  let ranking = rankings.find(r => r.teamName === teamName);
  if (!ranking) {
    ranking = {
      teamName,
      captain,
      points: 0,
      wins: 0,
      tournamentsPlayed: 0,
      placements: [],
      lastUpdated: new Date().toISOString()
    };
    rankings.push(ranking);
  }
  return ranking;
}

function awardTournamentPoints(tournamentData, finalStandings) {
  // Points for placements
  const placementPoints = [100, 75, 50, 25]; // 1st, 2nd, 3rd, 4th

  finalStandings.forEach((teamName, index) => {
    const team = teams.find(t => t.name === teamName);
    if (team) {
      const ranking = getOrCreateRanking(team.name, team.captain);

      // Award placement points
      if (index < placementPoints.length) {
        ranking.points += placementPoints[index];
      } else if (index < 8) { // Participation points for top 8
        ranking.points += 10;
      }

      // Award tournament completion
      ranking.tournamentsPlayed += 1;
      ranking.placements.push({
        tournament: tournamentData.name,
        position: index + 1,
        points: index < placementPoints.length ? placementPoints[index] : 10,
        date: new Date().toISOString()
      });

      ranking.lastUpdated = new Date().toISOString();
    }
  });

  saveRankings();
}

function awardMatchPoints(winnerTeamName, tournamentData) {
  const team = teams.find(t => t.name === winnerTeamName);
  if (team) {
    const ranking = getOrCreateRanking(team.name, team.captain);
    ranking.points += 20; // Match win bonus
    ranking.wins += 1;
    ranking.lastUpdated = new Date().toISOString();
    saveRankings();
  }
}

function renderRankings() {
  const rankingsList = document.getElementById('rankings-list');
  const totalRanked = document.getElementById('total-ranked');
  const totalPoints = document.getElementById('total-points');
  const tournamentsCompleted = document.getElementById('tournaments-completed');

  if (!rankingsList) return;

  // Sort rankings by points (descending)
  const sortedRankings = rankings.sort((a, b) => b.points - a.points);

  rankingsList.innerHTML = '';

  if (sortedRankings.length === 0) {
    const item = document.createElement('div');
    item.className = 'ranking-item';
    item.innerHTML = '<span colspan="6">No rankings available yet. Complete some tournaments to see rankings!</span>';
    rankingsList.appendChild(item);
    return;
  }

  sortedRankings.forEach((ranking, index) => {
    const item = document.createElement('div');
    item.className = 'ranking-item';

    const rankClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';

    item.innerHTML = `
      <span class="rank ${rankClass}">${index + 1}</span>
      <span class="team-name">${ranking.teamName}</span>
      <span class="captain">${ranking.captain}</span>
      <span class="points">${ranking.points}</span>
      <span class="wins">${ranking.wins}</span>
      <span class="tournaments">${ranking.tournamentsPlayed}</span>
    `;
    rankingsList.appendChild(item);
  });

  // Update stats
  if (totalRanked) totalRanked.textContent = sortedRankings.length;
  if (totalPoints) totalPoints.textContent = sortedRankings.reduce((sum, r) => sum + r.points, 0);
  if (tournamentsCompleted) tournamentsCompleted.textContent = tournaments.filter(t => t.completed).length;
}

function renderHomeStats() {
  const totalPlayers = document.getElementById('total-players');
  const activeTournaments = document.getElementById('active-tournaments');
  const totalPrize = document.getElementById('total-prize');

  if (totalPlayers) totalPlayers.textContent = teams.length;
  if (activeTournaments) activeTournaments.textContent = tournaments.filter(t => new Date(t.tournamentDate) >= new Date()).length;
  if (totalPrize) totalPrize.textContent = '₦' + (tournaments.length * 50000); // Estimate prize pool
}

if (dashboardButton) {
  dashboardButton.addEventListener('click', event => {
    event.preventDefault();
    createTournament();
  });
}

if (completeTournamentButton) {
  completeTournamentButton.addEventListener('click', event => {
    event.preventDefault();
    if (!tournament) {
      alert('No active tournament to complete.');
      return;
    }

    if (confirm('Complete this tournament and award ranking points? This action cannot be undone.')) {
      // Find the final standings (simplified - in a real system this would be more complex)
      const finalStandings = [];

      // For now, just get teams that participated
      // In a real implementation, you'd determine actual tournament winner
      teams.forEach(team => {
        if (team.tournamentName === tournament.name) {
          finalStandings.push(team.name);
        }
      });

      // Award points based on final standings
      awardTournamentPoints(tournament, finalStandings);

      // Mark tournament as completed
      tournament.completed = true;
      tournament.completedAt = new Date().toISOString();

      alert('Tournament completed! Ranking points have been awarded.');
      renderRankings();
    }
  });
}

if (registrationForm) {
  renderRegistrationPage();
  registrationForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = document.getElementById('team-name').value.trim();
    const captain = document.getElementById('captain-name').value.trim();
    const phone = document.getElementById('team-phone').value.trim();
    const tag = document.getElementById('team-tag').value.trim();
    const members = Array.from(memberGrid.querySelectorAll('input')).filter(input => input.name.startsWith('member-')).map(input => input.value.trim()).filter(Boolean);
    const tournamentIndex = document.getElementById('tournament-select').value;
    const selectedTournament = tournaments[tournamentIndex];

    if (!name || !captain || !phone || !selectedTournament) {
      alert('Team name, captain, contact phone, and tournament selection are required.');
      return;
    }

    teams.push({ name, captain, phone, tag, members, tournamentName: selectedTournament.name, tournamentId: selectedTournament.createdAt });
    saveTeams();
    renderRegistrationPage();
    renderDashboard();
    registrationForm.reset();
  });
}

if (clearTeamsButton) {
  clearTeamsButton.addEventListener('click', () => {
    if (confirm('Clear all registered teams? This cannot be undone.')) {
      teams.length = 0;
      saveTeams();
      tournament = null;
      renderRegistrationPage();
      renderDashboard();
      if (bracketModeLabel) bracketModeLabel.textContent = 'No event generated yet';
    }
  });
}

if (tournamentForm) {
  tournamentForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = document.getElementById('tournament-name').value.trim();
    const description = document.getElementById('tournament-description').value.trim();
    const mode = document.getElementById('tournament-mode').value;
    const tournamentDate = document.getElementById('tournament-date').value;
    const registrationStart = document.getElementById('registration-start').value;
    const registrationEnd = document.getElementById('registration-deadline').value;
    const bestOf = document.getElementById('best-of').value;
    const maxTeams = document.getElementById('max-teams').value;

    if (!name || !tournamentDate) {
      alert('Tournament name and tournament start date are required.');
      return;
    }

    addTournament(name, description, mode, tournamentDate, registrationStart, registrationEnd, bestOf, maxTeams);
    tournamentForm.reset();
  });
}

if (clearTournamentsButton) {
  clearTournamentsButton.addEventListener('click', () => {
    if (confirm('Clear all tournaments? This cannot be undone.')) {
      tournaments.length = 0;
      saveTournaments();
      renderOrganizerDashboard();
    }
  });
}

if (teamList) {
  renderDashboard();
}

if (registrationList && !teamList) {
  renderRegistrationPage();
}

if (tournamentList) {
  renderOrganizerDashboard();
}

// initial update for index page if loaded first
if (typeof teamList !== 'undefined' && teamList) {
  renderDashboard();
}

if (document.getElementById('rankings-list')) {
  renderRankings();
}

if (document.getElementById('total-players')) {
  renderHomeStats();
}
"""
Comprehensive database population script.
Populates: Users, Sports, Teams, Players, Events, Tournaments, Matches, Tournament Stats, Registrations, Notifications
Run: python manage.py shell < populate_database.py
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from core.models import User, Sport, Notification
from events.models import Event, Tournament
from teams.models import Team, Player, Registration
from matches.models import Match, TournamentStats
from datetime import date, timedelta
import random

print("=" * 80)
print("COMPREHENSIVE DATABASE POPULATION")
print("=" * 80)

# ============ 0. USERS ============
print("\n0. Creating Users...")
users_to_create = [
    ('admin1', 'admin@test.com', User.Role.ADMIN, 'Admin User'),
    ('organizer1', 'organizer1@test.com', User.Role.ORGANIZER, 'Organizer'),
    ('organizer2', 'organizer2@test.com', User.Role.ORGANIZER, 'Organizer 2'),
    ('judge1', 'judge1@test.com', User.Role.JUDGE, 'Judge'),
    ('judge2', 'judge2@test.com', User.Role.JUDGE, 'Judge 2'),
    ('judge3', 'judge3@test.com', User.Role.JUDGE, 'Judge 3'),
    ('team_leader1', 'leader1@test.com', User.Role.TEAM_LEADER, 'Team Leader 1'),
    ('team_leader2', 'leader2@test.com', User.Role.TEAM_LEADER, 'Team Leader 2'),
    ('team_leader3', 'leader3@test.com', User.Role.TEAM_LEADER, 'Team Leader 3'),
    ('team_leader4', 'leader4@test.com', User.Role.TEAM_LEADER, 'Team Leader 4'),
    ('team_leader5', 'leader5@test.com', User.Role.TEAM_LEADER, 'Team Leader 5'),
    ('player1', 'player1@test.com', User.Role.PLAYER, 'Player 1'),
    ('player2', 'player2@test.com', User.Role.PLAYER, 'Player 2'),
    ('player3', 'player3@test.com', User.Role.PLAYER, 'Player 3'),
    ('player4', 'player4@test.com', User.Role.PLAYER, 'Player 4'),
    ('player5', 'player5@test.com', User.Role.PLAYER, 'Player 5'),
    ('player6', 'player6@test.com', User.Role.PLAYER, 'Player 6'),
    ('player7', 'player7@test.com', User.Role.PLAYER, 'Player 7'),
    ('player8', 'player8@test.com', User.Role.PLAYER, 'Player 8'),
    ('player9', 'player9@test.com', User.Role.PLAYER, 'Player 9'),
    ('player10', 'player10@test.com', User.Role.PLAYER, 'Player 10'),
    ('viewer1', 'viewer1@test.com', User.Role.VIEWER, 'Viewer 1'),
    ('viewer2', 'viewer2@test.com', User.Role.VIEWER, 'Viewer 2'),
]

users_created = {}
user_count = 0
for username, email, role, first_name in users_to_create:
    user, created = User.objects.get_or_create(
        username=username,
        defaults={
            'email': email,
            'role': role,
            'first_name': first_name,
            'is_active': True,
            'is_staff': username == 'admin1',  # Set is_staff for admin1
            'is_superuser': username == 'admin1'  # Set is_superuser for admin1
        }
    )
    users_created[username] = user
    if created:
        user.set_password('password123')
        user.save()
        user_count += 1
    else:
        # Update existing admin1 user to ensure it's staff and superuser
        if username == 'admin1' and (not user.is_staff or not user.is_superuser):
            user.is_staff = True
            user.is_superuser = True
            user.save()

print(f"  ✓ Created {user_count} new users")

# ============ 1. SPORTS ============
print("\n1. Creating Sports...")
sports_data = [
    ('Football', True),  # Team sport
    ('Basketball', True),  # Team sport
    ('Volleyball', True),  # Team sport
    ('Tennis', False),  # Individual sport
    ('Swimming', False),  # Individual sport
]

sports = {}
for name, is_team_sport in sports_data:
    sport, created = Sport.objects.get_or_create(
        name=name,
        defaults={'is_team_sport': is_team_sport}
    )
    sports[name.lower()] = sport
    if created:
        print(f"  ✓ Created {name} (Team Sport: {is_team_sport})")
    else:
        # Update existing sports if is_team_sport is different
        if sport.is_team_sport != is_team_sport:
            sport.is_team_sport = is_team_sport
            sport.save()
            print(f"  ✓ Updated {name} (Team Sport: {is_team_sport})")

# ============ 2. TEAMS ============
print("\n2. Creating Teams...")
teams_data = {
    'football': [
        'Manchester United', 'Liverpool FC', 'Arsenal', 'Chelsea', 'Manchester City',
        'Tottenham', 'Newcastle', 'Brighton', 'Aston Villa', 'West Ham',
        'Real Madrid', 'Barcelona', 'Bayern Munich', 'PSG', 'AC Milan'
    ],
    'basketball': [
        'Lakers', 'Celtics', 'Warriors', 'Mavericks', 'Suns',
        'Heat', 'Nets', 'Nuggets', 'Bucks', 'Bulls'
    ],
    'volleyball': [
        'Volleyball Team A', 'Volleyball Team B', 'Volleyball Team C', 'Volleyball Team D',
        'Volleyball Team E', 'Volleyball Team F', 'Volleyball Team G', 'Volleyball Team H'
    ],
    'tennis': [
        'Tennis Club A', 'Tennis Club B', 'Tennis Club C', 'Tennis Club D',
        'Tennis Club E', 'Tennis Club F'
    ],
    'swimming': [
        'Swimming Team A', 'Swimming Team B', 'Swimming Team C', 'Swimming Team D',
        'Swimming Team E'
    ]
}

teams_created = {}
total_teams = 0
for sport_name, team_names in teams_data.items():
    teams_created[sport_name] = []
    for team_name in team_names:
        team, created = Team.objects.get_or_create(
            name=team_name,
            defaults={'sport': sports[sport_name]}
        )
        teams_created[sport_name].append(team)
        if created:
            total_teams += 1

print(f"  ✓ Created {total_teams} teams")

# ============ 2.5. PLAYERS ============
print("\n2.5. Assigning Players to Teams...")
player_users = [
    users_created['player1'], users_created['player2'], users_created['player3'],
    users_created['player4'], users_created['player5'], users_created['player6'],
    users_created['player7'], users_created['player8'], users_created['player9'],
    users_created['player10']
]

team_leader_users = [
    users_created['team_leader1'], users_created['team_leader2'], users_created['team_leader3'],
    users_created['team_leader4'], users_created['team_leader5']
]

player_count = 0
# Assign players to teams
all_teams = []
for sport_teams in teams_created.values():
    all_teams.extend(sport_teams)

# Assign each player to a random team
for player_user in player_users:
    team = random.choice(all_teams)
    player, created = Player.objects.get_or_create(
        user=player_user,
        team=team,
        defaults={'jersey_number': random.randint(1, 99)}
    )
    if created:
        player_count += 1

# Assign team leaders to teams (one team leader per team, at least)
for team_leader_user in team_leader_users:
    team = random.choice(all_teams)
    player, created = Player.objects.get_or_create(
        user=team_leader_user,
        team=team,
        defaults={'jersey_number': random.randint(1, 99)}
    )
    if created:
        player_count += 1

print(f"  ✓ Created {player_count} player assignments")

# ============ 3. EVENTS ============
print("\n3. Creating Events...")
organizers = [users_created['organizer1'], users_created['organizer2']]

events_data = [
    ('Sunday League - Football', date(2026, 1, 18), 'Local Field', 'football', 'Amateur'),
    ('City Basketball Cup 2026', date(2026, 1, 20), 'City Arena', 'basketball', 'Senior'),
    ('Regional League A - Football', date(2026, 1, 22), 'Regional Stadium', 'football', 'Professional'),
    ('Swimming Competition', date(2026, 1, 23), 'Olympic Pool', 'swimming', 'All Ages'),
    ('Summer Slam 2026 - Volleyball', date(2026, 1, 25), 'Beach Court', 'volleyball', 'Mixed'),
    ('Tennis Championship', date(2026, 1, 27), 'Tennis Complex', 'tennis', 'Senior'),
    ('Pro Series - Basketball', date(2026, 1, 29), 'Downtown Arena', 'basketball', 'Professional'),
    ('Pro League Division 1', date(2026, 1, 30), 'Main Stadium', 'football', 'Professional'),
    ('Derby Day - Football', date(2026, 2, 2), 'City Ground', 'football', 'Professional'),
    ('Spring Tournament - Basketball', date(2026, 2, 4), 'Sports Center', 'basketball', 'Amateur'),
    ('Beach Open - Volleyball', date(2026, 2, 6), 'Beach Court', 'volleyball', 'Senior'),
    ('Volleyball International Cup', date(2026, 2, 9), 'Convention Center', 'volleyball', 'Professional'),
    ('Summer Cup 2026', date(2026, 2, 12), 'City Stadium', 'football', 'Senior'),
    ('Winter Classic - Tennis', date(2026, 2, 14), 'Tennis Court', 'tennis', 'Amateur'),
    ('Masters Basketball Series', date(2026, 2, 16), 'Arena Complex', 'basketball', 'Senior'),
    ('Youth Football League', date(2026, 2, 18), 'Youth Stadium', 'football', 'U18'),
    ('Swimming Gala 2026', date(2026, 2, 20), 'Olympic Center', 'swimming', 'Senior'),
    ('Volleyball Beach Challenge', date(2026, 2, 22), 'Beach Venue', 'volleyball', 'Amateur'),
    ('International Tennis Open', date(2026, 2, 25), 'International Complex', 'tennis', 'Professional'),
    ('Final Championship - Football', date(2026, 3, 1), 'Main Stadium', 'football', 'Professional'),
]

events_created = []
for name, event_date, location, sport_name, category in events_data:
    organizer = random.choice(organizers)
    event, created = Event.objects.get_or_create(
        name=name,
        date=event_date,
        defaults={
            'location': location,
            'sport': sports[sport_name],
            'category': category,
            'organizer': organizer
        }
    )
    events_created.append(event)
    if created:
        print(f"  ✓ Created {name}")

# ============ 4. TOURNAMENTS ============
print("\n4. Creating Tournaments...")
tournaments_created = []
tournament_count = 0

# Create 2-3 tournaments per event
for event in events_created:
    sport_name = event.sport.name.lower()
    num_tournaments = random.randint(2, 3)
    
    for i in range(num_tournaments):
        tournament_name = f"{event.name} - Division {chr(65 + i)}"
        tournament, created = Tournament.objects.get_or_create(
            name=tournament_name,
            event=event,
            defaults={}
        )
        tournaments_created.append(tournament)
        if created:
            tournament_count += 1

print(f"  ✓ Created {tournament_count} tournaments")

# ============ 5. MATCHES ============
print("\n5. Creating Matches...")
match_count = 0

for tournament in tournaments_created:
    event = tournament.event
    sport_name = event.sport.name.lower()
    
    # Get teams for this sport
    available_teams = teams_created.get(sport_name, teams_created.get('football', []))
    
    if not available_teams or len(available_teams) < 2:
        continue
    
    # Create 4-6 matches per tournament
    num_matches = random.randint(4, 6)
    
    for _ in range(num_matches):
        team1 = random.choice(available_teams)
        team2 = random.choice([t for t in available_teams if t.id != team1.id])
        
        if not team2:
            team2 = random.choice(available_teams)
        
        # 70% chance of being approved with score
        is_approved = random.random() < 0.7
        
        if is_approved:
            t1_score = random.randint(0, 5)
            t2_score = random.randint(0, 5)
            status = Match.Status.APPROVED
        else:
            t1_score = None
            t2_score = None
            status = Match.Status.PENDING
        
        match, created = Match.objects.get_or_create(
            tournament=tournament,
            team1=team1,
            team2=team2,
            defaults={
                't1_score': t1_score,
                't2_score': t2_score,
                'status': status
            }
        )
        
        if created:
            match_count += 1

print(f"  ✓ Created {match_count} matches")

# ============ 6. TOURNAMENT STATS ============
print("\n6. Creating Tournament Stats...")
stats_count = 0

for tournament in tournaments_created:
    event = tournament.event
    sport_name = event.sport.name.lower()
    available_teams = teams_created.get(sport_name, teams_created.get('football', []))
    
    # Create stats for 4-6 random teams per tournament
    num_stats = min(random.randint(4, 6), len(available_teams))
    selected_teams = random.sample(available_teams, num_stats)
    
    for team in selected_teams:
        stats, created = TournamentStats.objects.get_or_create(
            tournament=tournament,
            team=team,
            defaults={
                'wins': random.randint(0, 5),
                'losses': random.randint(0, 5),
                'points': random.randint(0, 50)
            }
        )
        
        if created:
            stats_count += 1

print(f"  ✓ Created {stats_count} tournament stats entries")

# ============ 7. NOTIFICATIONS ============
print("\n7. Creating Notifications...")

# Get users
users = User.objects.exclude(username='organizer1')

notification_messages = [
    'New match scheduled for {event}',
    'Tournament {tournament} has started',
    'Score updated for {event}',
    'Your team qualified for {tournament}',
    'Match result: {tournament}',
    'Event {event} confirmed',
    'New standings available for {tournament}',
    'Registration opened for {event}'
]

notification_count = 0
for user in users:
    # Create 5-10 notifications per user
    num_notifications = random.randint(5, 10)
    
    for _ in range(num_notifications):
        # Pick random event and tournament
        random_event = random.choice(events_created)
        random_tournament = random.choice([t for t in tournaments_created if t.event == random_event])
        random_message = random.choice(notification_messages)
        
        message = random_message.format(
            event=random_event.name,
            tournament=random_tournament.name
        )
        
        # Random status (70% unread)
        status = Notification.Status.UNREAD if random.random() < 0.7 else Notification.Status.READ
        
        notification = Notification.objects.create(
            user=user,
            message=message,
            status=status
        )
        notification_count += 1

print(f"  ✓ Created {notification_count} notifications")

# ============ 8. REGISTRATIONS ============
print("\n8. Creating Registrations...")
registration_count = 0

# Get individual sport events (Tennis, Swimming)
individual_events = [e for e in events_created if not e.sport.is_team_sport]

# Get team sport events (Football, Basketball, Volleyball)
team_events = [e for e in events_created if e.sport.is_team_sport]

# Players register for individual events
for event in individual_events:
    num_registrations = random.randint(3, 8)
    selected_players = random.sample(player_users, min(num_registrations, len(player_users)))
    
    for player_user in selected_players:
        registration, created = Registration.objects.get_or_create(
            user=player_user,
            event=event,
            defaults={'status': random.choice([Registration.Status.APPROVED, Registration.Status.PENDING])}
        )
        if created:
            registration_count += 1

# Team leaders register teams for team events
for event in team_events:
    num_registrations = random.randint(2, 5)
    sport_teams = teams_created.get(event.sport.name.lower(), [])
    selected_teams = random.sample(sport_teams, min(num_registrations, len(sport_teams)))
    
    for team in selected_teams:
        # Find a team leader from this team
        team_players = Player.objects.filter(team=team, user__role=User.Role.TEAM_LEADER)
        if team_players.exists():
            team_leader = team_players.first().user
        else:
            # Use any team leader
            team_leader = random.choice(team_leader_users)
        
        registration, created = Registration.objects.get_or_create(
            user=team_leader,
            event=event,
            defaults={'status': random.choice([Registration.Status.APPROVED, Registration.Status.PENDING])}
        )
        if created:
            registration_count += 1

print(f"  ✓ Created {registration_count} registrations")

# ============ SUMMARY ============
print("\n" + "=" * 80)
print("POPULATION COMPLETE!")
print("=" * 80)
print(f"Users:             {len(users_created)}")
print(f"Sports:            {len(sports)}")
print(f"Teams:             {sum(len(teams) for teams in teams_created.values())}")
print(f"Players:           {player_count}")
print(f"Events:            {len(events_created)}")
print(f"Tournaments:       {len(tournaments_created)}")
print(f"Matches:           {match_count}")
print(f"Tournament Stats:  {stats_count}")
print(f"Registrations:     {registration_count}")
print(f"Notifications:     {notification_count}")
print("=" * 80)

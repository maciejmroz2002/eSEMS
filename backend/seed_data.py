"""
Seed script to create initial data for development.
Run: python manage.py shell < seed_data.py
Or:  python manage.py runscript seed_data (if django-extensions installed)
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from core.models import User, Sport
from events.models import Event, Tournament
from teams.models import Team

print("Creating initial data...")

# Create superuser (admin)
if not User.objects.filter(username='admin').exists():
    admin = User.objects.create_superuser(
        username='admin',
        email='admin@sems.local',
        password='admin123',
        role='admin'
    )
    print(f"  Created admin user: {admin.username}")
else:
    print("  Admin user already exists")

test_users = [
    ('organizer1', 'organizer1@sems.local', 'organizer123', 'organizer'),
    ('judge1', 'judge1@sems.local', 'judge123', 'judge'),
    ('teamleader1', 'teamleader1@sems.local', 'teamleader123', 'team_leader'),
    ('player1', 'player1@sems.local', 'player123', 'player'),
    ('viewer1', 'viewer1@sems.local', 'viewer123', 'viewer'),
]

for username, email, password, role in test_users:
    if not User.objects.filter(username=username).exists():
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            role=role
        )
        print(f"  Created {role} user: {user.username}")

sports_data = ['Football', 'Basketball', 'Tennis', 'Volleyball', 'Swimming']
for sport_name in sports_data:
    sport, created = Sport.objects.get_or_create(name=sport_name)
    if created:
        print(f"  Created sport: {sport.name}")

football = Sport.objects.get(name='Football')
teams_data = [
    ('FC Barcelona', football),
    ('Real Madrid', football),
    ('Manchester United', football),
    ('Bayern Munich', football),
]

for team_name, sport in teams_data:
    team, created = Team.objects.get_or_create(name=team_name, sport=sport)
    if created:
        print(f"  Created team: {team.name}")

from datetime import date, timedelta

organizer = User.objects.get(username='organizer1')
if not Event.objects.filter(name='Summer Cup 2026').exists():
    event = Event.objects.create(
        name='Summer Cup 2026',
        date=date.today() + timedelta(days=30),
        location='City Stadium',
        sport=football,
        category='Senior',
        organizer=organizer
    )
    print(f"  Created event: {event.name}")
    
    # Create tournament for the event
    tournament, created = Tournament.objects.get_or_create(
        name='Main Tournament',
        event=event
    )
    if created:
        print(f"  Created tournament: {tournament.name}")

print("\nDone! Initial data created.")
print("\n=== Login Credentials ===")
print("Admin:      admin / admin123")
print("Organizer:  organizer1 / organizer123")
print("Judge:      judge1 / judge123")
print("Team Leader: teamleader1 / teamleader123")
print("Player:     player1 / player123")
print("Viewer:     viewer1 / viewer123")

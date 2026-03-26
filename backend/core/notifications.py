"""
Notification utilities for sending notifications to users
"""
from core.models import Notification, User, EventSubscription
from django.contrib.auth import get_user_model

User = get_user_model()


def notify_all_users(message):
    """Send notification to all users"""
    users = User.objects.all()
    for user in users:
        Notification.objects.create(user=user, message=message)


def notify_event_subscribers(event, message):
    """Send notification to all users subscribed to an event"""
    subscribers = event.subscribers.all()
    for subscription in subscribers:
        Notification.objects.create(user=subscription.user, message=message)


def notify_team_players(team, message):
    """Send notification to all players in a team"""
    players = team.players.all()
    for player in players:
        Notification.objects.create(user=player.user, message=message)


def notify_match_teams(match, message):
    """Send notification to all players from teams in a match"""
    # Notify players from team1
    notify_team_players(match.team1, message)
    # Notify players from team2
    notify_team_players(match.team2, message)

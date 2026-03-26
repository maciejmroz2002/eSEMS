from django.db import models
from django.conf import settings
from core.models import Sport
from events.models import Event


class Team(models.Model):
    """Team entity - spec: id, name, members, sport_id"""
    name = models.CharField(max_length=200)
    sport = models.ForeignKey(Sport, on_delete=models.PROTECT, related_name='teams')
    # members relationship is via Player model
    
    def __str__(self):
        return self.name
    
    class Meta:
        ordering = ['name']


class Player(models.Model):
    """Player entity - spec: id, user_id, team_id, jersey_number"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='player_profiles'
    )
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name='players')
    jersey_number = models.PositiveIntegerField(null=True, blank=True)
    
    def __str__(self):
        jersey = f"#{self.jersey_number}" if self.jersey_number else ""
        return f"{self.user.username} {jersey} - {self.team.name}"
    
    class Meta:
        ordering = ['team', 'jersey_number']
        unique_together = [('team', 'jersey_number')]


class Registration(models.Model):
    """Registration entity - spec: id, user_id, event_id, status"""
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
    
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='registrations'
    )
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    
    def __str__(self):
        return f"{self.user.username} → {self.event.name} ({self.status})"
    
    class Meta:
        ordering = ['-id']
        unique_together = [('user', 'event')]

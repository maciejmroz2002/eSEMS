from django.db import models
from events.models import Tournament
from teams.models import Team


class TournamentStats(models.Model):
    """TournamentStats entity - spec: t_stat_id, tournament_id, wins, losses, points"""
    tournament = models.ForeignKey(Tournament, on_delete=models.CASCADE, related_name='stats')
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name='tournament_stats')
    wins = models.PositiveIntegerField(default=0)
    losses = models.PositiveIntegerField(default=0)
    points = models.PositiveIntegerField(default=0)
    
    def __str__(self):
        return f"{self.team.name} - {self.tournament.name}: {self.points} pts"
    
    class Meta:
        ordering = ['-points']
        unique_together = [('tournament', 'team')]
        verbose_name_plural = 'Tournament stats'


class Match(models.Model):
    """
    Match entity - spec: match_id, tournament_id, team1_id, team2_id, 
    t1_score, t2_score, status ("Pending Verification", "Approved")
    """
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending Verification'
        APPROVED = 'approved', 'Approved'
    
    tournament = models.ForeignKey(Tournament, on_delete=models.CASCADE, related_name='matches')
    team1 = models.ForeignKey(Team, on_delete=models.PROTECT, related_name='matches_as_team1')
    team2 = models.ForeignKey(Team, on_delete=models.PROTECT, related_name='matches_as_team2')
    t1_score = models.PositiveIntegerField(null=True, blank=True)
    t2_score = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    
    def __str__(self):
        return f"{self.team1.name} vs {self.team2.name}"
    
    class Meta:
        verbose_name_plural = 'Matches'

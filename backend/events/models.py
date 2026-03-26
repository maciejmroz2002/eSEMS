from django.db import models
from django.conf import settings
from core.models import Sport


class Event(models.Model):
    """
    Event entity - spec: id, name, date, time, location, sport, category(?)
    """
    name = models.CharField(max_length=200)
    date = models.DateField()
    time = models.TimeField(null=True, blank=True)
    location = models.CharField(max_length=300)
    sport = models.ForeignKey(Sport, on_delete=models.PROTECT, related_name='events')
    category = models.CharField(max_length=100, blank=True)  # e.g., "U18", "Senior"
    
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='organized_events',
    )
    
    def __str__(self):
        return f"{self.name} ({self.date})"
    
    class Meta:
        ordering = ['-date', 'name']


class Tournament(models.Model):
    """Tournament entity - spec: id, name, linked to event"""
    name = models.CharField(max_length=200)
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='tournaments')
    
    def __str__(self):
        return f"{self.name} - {self.event.name}"
    
    class Meta:
        ordering = ['event', 'name']

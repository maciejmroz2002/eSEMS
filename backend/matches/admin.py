from django.contrib import admin
from .models import Match, TournamentStats


@admin.register(Match)
class MatchAdmin(admin.ModelAdmin):
    list_display = ['id', 'team1', 'team2', 't1_score', 't2_score', 'status', 'tournament']
    list_filter = ['status', 'tournament__event__sport', 'tournament']
    search_fields = ['team1__name', 'team2__name']
    list_editable = ['t1_score', 't2_score', 'status']  # Quick score entry


@admin.register(TournamentStats)
class TournamentStatsAdmin(admin.ModelAdmin):
    list_display = ['id', 'team', 'tournament', 'wins', 'losses', 'points']
    list_filter = ['tournament']
    search_fields = ['team__name']
    ordering = ['-points']

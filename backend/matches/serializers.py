from rest_framework import serializers
from .models import Match, TournamentStats


class MatchSerializer(serializers.ModelSerializer):
    team1_name = serializers.CharField(source='team1.name', read_only=True)
    team2_name = serializers.CharField(source='team2.name', read_only=True)
    tournament_name = serializers.CharField(source='tournament.name', read_only=True)
    
    class Meta:
        model = Match
        fields = ['id', 'tournament', 'tournament_name', 'team1', 'team1_name', 
                  'team2', 'team2_name', 't1_score', 't2_score', 'status']
        read_only_fields = ['id']


class TournamentStatsSerializer(serializers.ModelSerializer):
    team_name = serializers.CharField(source='team.name', read_only=True)
    
    class Meta:
        model = TournamentStats
        fields = ['id', 'tournament', 'team', 'team_name', 'wins', 'losses', 'points']
        read_only_fields = ['id']

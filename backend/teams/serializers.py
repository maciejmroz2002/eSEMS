from rest_framework import serializers
from .models import Team, Player, Registration


class TeamSerializer(serializers.ModelSerializer):
    sport_name = serializers.CharField(source='sport.name', read_only=True)
    player_count = serializers.IntegerField(source='players.count', read_only=True)
    
    class Meta:
        model = Team
        fields = ['id', 'name', 'sport', 'sport_name', 'player_count']
        read_only_fields = ['id']


class PlayerSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)
    team_name = serializers.CharField(source='team.name', read_only=True)
    
    class Meta:
        model = Player
        fields = ['id', 'user', 'username', 'role', 'team', 'team_name', 'jersey_number']
        read_only_fields = ['id']


class RegistrationSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    event_name = serializers.CharField(source='event.name', read_only=True)
    user_role = serializers.CharField(source='user.role', read_only=True)
    
    class Meta:
        model = Registration
        fields = ['id', 'user', 'username', 'user_role', 'event', 'event_name', 'status']
        read_only_fields = ['id']
    
    def to_representation(self, instance):
        """Override to add team_name after serialization"""
        data = super().to_representation(instance)
        try:
            # Try to get player record to find team
            player = Player.objects.filter(user_id=instance.user_id).first()
            if player and player.team:
                data['team_name'] = player.team.name
            else:
                data['team_name'] = None
        except Exception:
            data['team_name'] = None
        return data

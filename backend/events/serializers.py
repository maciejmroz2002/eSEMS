from rest_framework import serializers
from .models import Event, Tournament


class EventSerializer(serializers.ModelSerializer):
    sport_name = serializers.CharField(source='sport.name', read_only=True)
    is_team_sport = serializers.BooleanField(source='sport.is_team_sport', read_only=True)
    organizer_name = serializers.CharField(source='organizer.username', read_only=True)
    
    class Meta:
        model = Event
        fields = ['id', 'name', 'date', 'time', 'location', 'sport', 'sport_name', 
                  'is_team_sport', 'category', 'organizer', 'organizer_name']
        read_only_fields = ['id']


class TournamentSerializer(serializers.ModelSerializer):
    event_name = serializers.CharField(source='event.name', read_only=True)
    
    class Meta:
        model = Tournament
        fields = ['id', 'name', 'event', 'event_name']
        read_only_fields = ['id', 'event_name']
    
    def get_fields(self):
        """Make event field read-only on updates, writable on creates"""
        fields = super().get_fields()
        # If we're updating an existing instance, make event read-only
        if self.instance is not None:
            fields['event'].read_only = True
        return fields
    
    def validate(self, data):
        """Validate that the user creating the tournament is the event organizer"""
        # Only validate on create (when self.instance is None)
        if self.instance is None:
            request = self.context.get('request')
            if request and hasattr(request, 'user'):
                user = request.user
                event = data.get('event')
                # Allow if user is the event organizer or admin
                if event and event.organizer != user and not user.is_staff:
                    raise serializers.ValidationError("You can only create tournaments for events you organize")
        return data

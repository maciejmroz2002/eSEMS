from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Event, Tournament
from .serializers import EventSerializer, TournamentSerializer
from matches.models import TournamentStats
from matches.serializers import TournamentStatsSerializer
from core.permissions import CanManageEvents, CanManageTournaments
from core.notifications import notify_all_users, notify_event_subscribers


class EventViewSet(viewsets.ModelViewSet):
    """API endpoint for events - Organizer can create/edit own events"""
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [CanManageEvents]
    
    def get_queryset(self):
        queryset = Event.objects.all()
        sport = self.request.query_params.get('sport')
        if sport:
            queryset = queryset.filter(sport_id=sport)
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category__icontains=category)
        upcoming = self.request.query_params.get('upcoming')
        if upcoming:
            from django.utils import timezone
            queryset = queryset.filter(date__gte=timezone.now().date())
        return queryset
    
    def perform_create(self, serializer):
        # Auto-set organizer to current user
        event = serializer.save(organizer=self.request.user)
        # Notify all users about new event
        message = f"New event created: {event.name} on {event.date}"
        notify_all_users(message)
    
    def perform_update(self, serializer):
        # Update the event
        event = serializer.save()
        # Notify event subscribers about the change
        message = f"Event '{event.name}' has been updated"
        notify_event_subscribers(event, message)
    
    def perform_destroy(self, instance):
        # Notify subscribers before deletion
        message = f"Event '{instance.name}' has been deleted"
        notify_event_subscribers(instance, message)
        # Delete the event
        instance.delete()


class TournamentViewSet(viewsets.ModelViewSet):
    """API endpoint for tournaments - Organizer can create/edit"""
    queryset = Tournament.objects.all()
    serializer_class = TournamentSerializer
    permission_classes = [CanManageTournaments]
    
    def get_queryset(self):
        queryset = Tournament.objects.all()
        event = self.request.query_params.get('event')
        if event:
            queryset = queryset.filter(event_id=event)
        return queryset
    
    def perform_create(self, serializer):
        # The serializer should already have the event, since it's not read_only anymore
        # Save the tournament
        tournament = serializer.save()
        # Notify event subscribers about new tournament
        message = f"New tournament created: {tournament.name} for event '{tournament.event.name}'"
        notify_event_subscribers(tournament.event, message)
    
    def perform_update(self, serializer):
        # Update the tournament
        tournament = serializer.save()
        # Notify event subscribers about tournament update
        message = f"Tournament '{tournament.name}' has been updated"
        notify_event_subscribers(tournament.event, message)
    
    def perform_destroy(self, instance):
        # Notify subscribers before deletion
        message = f"Tournament '{instance.name}' has been deleted"
        notify_event_subscribers(instance.event, message)
        # Delete the tournament
        instance.delete()
    
    @action(detail=True, methods=['get'])
    def standings(self, request, pk=None):
        """Get tournament standings"""
        tournament = self.get_object()
        stats = TournamentStats.objects.filter(tournament=tournament)
        serializer = TournamentStatsSerializer(stats, many=True)
        return Response(serializer.data)

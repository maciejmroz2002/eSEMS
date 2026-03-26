from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Match, TournamentStats
from .serializers import MatchSerializer, TournamentStatsSerializer
from core.permissions import CanEnterMatchResults, CanVerifyMatch, IsAdminOrReadOnly
from core.notifications import notify_match_teams, notify_all_users
from core.models import User, Notification


class MatchViewSet(viewsets.ModelViewSet):
    """API endpoint for matches - Judge enters results, Organizer verifies"""
    queryset = Match.objects.all()
    serializer_class = MatchSerializer
    permission_classes = [CanEnterMatchResults]
    
    def get_queryset(self):
        queryset = Match.objects.all()
        tournament = self.request.query_params.get('tournament')
        if tournament:
            queryset = queryset.filter(tournament_id=tournament)
        team = self.request.query_params.get('team')
        if team:
            queryset = queryset.filter(team1_id=team) | queryset.filter(team2_id=team)
        match_status = self.request.query_params.get('status')
        if match_status:
            queryset = queryset.filter(status=match_status)
        return queryset
    
    def perform_create(self, serializer):
        # Create the match
        match = serializer.save()
        # Notify players from both teams
        message = f"New match created: {match.team1.name} vs {match.team2.name} in tournament '{match.tournament.name}'"
        notify_match_teams(match, message)
    
    def perform_update(self, serializer):
        # Update the match
        match = serializer.save()
        # Notify players from both teams
        message = f"Match '{match.team1.name} vs {match.team2.name}' has been updated"
        notify_match_teams(match, message)
    
    def perform_destroy(self, instance):
        # Notify players before deletion
        message = f"Match '{instance.team1.name} vs {instance.team2.name}' has been deleted"
        notify_match_teams(instance, message)
        # Delete the match
        instance.delete()
    
    @action(detail=True, methods=['post'], permission_classes=[CanVerifyMatch])
    def verify(self, request, pk=None):
        """Verify match result - Organizer only"""
        match = self.get_object()
        if match.status == 'pending':
            match.status = 'approved'
            match.save()
            self._update_stats(match)
            # Notify players about score approval with final scores
            message = f"Score approved for match {match.team1.name} vs {match.team2.name}: {match.t1_score}-{match.t2_score}"
            notify_match_teams(match, message)
            return Response({'status': 'verified'})
        return Response(
            {'error': 'Match is not pending verification'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    @action(detail=True, methods=['post'], permission_classes=[CanVerifyMatch])
    def reject_score(self, request, pk=None):
        """Reject match score and send back to judges"""
        match = self.get_object()
        if match.status == 'pending' and match.t1_score is not None and match.t2_score is not None:
            # Clear the scores
            match.t1_score = None
            match.t2_score = None
            match.save()
            
            # Notify all judges about rejection
            judges = User.objects.filter(role='judge')
            rejection_message = f"Score for match {match.team1.name} vs {match.team2.name} was rejected by organizer. Please re-submit the correct score."
            for judge in judges:
                Notification.objects.create(user=judge, message=rejection_message)
            
            return Response({'status': 'score rejected'})
        return Response(
            {'error': 'Match cannot have score rejected'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    def _update_stats(self, match):
        """Update tournament standings after match verification"""
        stats1, _ = TournamentStats.objects.get_or_create(
            tournament=match.tournament, team=match.team1
        )
        stats2, _ = TournamentStats.objects.get_or_create(
            tournament=match.tournament, team=match.team2
        )
        
        if match.t1_score > match.t2_score:
            stats1.wins += 1
            stats1.points += 3
            stats2.losses += 1
        elif match.t2_score > match.t1_score:
            stats2.wins += 1
            stats2.points += 3
            stats1.losses += 1
        else:
            stats1.points += 1
            stats2.points += 1
        
        stats1.save()
        stats2.save()
        if match.t1_score > match.t2_score:
            stats1.wins += 1
            stats1.points += 3
            stats2.losses += 1
        elif match.t2_score > match.t1_score:
            stats2.wins += 1
            stats2.points += 3
            stats1.losses += 1
        else:
            stats1.points += 1
            stats2.points += 1
        
        stats1.save()
        stats2.save()


class TournamentStatsViewSet(viewsets.ModelViewSet):
    """API endpoint for tournament stats - Admin only for edit"""
    queryset = TournamentStats.objects.all()
    serializer_class = TournamentStatsSerializer
    permission_classes = [IsAdminOrReadOnly]
    
    def get_queryset(self):
        queryset = TournamentStats.objects.all()
        tournament = self.request.query_params.get('tournament')
        if tournament:
            queryset = queryset.filter(tournament_id=tournament)
        return queryset

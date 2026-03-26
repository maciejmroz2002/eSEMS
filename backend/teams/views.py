from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from core.models import User
from .models import Team, Player, Registration
from .serializers import TeamSerializer, PlayerSerializer, RegistrationSerializer
from core.permissions import CanManageTeam, CanRegisterTeam, CanApproveRegistration


class TeamViewSet(viewsets.ModelViewSet):
    """API endpoint for teams - Team Leader can manage"""
    queryset = Team.objects.all()
    serializer_class = TeamSerializer
    permission_classes = [CanManageTeam]
    
    def get_queryset(self):
        queryset = Team.objects.all()
        sport = self.request.query_params.get('sport')
        if sport:
            queryset = queryset.filter(sport_id=sport)
        name = self.request.query_params.get('name')
        if name:
            queryset = queryset.filter(name__icontains=name)
        return queryset
    
    @action(detail=True, methods=['post'])
    def add_member(self, request, pk=None):
        """Add a member to the team by username"""
        team = self.get_object()
        username = request.data.get('username')
        
        if not username:
            return Response({'error': 'username is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Check if player already exists in team
        if Player.objects.filter(user=user, team=team).exists():
            return Response({'error': 'User is already a member of this team'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Create player
        player = Player.objects.create(user=user, team=team)
        serializer = PlayerSerializer(player)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def remove_member(self, request, pk=None):
        """Remove a member from the team"""
        team = self.get_object()
        player_id = request.data.get('player_id')
        
        if not player_id:
            return Response({'error': 'player_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            player = Player.objects.get(id=player_id, team=team)
        except Player.DoesNotExist:
            return Response({'error': 'Player not found in this team'}, status=status.HTTP_404_NOT_FOUND)
        
        username = player.user.username
        player.delete()
        return Response({'success': f'Player {username} removed from team'}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def update_member_jersey(self, request, pk=None):
        """Update a member's jersey number"""
        team = self.get_object()
        player_id = request.data.get('player_id')
        jersey_number = request.data.get('jersey_number')
        
        if not player_id:
            return Response({'error': 'player_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            player = Player.objects.get(id=player_id, team=team)
        except Player.DoesNotExist:
            return Response({'error': 'Player not found in this team'}, status=status.HTTP_404_NOT_FOUND)
        
        # Check if jersey number is already taken in this team
        if jersey_number and Player.objects.filter(team=team, jersey_number=jersey_number).exclude(id=player_id).exists():
            return Response({'error': 'Jersey number already taken in this team'}, status=status.HTTP_400_BAD_REQUEST)
        
        player.jersey_number = jersey_number if jersey_number else None
        player.save()
        serializer = PlayerSerializer(player)
        return Response(serializer.data, status=status.HTTP_200_OK)


class PlayerViewSet(viewsets.ModelViewSet):
    """API endpoint for players - Team Leader can add/remove"""
    queryset = Player.objects.all()
    serializer_class = PlayerSerializer
    permission_classes = [CanManageTeam]
    
    def get_queryset(self):
        queryset = Player.objects.all()
        team = self.request.query_params.get('team')
        if team:
            queryset = queryset.filter(team_id=team)
        user = self.request.query_params.get('user')
        if user:
            queryset = queryset.filter(user_id=user)
        return queryset


class RegistrationViewSet(viewsets.ModelViewSet):
    """API endpoint for registrations - Team Leader registers, Organizer approves"""
    queryset = Registration.objects.all()
    serializer_class = RegistrationSerializer
    
    def get_permissions(self):
        if self.action in ['create']:
            return [CanRegisterTeam()]
        elif self.action in ['update', 'partial_update', 'destroy']:
            return [CanApproveRegistration()]
        elif self.action in ['list', 'retrieve']:
            # Allow organizers to view/list registrations for approval
            return [CanApproveRegistration()]
        return [IsAuthenticated()]
    
    def get_queryset(self):
        queryset = Registration.objects.all()
        event = self.request.query_params.get('event')
        if event:
            queryset = queryset.filter(event_id=event)
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        user = self.request.query_params.get('user')
        if user:
            queryset = queryset.filter(user_id=user)
        return queryset
    
    def perform_create(self, serializer):
        # Validate that players can only register for non-team sports
        event = serializer.validated_data.get('event')
        user = self.request.user
        
        # Get user's effective role (considering approval status)
        from core.permissions import get_effective_role
        role = get_effective_role(user)
        
        if role == 'player':
            # Players can only register for non-team sports
            if event.sport.is_team_sport:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied(
                    "Players cannot register for team sports. Only team leaders can register teams."
                )
        
        # Auto-set user to current user
        serializer.save(user=user)

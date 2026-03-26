"""
Role-based permission classes for eSEMS.
Based on the approved permissions matrix.

KEY LOGIC: If a user is NOT approved (is_approved=False), they are treated as a VIEWER
regardless of their actual role. This allows pending users to login with limited access.
"""
from rest_framework import permissions


def get_effective_role(user):
    """
    Get the user's effective role.
    If not approved, they're treated as viewer.
    """
    if not user.is_authenticated:
        return None
    if not user.is_approved and user.role != 'admin':
        return 'viewer'  # Unapproved users have viewer permissions only
    return user.role


class IsAdmin(permissions.BasePermission):
    """Full access to everything"""
    def has_permission(self, request, view):
        role = get_effective_role(request.user)
        return role == 'admin' or (request.user.is_authenticated and request.user.is_superuser)


class IsOrganizer(permissions.BasePermission):
    """Can create/edit events, verify matches"""
    def has_permission(self, request, view):
        role = get_effective_role(request.user)
        return role in ['admin', 'organizer']


class IsJudge(permissions.BasePermission):
    """Can enter match results"""
    def has_permission(self, request, view):
        role = get_effective_role(request.user)
        return role in ['admin', 'judge']


class IsTeamLeader(permissions.BasePermission):
    """Can manage their own team and players"""
    def has_permission(self, request, view):
        role = get_effective_role(request.user)
        return role in ['admin', 'team_leader']


class IsPlayer(permissions.BasePermission):
    """Can view and edit own profile"""
    def has_permission(self, request, view):
        role = get_effective_role(request.user)
        return role in ['admin', 'player']


class IsAuthenticated(permissions.BasePermission):
    """Any authenticated user (including viewer)"""
    def has_permission(self, request, view):
        return request.user.is_authenticated


class IsAdminOrReadOnly(permissions.BasePermission):
    """Admin can do anything, others can only read"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role == 'admin' or (request.user.is_authenticated and request.user.is_superuser)


class IsOrganizerOrReadOnly(permissions.BasePermission):
    """Organizer can create/edit, others can only read"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role in ['admin', 'organizer']


class CanManageEvents(permissions.BasePermission):
    """Admin and Organizer can manage events"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role in ['admin', 'organizer']
    
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        if role == 'admin':
            return True
        # Organizer can only edit their own events
        return role == 'organizer' and obj.organizer == request.user


class CanManageTournaments(permissions.BasePermission):
    """Admin and Organizer can manage tournaments through their events"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role in ['admin', 'organizer']
    
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        if role == 'admin':
            return True
        # Organizer can only edit tournaments for their own events
        return role == 'organizer' and obj.event.organizer == request.user


class CanManageTeam(permissions.BasePermission):
    """Admin and Team Leader can manage teams"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role in ['admin', 'team_leader', 'organizer']


class CanEnterMatchResults(permissions.BasePermission):
    """Judge can enter results, Organizer can verify"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role in ['admin', 'judge', 'organizer']


class CanVerifyMatch(permissions.BasePermission):
    """Only Admin and Organizer can verify matches"""
    def has_permission(self, request, view):
        role = get_effective_role(request.user)
        return role in ['admin', 'organizer']


class CanRegisterTeam(permissions.BasePermission):
    """
    Team Leader can register for team sports.
    Players can register for individual (non-team) sports.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        # Admin and team leaders can always register
        if role in ['admin', 'team_leader']:
            return True
        # Players can register for non-team sports (checked in view)
        if role == 'player':
            return True
        return False


class CanApproveRegistration(permissions.BasePermission):
    """Admin and Organizer can approve registrations"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        role = get_effective_role(request.user)
        return role in ['admin', 'organizer']

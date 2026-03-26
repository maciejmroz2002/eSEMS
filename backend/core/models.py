from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom User model - matches spec: id, name, email, role
    """
    class Role(models.TextChoices):
        ADMIN = 'admin', 'Administrator'
        ORGANIZER = 'organizer', 'Organizer'
        JUDGE = 'judge', 'Judge/Referee'
        TEAM_LEADER = 'team_leader', 'Team Leader'
        PLAYER = 'player', 'Player'
        VIEWER = 'viewer', 'Viewer'
    
    class ApprovalStatus(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
    
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.VIEWER,
    )
    
    approval_status = models.CharField(
        max_length=20,
        choices=ApprovalStatus.choices,
        default=ApprovalStatus.APPROVED,
        help_text="Approval status for the user's role request"
    )
    
    @property
    def is_approved(self):
        """Backward compatibility property"""
        return self.approval_status == self.ApprovalStatus.APPROVED
    
    def __str__(self):
        if self.approval_status == self.ApprovalStatus.PENDING:
            status = " [PENDING]"
        elif self.approval_status == self.ApprovalStatus.REJECTED:
            status = " [REJECTED]"
        else:
            status = ""
        return f"{self.username} ({self.get_role_display()}){status}"
    
    def save(self, *args, **kwargs):
        if self.pk is None:  # New user
            if self.role == self.Role.VIEWER:
                self.approval_status = self.ApprovalStatus.APPROVED
            elif self.role != self.Role.ADMIN:
                self.approval_status = self.ApprovalStatus.PENDING
        super().save(*args, **kwargs)


class Sport(models.Model):
    """Sport entity - spec: id, name"""
    name = models.CharField(max_length=100, unique=True)
    is_team_sport = models.BooleanField(
        default=True,
        help_text="If True, only team leaders can register. If False, players can register individually."
    )
    
    def __str__(self):
        return self.name
    
    class Meta:
        ordering = ['name']


class Notification(models.Model):
    """Notification entity - spec: id, user_id, message, status"""
    class Status(models.TextChoices):
        UNREAD = 'unread', 'Unread'
        READ = 'read', 'Read'
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.UNREAD)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"To {self.user.username}: {self.message[:50]}"
    
    class Meta:
        ordering = ['-created_at']


class EventSubscription(models.Model):
    """Track which users are registered for which events"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='event_subscriptions')
    event = models.ForeignKey('events.Event', on_delete=models.CASCADE, related_name='subscribers')
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.user.username} -> {self.event.name}"
    
    class Meta:
        ordering = ['-created_at']
        unique_together = [('user', 'event')]

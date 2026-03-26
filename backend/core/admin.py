from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Sport, Notification


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['username', 'email', 'role', 'approval_status', 'is_staff', 'is_active']
    list_filter = ['role', 'approval_status', 'is_staff', 'is_active']
    search_fields = ['username', 'email']
    ordering = ['username']
    list_editable = ['approval_status']  
    
    # Add role and approval to the fieldsets
    fieldsets = BaseUserAdmin.fieldsets + (
        ('eSEMS Role & Approval', {'fields': ('role', 'approval_status')}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('eSEMS Role & Approval', {'fields': ('role', 'approval_status')}),
    )
    
    # Admin actions for bulk approval/rejection
    actions = ['approve_users', 'reject_users', 'set_pending']
    
    @admin.action(description='Approve selected users')
    def approve_users(self, request, queryset):
        count = queryset.update(approval_status='approved')
        self.message_user(request, f'{count} user(s) approved.')
    
    @admin.action(description='Reject selected users')
    def reject_users(self, request, queryset):
        count = queryset.update(approval_status='rejected')
        self.message_user(request, f'{count} user(s) rejected.')
    
    @admin.action(description='Set selected users to pending')
    def set_pending(self, request, queryset):
        count = queryset.update(approval_status='pending')
        self.message_user(request, f'{count} user(s) set to pending.')


@admin.register(Sport)
class SportAdmin(admin.ModelAdmin):
    list_display = ['id', 'name']
    search_fields = ['name']


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'message_preview', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['user__username', 'message']
    
    def message_preview(self, obj):
        return obj.message[:50] + '...' if len(obj.message) > 50 else obj.message
    message_preview.short_description = 'Message'

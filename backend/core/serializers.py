from rest_framework import serializers
from .models import User, Sport, Notification


class UserSerializer(serializers.ModelSerializer):
    is_approved = serializers.BooleanField(read_only=True)  # Computed property
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'approval_status', 'is_approved']
        read_only_fields = ['id', 'is_approved']  # approval_status can be modified by admin


class SportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sport
        fields = ['id', 'name', 'is_team_sport']


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'message', 'status', 'created_at']
        read_only_fields = ['id', 'created_at']

from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework import generics, permissions, status, serializers
from rest_framework.response import Response
from .models import User, Notification
from .serializers import UserSerializer


class CustomTokenObtainPairView(TokenObtainPairView):
    """Token view - allows login for all users (approved or not)"""
    pass  # No special validation - everyone can login


class RegisterView(generics.CreateAPIView):
    """Public user registration endpoint with role selection"""
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    
    class RegisterSerializer(serializers.ModelSerializer):
        password = serializers.CharField(write_only=True, min_length=6)
        role = serializers.ChoiceField(
            choices=[
                ('viewer', 'Viewer'),
                ('player', 'Player'),
                ('team_leader', 'Team Leader'),
                ('judge', 'Judge/Referee'),
                ('organizer', 'Organizer'),
            ],
            default='viewer'
        )
        
        class Meta:
            model = User
            fields = ['id', 'username', 'email', 'password', 'first_name', 'last_name', 'role']
            extra_kwargs = {
                'email': {'required': True},
            }
        
        def create(self, validated_data):
            role = validated_data.get('role', 'viewer')
            
            # Create user with selected role
            user = User.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                role=role,
                # is_approved is set automatically in User.save()
            )
            
            # Welcome notification for all users
            Notification.objects.create(
                user=user,
                message=f"Welcome to eSEMS, {user.username}! 🎉 Thank you for joining our sports event management system. "
                       f"Explore events, check standings, and stay updated with the latest matches!"
            )
            
            # If non-viewer role, create notification about pending status
            if role != 'viewer' and not user.is_approved:
                Notification.objects.create(
                    user=user,
                    message=f"📋 Your request to become a {user.get_role_display()} is pending approval. "
                           f"Until approved, you have Viewer access only. An administrator will review your request soon."
                )
            
            return user
    
    serializer_class = RegisterSerializer
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Prepare response message based on approval status
        if user.is_approved:
            message = 'Registration successful! You can now login.'
        else:
            message = (f'Registration successful! Your request to become a {user.get_role_display()} '
                      f'is pending approval. You can login now with Viewer access.')
        
        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role,
            'is_approved': user.is_approved,
            'message': message
        }, status=status.HTTP_201_CREATED)


urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]

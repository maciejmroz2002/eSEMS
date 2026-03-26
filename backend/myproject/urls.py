"""
URL configuration for myproject project.
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic import TemplateView

urlpatterns = [
    # Django Admin
    path('admin/', admin.site.urls),
    
    # REST API endpoints
    path('api/', include('core.urls')),
    path('api/', include('events.urls')),
    path('api/', include('teams.urls')),
    path('api/', include('matches.urls')),
    path('api/auth/', include('core.auth_urls')),
    
    # Simple admin frontend
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
]

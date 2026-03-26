from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import EventViewSet, TournamentViewSet

router = DefaultRouter()
router.register(r'events', EventViewSet)
router.register(r'tournaments', TournamentViewSet)

urlpatterns = [
    path('', include(router.urls)),
]

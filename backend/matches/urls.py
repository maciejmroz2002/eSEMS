from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MatchViewSet, TournamentStatsViewSet

router = DefaultRouter()
router.register(r'matches', MatchViewSet)
router.register(r'standings', TournamentStatsViewSet)

urlpatterns = [
    path('', include(router.urls)),
]

from django.contrib import admin
from .models import Team, Player, Registration


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'sport', 'player_count']
    list_filter = ['sport']
    search_fields = ['name']
    
    def player_count(self, obj):
        return obj.players.count()
    player_count.short_description = 'Players'


@admin.register(Player)
class PlayerAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'team', 'jersey_number']
    list_filter = ['team__sport', 'team']
    search_fields = ['user__username', 'team__name']


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'event', 'status']
    list_filter = ['status', 'event']
    search_fields = ['user__username', 'event__name']
    list_editable = ['status']  # Quick status change

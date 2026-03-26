from django.contrib import admin
from .models import Event, Tournament


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'date', 'location', 'sport', 'category', 'organizer']
    list_filter = ['sport', 'category', 'date']
    search_fields = ['name', 'location']
    date_hierarchy = 'date'
    ordering = ['-date']


@admin.register(Tournament)
class TournamentAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'event']
    list_filter = ['event__sport']
    search_fields = ['name', 'event__name']

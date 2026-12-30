from django.urls import path

from .views import (
    AIChatView,
    ConversationDetailView,
    ConversationListView,
    GenerateNutritionView,
    GenerateWorkoutView,
    SavedNutritionDeleteView,
    SavedNutritionListCreateView,
    SavedWorkoutDeleteView,
    SavedWorkoutListCreateView,
)

app_name = "ai_assistant"

urlpatterns = [
    path("chat/", AIChatView.as_view(), name="chat"),
    path("conversations/", ConversationListView.as_view(), name="conversation-list"),
    path("conversations/<int:pk>/", ConversationDetailView.as_view(), name="conversation-detail"),
    path("generate-workout/", GenerateWorkoutView.as_view(), name="generate-workout"),
    path("generate-nutrition/", GenerateNutritionView.as_view(), name="generate-nutrition"),
    path("saved-workouts/", SavedWorkoutListCreateView.as_view(), name="saved-workout-list-create"),
    path("saved-workouts/<int:pk>/", SavedWorkoutDeleteView.as_view(), name="saved-workout-detail"),
    path("saved-nutrition/", SavedNutritionListCreateView.as_view(), name="saved-nutrition-list-create"),
    path("saved-nutrition/<int:pk>/", SavedNutritionDeleteView.as_view(), name="saved-nutrition-detail"),
]

from django.urls import path

from .views import TrainerDetailView, TrainerListCreateView, TrainerMeView

app_name = "trainers"

urlpatterns = [
    path("me/", TrainerMeView.as_view(), name="trainer-me"),
    path("", TrainerListCreateView.as_view(), name="trainer-list-create"),
    path("<int:pk>/", TrainerDetailView.as_view(), name="trainer-detail"),
]

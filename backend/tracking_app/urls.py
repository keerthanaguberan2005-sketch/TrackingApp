from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include


def api_root(request):
    return JsonResponse({
        'message': 'Daily Hours Tracking API is running.',
        'frontend': 'http://localhost:3000',
        'endpoints': [' /api/auth/register', ' /api/auth/login', ' /api/timesheets', ' /api/reports/daily']
    })


urlpatterns = [
    path('', api_root, name='root'),
    path('admin/', admin.site.urls),
    path('api/', include('api.urls')),
]

package com.newreactapp

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.location.Location
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.annotation.NonNull
import androidx.annotation.Nullable
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.Data
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequest
import androidx.work.WorkManager
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.util.Locale
import java.util.concurrent.TimeUnit
import java.util.Calendar
import java.util.Date
import androidx.work.ExistingWorkPolicy

class LocationTrackingService : Service() {

    private val TAG = "LocationTrackingService"
    private val CHANNEL_ID = "LocationTrackingChannel"
    private val NOTIFICATION_ID = 12345
    private lateinit var fusedLocationClient: FusedLocationProviderClient
    private lateinit var locationCallback: LocationCallback
    private lateinit var locationRequest: LocationRequest
    private lateinit var okHttpClient: OkHttpClient
    private lateinit var notificationManager: NotificationManager 
    private lateinit var notificationBuilder: NotificationCompat.Builder
    private var timeInForegroundService: Long = 0L
    private var currentLocation: Location? = null
    private val handler = Handler(Looper.getMainLooper())
    private val updateNotificationRunnable = object : Runnable {
        override fun run() {
            timeInForegroundService++
            handler.postDelayed(this, 1000)
        }
    }

    private val BASE_API_URL ="https://api.vardanrealty.com/api/app"
    private val ADD_STAFF_LOCATION_ENDPOINT = "/add-staff-location"
    private val AUTO_STAFF_CHECKOUT = "/auto-checkout"

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "LocationTrackingService onCreate")
        notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        createNotificationChannel()
        notificationBuilder = createNotificationBuilder()
        startForeground(NOTIFICATION_ID, notificationBuilder.build())
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)
        createLocationRequest()
        createLocationCallback()
        okHttpClient = OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .writeTimeout(10, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()
        handler.post(updateNotificationRunnable)
        timeCheckerHandler.post(timeCheckerRunnable)
    }
    private val timeCheckerHandler = Handler(Looper.getMainLooper())
    private val timeCheckerRunnable = object : Runnable {
        override fun run() {
            val calendar = Calendar.getInstance()
            val hour = calendar.get(Calendar.HOUR_OF_DAY)
            val minute = calendar.get(Calendar.MINUTE)
            val today = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(calendar.time)
            if (hour == 23 && (minute == 59 || minute == 58 || minute == 57 || minute == 56)) {
                callAutoCheckout()
            }
            timeCheckerHandler.postDelayed(this, 60000L)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "LocationTrackingService onStartCommand")
        startLocationUpdates()
        return START_STICKY
    }

    @Nullable
    override fun onBind(intent: Intent?): IBinder? {
        return null
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val serviceChannel = NotificationChannel(
                CHANNEL_ID,
                "Location Tracking Service Channel",
                NotificationManager.IMPORTANCE_MIN
            ).apply {
                description = "This channel is used for background location tracking."
                setSound(null, null)
                enableVibration(false)
                enableLights(false)
                lockscreenVisibility = Notification.VISIBILITY_SECRET
            }
            notificationManager.createNotificationChannel(serviceChannel)
        }
    }

    private fun createNotificationBuilder(): NotificationCompat.Builder {
        val notificationIntent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this,
            0, notificationIntent, PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Vardan")
            .setSmallIcon(R.drawable.transparent_icon)
            .setContentIntent(pendingIntent)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setOngoing(true)
            .setSilent(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
    }
    private fun formatTime(totalSeconds: Long): String {
        val hours = totalSeconds / 3600
        val minutes = (totalSeconds % 3600) / 60
        val seconds = totalSeconds % 60
        return String.format(Locale.getDefault(), "%02d:%02d:%02d", hours, minutes, seconds)
    }
    private fun createLocationRequest() {
        locationRequest = LocationRequest.Builder(
            Priority.PRIORITY_HIGH_ACCURACY,
            300000L // ← 300,000 ms = 5 minutes
        )
        .setMinUpdateIntervalMillis(300000L) // ← 300,000 ms = 5 minutes
        .setWaitForAccurateLocation(false)
        .build()
    }

    private fun createLocationCallback() {
        locationCallback = object : LocationCallback() {
            override fun onLocationResult(@NonNull locationResult: LocationResult) {
                if (locationResult == null) {
                    Log.w(TAG, "Location result is null.")
                    return
                }
                for (location in locationResult.locations) {
                    if (location != null) {
                        Log.d(TAG, "Location Update: Lat ${location.latitude}, Lng ${location.longitude}")
                        currentLocation = location
                        sendLocationToReactNative(location) 
                        sendLocationToBackend(location) 
                    }
                    val now = System.currentTimeMillis()
                    val calendar = java.util.Calendar.getInstance()
                    calendar.timeInMillis = now
                    val hour = calendar.get(Calendar.HOUR_OF_DAY)
                    val minute = calendar.get(Calendar.MINUTE)
                    val second = calendar.get(Calendar.SECOND)
                }
            }
        }
    }

    private fun sendLocationToReactNative(location: Location) {
        try {
            val json = JSONObject().apply {
                put("latitude", String.format(Locale.getDefault(), "%.12f", location.latitude))
                put("longitude", String.format(Locale.getDefault(), "%.12f", location.longitude))
                put("accuracy", location.accuracy)
                put("timestamp", location.time)
            }
            LocationModule.sendEvent("onLocationUpdate", json.toString())
        } catch (e: JSONException) {
            Log.e(TAG, "Error converting location to JSON: ${e.message}")
        }
    }

    /**
     * Sends location data to your Laravel backend API.
     */
    private fun sendLocationToBackend(location: Location) {
        val sharedPrefs = getSharedPreferences("NTWG", Context.MODE_PRIVATE)
        val userId = sharedPrefs.getString("user_id", null)
        val uuid = sharedPrefs.getString("user_uuid", null)
        val name = sharedPrefs.getString("user_name", null)
        val authToken = sharedPrefs.getString("auth_token", null)
        Log.d(TAG, "SharedPreferences data - userId: $userId, uuid: $uuid, name: $name, authToken (first 5 chars): ${authToken?.take(5)}")
        if (userId == null || uuid == null || name == null || authToken == null || authToken.isEmpty()) {
            Log.e(TAG, "User data (userId, uuid, name) or auth_token not found in SharedPreferences. Cannot send location.")
            return
        }
        val jsonMediaType = "application/json; charset=utf-8".toMediaType()
        val jsonBody = JSONObject().apply {
            put("uuid", uuid)
            put("name", name)
            put("latitude", String.format(Locale.getDefault(), "%.12f", location.latitude))
            put("longitude", String.format(Locale.getDefault(), "%.12f", location.longitude))
            put("accuracy", location.accuracy)
            put("timestamp", location.time)
        }.toString()

        val request = Request.Builder()
            .url("$BASE_API_URL$ADD_STAFF_LOCATION_ENDPOINT")
            .post(jsonBody.toRequestBody(jsonMediaType))
            .addHeader("Authorization", "Bearer $authToken")
            .build()

        okHttpClient.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                Log.e(TAG, "Failed to send location to backend: ${e.message}", e)
            }

            override fun onResponse(call: Call, response: Response) {
                response.use {
                    if (response.code == 401) {
                        Log.e(TAG, "API call unauthorized (401). Token might be expired or invalid. Stopping service.")
                        stopLocationUpdates()
                        stopSelf()
                        LocationModule.sendEvent("onAuthError", "Unauthorized")
                        return
                    } else if (!response.isSuccessful) {
                        Log.e(TAG, "Failed to send location. Server responded with ${response.code}: ${response.body?.string()}")
                    } else {
                        Log.d(TAG, "Location sent successfully to backend. Response: ${response.body?.string()}")
                    }
                }
            }
        })
    }

    private fun startLocationUpdates() {
        if (ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED &&
            ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            Log.e(TAG, "Location permissions not granted. Cannot start updates.")
            return
        }
        fusedLocationClient.requestLocationUpdates(locationRequest, locationCallback, Looper.getMainLooper())
            .addOnSuccessListener { Log.d(TAG, "Location updates started successfully.") }
            .addOnFailureListener { e -> Log.e(TAG, "Failed to start location updates: ${e.message}") }
    }

    private fun stopLocationUpdates() {
        if (::fusedLocationClient.isInitialized && ::locationCallback.isInitialized) {
            fusedLocationClient.lastLocation
                .addOnSuccessListener { location ->
                    if (location != null) {
                        sendLocationToBackend(location)
                        sendLocationToReactNative(location)
                    }
                    fusedLocationClient.removeLocationUpdates(locationCallback)
                        .addOnSuccessListener { Log.d(TAG, "Location updates stopped successfully.") }
                        .addOnFailureListener { e -> Log.e(TAG, "Failed to stop location updates: ${e.message}") }
                }
                .addOnFailureListener { e ->
                    Log.e(TAG, "Failed to get last location: ${e.message}")
                    fusedLocationClient.removeLocationUpdates(locationCallback)
                        .addOnSuccessListener { Log.d(TAG, "Location updates stopped successfully (no last location).") }
                        .addOnFailureListener { ex -> Log.e(TAG, "Failed to stop location updates: ${ex.message}") }
                }
        }
    }

    override fun onDestroy() {
        Log.d(TAG, "LocationTrackingService onDestroy")
        stopLocationUpdates()
        timeCheckerHandler.removeCallbacks(timeCheckerRunnable)
        stopForeground(true)
        super.onDestroy()
    }

    private fun callAutoCheckout() {
        val sharedPrefs = getSharedPreferences("NTWG", Context.MODE_PRIVATE)
        val userId = sharedPrefs.getString("user_id", null)
        val authToken = sharedPrefs.getString("auth_token", null)
        if (userId.isNullOrEmpty() || authToken.isNullOrEmpty()) {
            Log.e(TAG, "User credentials missing. Cannot schedule auto-checkout.")
            return
        }
        val dateFormat = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssZ", Locale.getDefault())
        val scheduledDateTime = dateFormat.format(Date())
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        val inputData = Data.Builder()
            .putString("user_id", userId)
            .putString("auth_token", authToken)
            .putString("date_time", scheduledDateTime)
            .build()
        val autoCheckoutRequest = OneTimeWorkRequest.Builder(AutoCheckoutWorker::class.java)
            .setConstraints(constraints)
            .setInputData(inputData)
            .addTag("AUTO_CHECKOUT_DAILY")
            .setBackoffCriteria(
                BackoffPolicy.LINEAR,
                10000L,
                TimeUnit.MILLISECONDS
            )
            .build()
        WorkManager.getInstance(applicationContext).enqueueUniqueWork(
            "AutoCheckoutJob",
            ExistingWorkPolicy.KEEP,
            autoCheckoutRequest
        )
        Log.d(TAG, "Auto Checkout Work successfully enqueued for $scheduledDateTime. Shutting down service.")
        timeCheckerHandler.removeCallbacks(timeCheckerRunnable)
        stopLocationUpdates() 
        stopForeground(true)
        stopSelf()
    }
}
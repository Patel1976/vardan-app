package com.newreactapp

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import android.location.LocationManager
import androidx.annotation.NonNull
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONException
import org.json.JSONObject
import com.google.android.gms.common.api.ResolvableApiException
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.LocationSettingsRequest
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.Priority

class LocationModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    init {
        Companion.reactContext = reactContext
    }
    companion object {
        private var reactContext: ReactApplicationContext? = null
        private const val TAG = "LocationModule"
        private const val FINE_LOCATION_REQUEST_CODE = 1001
        private const val BACKGROUND_LOCATION_REQUEST_CODE = 1002
        private const val POST_NOTIFICATIONS_REQUEST_CODE = 1003
        private const val BATTERY_OPTIMIZATION_REQUEST_CODE = 1004
        private const val PERMISSION_REQUEST_CODE = 1005

        @JvmStatic
        fun sendEvent(eventName: String, params: String) {
            if (reactContext != null && reactContext!!.hasActiveCatalystInstance()) {
                try {
                    reactContext!!
                        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                        .emit(eventName, JSONObject(params).toString())
                } catch (e: JSONException) {
                    Log.e(TAG, "Error sending event to JS: ${e.message}")
                }
            } else {
                Log.w(TAG, "React context not available or not active. Cannot send event: $eventName")
            }
        }
    }
    @NonNull
    override fun getName(): String {
        return "LocationModule"
    }
    @ReactMethod
    fun startLocationService() {
        Log.d(TAG, "startLocationService called from JS")
        val currentActivity = currentActivity
        if (currentActivity == null) {
            Log.e(TAG, "Current activity is null, cannot start service.")
            return
        }
        val serviceIntent = Intent(currentActivity, LocationTrackingService::class.java)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                currentActivity.startForegroundService(serviceIntent)
            } else {
                currentActivity.startService(serviceIntent)
            }
            Log.d(TAG, "LocationTrackingService started1.")
        } catch (e: Exception) {
            Log.e(TAG, "Error starting LocationTrackingService: ${e.message}")
        }
    }
    @ReactMethod
    fun stopLocationService() {
        Log.d(TAG, "stopLocationService called from JS")
        val currentActivity = currentActivity
        if (currentActivity == null) {
            Log.e(TAG, "Current activity is null, cannot stop service.")
            return
        }
        val serviceIntent = Intent(currentActivity, LocationTrackingService::class.java)
        currentActivity.stopService(serviceIntent)
        Log.d(TAG, "LocationTrackingService stopped.")
    }
    @ReactMethod
    fun requestAllLocationPermissions(promise: Promise) {
        val currentActivity = currentActivity ?: run {
            promise.reject("E_ACTIVITY_NULL", "Current activity is null.")
            return
        }
        val fineLocationGranted = ContextCompat.checkSelfPermission(
            currentActivity, Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarseLocationGranted = ContextCompat.checkSelfPermission(
            currentActivity, Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val backgroundLocationGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContextCompat.checkSelfPermission(
                currentActivity, Manifest.permission.ACCESS_BACKGROUND_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
        } else true
        val notificationGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                currentActivity, Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else true
        val missingPermissions = mutableListOf<String>()
        if (!fineLocationGranted) missingPermissions.add(Manifest.permission.ACCESS_FINE_LOCATION)
        if (!coarseLocationGranted) missingPermissions.add(Manifest.permission.ACCESS_COARSE_LOCATION)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && !backgroundLocationGranted)
            missingPermissions.add(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !notificationGranted)
            missingPermissions.add(Manifest.permission.POST_NOTIFICATIONS)
        if (missingPermissions.isNotEmpty()) {
            ActivityCompat.requestPermissions(currentActivity, missingPermissions.toTypedArray(), PERMISSION_REQUEST_CODE)
            promise.resolve(false)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && !backgroundLocationGranted) {
            Log.w(TAG, "Background location permission missing. Redirecting to settings.")
            openAppSettings()
            promise.resolve(false)
            return
        }
        promise.resolve(true)
    }
    private fun openAppSettings() {
        val currentActivity = currentActivity ?: return
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
        val uri = Uri.fromParts("package", currentActivity.packageName, null)
        intent.data = uri
        currentActivity.startActivity(intent)
    }
    @ReactMethod
    fun requestBatteryOptimizationExemption(promise: Promise) {
        val currentActivity = currentActivity
        if (currentActivity == null) {
            promise.reject("E_ACTIVITY_NULL", "Current activity is null.")
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val powerManager = currentActivity.getSystemService(Context.POWER_SERVICE) as PowerManager
            val packageName = currentActivity.packageName
            if (!powerManager.isIgnoringBatteryOptimizations(packageName)) {
                val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                intent.data = Uri.parse("package:$packageName")
                currentActivity.startActivityForResult(intent, BATTERY_OPTIMIZATION_REQUEST_CODE)
                promise.resolve(false)
            } else {
                promise.resolve(true)
            }
        } else {
            promise.resolve(true)
        }
    }

    @ReactMethod
    fun requestNotificationPermission(promise: Promise) {
        val currentActivity = currentActivity
        if (currentActivity == null) {
            promise.reject("E_ACTIVITY_NULL", "Current activity is null.")
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ActivityCompat.requestPermissions(
                currentActivity,
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                POST_NOTIFICATIONS_REQUEST_CODE
            )
            promise.resolve(true)
        } else {
            promise.resolve(true)
        }
    }
    
    @ReactMethod
    fun saveUserDataToPrefs(userId: String, uuid: String, name: String, authToken: String) {
        val prefs = reactApplicationContext.getSharedPreferences("NTWG", Context.MODE_PRIVATE)
        with(prefs.edit()) {
            putString("user_id", userId)
            putString("user_uuid", uuid)
            putString("user_name", name)
            putString("auth_token", authToken)
            apply()
        }
        Log.d(TAG, "User data and token saved to SharedPreferences: $userId, $uuid, $name, Token: ${authToken.take(5)}...")
    }

    @ReactMethod
    fun clearUserDataPrefs() {
        val prefs = reactApplicationContext.getSharedPreferences("NTWG", Context.MODE_PRIVATE)
        with(prefs.edit()) {
            clear()
            apply()
        }
        Log.d(TAG, "All user data cleared from SharedPreferences.")
    }

    @ReactMethod
    fun requestStartupPermissions(promise: Promise) {
        val currentActivity = currentActivity
        if (currentActivity == null) {
            promise.reject("E_ACTIVITY_NULL", "Current activity is null.")
            return
        }
        val permissionsToRequest = mutableListOf<String>()
        if (ContextCompat.checkSelfPermission(currentActivity, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            permissionsToRequest.add(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        if (ContextCompat.checkSelfPermission(currentActivity, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            permissionsToRequest.add(Manifest.permission.ACCESS_COARSE_LOCATION)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(currentActivity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            permissionsToRequest.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (permissionsToRequest.isNotEmpty()) {
            ActivityCompat.requestPermissions(currentActivity, permissionsToRequest.toTypedArray(), FINE_LOCATION_REQUEST_CODE)
            promise.resolve("Requested startup permissions.")
        } else {
            promise.resolve("All startup permissions granted.")
        }
    }
    private fun isLocationEnabled(context: Context): Boolean {
        val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        return locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
            locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    }
    @ReactMethod
    fun promptEnableLocation(promise: Promise) {
        val currentActivity = currentActivity ?: run {
            promise.reject("E_ACTIVITY_NULL", "Current activity is null.")
            return
        }
        // Use existing helper function
        if (isLocationEnabled(currentActivity)) {
            promise.resolve(true)
            return
        }
        // Build a LocationRequest for high accuracy
        val locationRequest = com.google.android.gms.location.LocationRequest.Builder(
            Priority.PRIORITY_HIGH_ACCURACY,
            300000L // 5 minutes
        ).build()
        val builder = LocationSettingsRequest.Builder()
            .addLocationRequest(locationRequest)
            .setAlwaysShow(true) // Show dialog even if settings are partially satisfied
        val client = LocationServices.getSettingsClient(currentActivity)
        val task = client.checkLocationSettings(builder.build())
        task.addOnSuccessListener {
            // User has enabled required location settings
            promise.resolve(true)
        }
        task.addOnFailureListener { e ->
            if (e is ResolvableApiException) {
                try {
                    // Show system dialog to enable location
                    e.startResolutionForResult(currentActivity, 1001)
                    promise.resolve(false) // User prompted, not yet enabled
                } catch (sendEx: Exception) {
                    promise.reject("E_RESOLUTION_FAILED", "Failed to prompt location settings.")
                }
            } else {
                promise.reject("E_LOCATION_DISABLED", "Location settings are inadequate.")
            }
        }
    }
}
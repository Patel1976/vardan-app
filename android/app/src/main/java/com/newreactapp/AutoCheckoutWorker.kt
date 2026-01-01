package com.newreactapp

import android.content.Context
import android.util.Log
import androidx.work.Worker
import androidx.work.WorkerParameters
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.MediaType.Companion.toMediaType
import java.util.Date
import java.util.Locale
import java.text.SimpleDateFormat
import java.util.concurrent.TimeUnit

class AutoCheckoutWorker(context: Context, params: WorkerParameters) :
    Worker(context, params) {
    private val TAG = "AutoCheckoutWorker"
    override fun doWork(): Result {
        val sharedPrefs = applicationContext.getSharedPreferences("NTWG", Context.MODE_PRIVATE)
        val userId = inputData.getString("user_id") 
        val authToken = inputData.getString("auth_token") 
        val scheduledDateTime = inputData.getString("date_time")
        if (userId.isNullOrEmpty() || authToken.isNullOrEmpty() || scheduledDateTime.isNullOrEmpty()) {
            Log.e(TAG, "Input data missing (user_id, auth_token, or date_time). Auto checkout failed permanently.")
            return Result.failure()
        }
        val client = OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .writeTimeout(10, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()
        val jsonMediaType = "application/json; charset=utf-8".toMediaType()
        val jsonBody = """
            {
                "user_id": "$userId",
                "date_time": "$scheduledDateTime"
            }
        """.trimIndent()
        val request = Request.Builder()
            .url("https://api.vardanrealty.com/api/app/auto-checkout")
            .post(jsonBody.toRequestBody(jsonMediaType))
            .addHeader("Authorization", "Bearer $authToken")
            .build()
        return try {
            val response = client.newCall(request).execute()
            if (response.isSuccessful) {
                Log.d(TAG, "Auto checkout API call succeeded for intended time: $scheduledDateTime.")
                Result.success()
            } else if (response.code == 401) {
                Log.e(TAG, "Auto checkout failed: Unauthorized (401). Failing permanently.")
                Result.failure()
            } else {
                Log.w(TAG, "Auto checkout failed: ${response.code}. Retrying.")
                Result.retry()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Auto checkout failed due to network error: ${e.message}. Retrying.")
            Result.retry()
        }
    }
}
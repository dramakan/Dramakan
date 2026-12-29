package com.vybe.app;

import android.Manifest;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicInteger;

public class MainActivity extends BridgeActivity {

    private static final String CHANNEL_ID = "vybe_native_alerts";
    private static final int REQ_POST_NOTIFICATIONS = 1001;
    private static final String[] UPDATE_URLS = new String[] {
        "https://itsvybe.site/app-version.json",
        "https://raw.githubusercontent.com/dramakan/Dramakan/main/app-version.json"
    };

    private final AtomicInteger notifIdCounter = new AtomicInteger(2000);
    private long activeDownloadId = -1L;
    private BroadcastReceiver downloadReceiver;

    private volatile String pendingUpdateVersion = null;
    private volatile String pendingUpdateUrl = null;
    private volatile String pendingUpdateNotes = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        createNotificationChannel();
        requestNotificationPermissionIfNeeded();
        registerApkDownloadReceiver();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new VybeAndroidBridge(), "VybeAndroid");
            this.bridge.addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    injectVybeNativeBridge(webView);
                }
            });
        }

        handleIncomingIntent(getIntent());
        checkForUpdatesInBackground(false);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (downloadReceiver != null) {
            try {
                unregisterReceiver(downloadReceiver);
            } catch (Exception ignored) {}
        }
    }

    private String getAppVersionName() {
        try {
            PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
            return pInfo.versionName != null ? pInfo.versionName : "1.0.0";
        } catch (Exception e) {
            return "1.0.0";
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "VYBE Updates & Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Native notifications for VYBE app updates, new drops, and alerts");
            channel.enableVibration(true);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    REQ_POST_NOTIFICATIONS
                );
            }
        }
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra("vybe_action");
        String url = intent.getStringExtra("vybe_url");

        if ("update".equals(action) && url != null && !url.isEmpty()) {
            startDirectApkDownload(url);
        } else if (url != null && !url.isEmpty() && this.bridge != null && this.bridge.getWebView() != null) {
            final String target = url;
            runOnUiThread(() -> this.bridge.getWebView().loadUrl(target));
        }
    }

    private void showNativeNotification(String title, String body, String url, String action) {
        if (Build.VERSION.SDK_INT >= 33 &&
                ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
            return;
        }

        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (url != null && !url.isEmpty()) intent.putExtra("vybe_url", url);
        if (action != null && !action.isEmpty()) intent.putExtra("vybe_action", action);

        int id = notifIdCounter.incrementAndGet();
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(this, id, intent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setLargeIcon(BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher))
            .setContentTitle(title != null && !title.isEmpty() ? title : "VYBE")
            .setContentText(body != null ? body : "")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body : ""))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent);

        NotificationManagerCompat.from(this).notify(id, builder.build());
    }

    private int compareSemver(String a, String b) {
        String[] pa = a.replaceFirst("^[vV]", "").split("\\.");
        String[] pb = b.replaceFirst("^[vV]", "").split("\\.");
        int len = Math.max(pa.length, pb.length);
        for (int i = 0; i < len; i++) {
            int na = 0, nb = 0;
            try { if (i < pa.length) na = Integer.parseInt(pa[i].replaceAll("[^0-9]", "")); } catch (Exception ignored) {}
            try { if (i < pb.length) nb = Integer.parseInt(pb[i].replaceAll("[^0-9]", "")); } catch (Exception ignored) {}
            if (na != nb) return na - nb;
        }
        return 0;
    }

    private void checkForUpdatesInBackground(final boolean manual) {
        new Thread(() -> {
            String currentVer = getAppVersionName();
            for (String endpoint : UPDATE_URLS) {
                HttpURLConnection conn = null;
                try {
                    URL url = new URL(endpoint + "?t=" + System.currentTimeMillis());
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(7000);
                    conn.setReadTimeout(7000);
                    conn.setRequestProperty("User-Agent", "VYBE-Android");
                    if (conn.getResponseCode() != 200) continue;

                    BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();

                    JSONObject json = new JSONObject(sb.toString());
                    String latestVer = json.optString("version", currentVer).trim();
                    String apkUrl = json.optString("androidUrl", json.optString("downloadUrl", "")).trim();
                    String notes = json.optString("notes", "A new version of VYBE is ready to install.");

                    if (compareSemver(latestVer, currentVer) > 0 && !apkUrl.isEmpty()) {
                        pendingUpdateVersion = latestVer;
                        pendingUpdateUrl = apkUrl;
                        pendingUpdateNotes = notes;

                        showNativeNotification(
                            "VYBE v" + latestVer + " Update Available",
                            notes + " Tap to download & install.",
                            apkUrl,
                            "update"
                        );

                        runOnUiThread(() -> {
                            showDirectUpdateDialog(latestVer, notes, apkUrl);
                            if (bridge != null && bridge.getWebView() != null) {
                                injectUpdatePill(bridge.getWebView(), latestVer, apkUrl);
                            }
                        });
                        return;
                    } else if (manual) {
                        runOnUiThread(() ->
                            Toast.makeText(MainActivity.this, "VYBE is up to date (v" + currentVer + ")", Toast.LENGTH_SHORT).show()
                        );
                        return;
                    }
                    return;
                } catch (Exception ignored) {
                } finally {
                    if (conn != null) conn.disconnect();
                }
            }
            if (manual) {
                runOnUiThread(() ->
                    Toast.makeText(MainActivity.this, "Could not reach update server", Toast.LENGTH_SHORT).show()
                );
            }
        }).start();
    }

    private void showDirectUpdateDialog(String version, String notes, String apkUrl) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this)
            .setTitle("VYBE v" + version + " Available")
            .setMessage(notes)
            .setPositiveButton("Update Now", (d, w) -> startDirectApkDownload(apkUrl))
            .setNegativeButton("Later", null)
            .show();
    }

    private void startDirectApkDownload(String apkUrl) {
        try {
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)));
                return;
            }
            String fileName = "VYBE-Update-" + System.currentTimeMillis() + ".apk";
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(apkUrl));
            req.setTitle("Downloading VYBE Update");
            req.setDescription("Tap when finished to install the new version");
            req.setMimeType("application/vnd.android.package-archive");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);

            activeDownloadId = dm.enqueue(req);
            Toast.makeText(this, "Downloading VYBE update...", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)));
            } catch (Exception ignored) {}
        }
    }

    private void registerApkDownloadReceiver() {
        downloadReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                if (id != -1L && id == activeDownloadId) {
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm == null) return;
                    Uri apkUri = dm.getUriForDownloadedFile(id);
                    if (apkUri != null) {
                        Intent installIntent = new Intent(Intent.ACTION_VIEW);
                        installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                        installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        try {
                            startActivity(installIntent);
                        } catch (Exception ignored) {}
                    }
                }
            }
        };
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        ContextCompat.registerReceiver(this, downloadReceiver, filter, ContextCompat.RECEIVER_EXPORTED);
    }

    private void injectVybeNativeBridge(WebView webView) {
        String ver = getAppVersionName().replace("\"", "");
        String js =
            "(function(){" +
            "  if(window.__vybeNativeInjected) return;" +
            "  window.__vybeNativeInjected = true;" +
            "  window.vybeNative = {" +
            "    platform: 'android'," +
            "    isNative: true," +
            "    getVersion: async function(){ return '" + ver + "'; }," +
            "    notify: async function(opts){" +
            "      opts = opts || {};" +
            "      if(window.VybeAndroid) window.VybeAndroid.notify(String(opts.title||'VYBE'), String(opts.body||''), String(opts.url||''));" +
            "      return true;" +
            "    }," +
            "    checkUpdate: async function(){ if(window.VybeAndroid) window.VybeAndroid.checkUpdate(); return true; }," +
            "    downloadAndInstallUpdate: async function(u){ if(window.VybeAndroid) window.VybeAndroid.downloadUpdate(String(u||'')); return true; }" +
            "  };" +
            "  try {" +
            "    function NativeWebNotification(title, options) {" +
            "      options = options || {};" +
            "      if(window.VybeAndroid) window.VybeAndroid.notify(String(title||'VYBE'), String(options.body||''), String((options.data && options.data.url)||''));" +
            "    }" +
            "    NativeWebNotification.permission = 'granted';" +
            "    NativeWebNotification.requestPermission = function(cb){ if(cb) cb('granted'); return Promise.resolve('granted'); };" +
            "    window.Notification = NativeWebNotification;" +
            "  } catch(e) {}" +
            "})();";
        webView.evaluateJavascript(js, null);

        if (pendingUpdateVersion != null && pendingUpdateUrl != null) {
            injectUpdatePill(webView, pendingUpdateVersion, pendingUpdateUrl);
        }
    }

    private void injectUpdatePill(WebView webView, String version, String url) {
        String safeVer = version.replace("'", "");
        String safeUrl = url.replace("'", "");
        String js =
            "(function(){" +
            "  if(document.getElementById('vybe-native-update-pill')) return;" +
            "  var btn = document.createElement('button');" +
            "  btn.id = 'vybe-native-update-pill';" +
            "  btn.textContent = 'Update VYBE v" + safeVer + " ↓';" +
            "  btn.style.cssText = 'position:fixed;right:14px;bottom:84px;z-index:2147483647;background:linear-gradient(90deg,#f5a623,#ffbe45);color:#09090c;border:none;border-radius:999px;padding:10px 16px;font-weight:800;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,0.45);cursor:pointer;';" +
            "  btn.onclick = function(){ if(window.VybeAndroid) window.VybeAndroid.downloadUpdate('" + safeUrl + "'); };" +
            "  document.body && document.body.appendChild(btn);" +
            "})();";
        webView.evaluateJavascript(js, null);
    }

    public class VybeAndroidBridge {
        @JavascriptInterface
        public void notify(String title, String body, String url) {
            runOnUiThread(() -> showNativeNotification(title, body, url, ""));
        }

        @JavascriptInterface
        public void checkUpdate() {
            checkForUpdatesInBackground(true);
        }

        @JavascriptInterface
        public void downloadUpdate(String url) {
            if (url != null && !url.isEmpty()) {
                runOnUiThread(() -> startDirectApkDownload(url));
            }
        }

        @JavascriptInterface
        public String getVersion() {
            return getAppVersionName();
        }
    }
}

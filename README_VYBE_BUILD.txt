=====================================================
  VYBE DESKTOP (.EXE) + ANDROID (.APK) BUILDER (v3)
  Fixed Android APK Build + Native Notifications + Direct Updater
=====================================================

1. ANDROID APK BUILD FIX (JAVA_HOME):
   BUILD_VYBE_ANDROID_APK.bat now searches your PC for JDK 17/21 and Android Studio JBR,
   and if none is found, automatically downloads official portable Eclipse Temurin JDK 17
   into android-apk\.jdk (one-time) so Gradle builds VYBE-Android-1.0.0.apk immediately.

2. NATIVE NOTIFICATIONS (BOTH WINDOWS & ANDROID):
   - Windows: Uses native Windows 10/11 Toast Notifications (AppUserModelID = com.vybe.desktop).
     Install VYBE-Setup-1.0.0.exe so Windows creates the Start Menu shortcut for Notification Center.
     Click the bell icon in the top bar anytime to test native Windows notifications!
   - Android: Automatically requests Android 13+ POST_NOTIFICATIONS permission, creates a
     high-priority notification channel, upgrades web `new Notification(...)` calls to real
     Android notifications, and supports Firebase FCM if you drop `google-services.json`
     into D:\Dramakan\google-services.json before building.
   - Unified JS API on itsvybe.site (works identically on BOTH Windows & Android):
       window.vybeNative.notify({ title: "New Episode!", body: "Episode 5 is live", url: "https://itsvybe.site/..." })
       window.vybeNative.checkUpdate()

3. DIRECT IN-APP UPDATE BUTTON:
   - Edit `app-version.json` in D:\Dramakan (bump "version" to "1.1.0" and paste your new
     .exe / .apk download URLs) and push to your site/GitHub.
   - Both Windows and Android automatically check `app-version.json`, fire a native OS
     notification, and display a direct "Update v1.1.0 ↓" button inside the app that
     downloads and launches the new installer directly!

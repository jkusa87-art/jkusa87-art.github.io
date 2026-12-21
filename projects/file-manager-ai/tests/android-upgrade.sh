#!/usr/bin/env bash
set -euo pipefail
app=io.github.jkusa87art.filemanager
apk=projects/file-manager-ai/android/app/build/outputs/apk
adb install "previous/$apk/debug/app-debug.apk"
adb shell dumpsys package "$app" | grep -F 'versionName=0.9.0-rc.1'
adb shell run-as "$app" touch paker-upgrade-marker
adb install -r "$apk/debug/app-debug.apk"
adb shell dumpsys package "$app" | grep -F 'versionName=0.9.0-rc.2'
adb shell run-as "$app" test -f paker-upgrade-marker
echo 'PASS: debug RC1 to RC2 upgrade preserved private app data'
adb install -t "$apk/androidTest/debug/app-debug-androidTest.apk"
adb shell am instrument -w "$app.test/$app.PackSmoke" | tee "$RUNNER_TEMP/pack-test.log"
grep -F 'PACK_SMOKE_PASS' "$RUNNER_TEMP/pack-test.log"
adb exec-out cat /sdcard/Download/Paker.pakerpack.json > "$RUNNER_TEMP/pack.json"
printf '%s' '{"format":1,"apps":["office"]}' | cmp - "$RUNNER_TEMP/pack.json"
echo 'PASS: Android WebView, opt-in default, back handler, native SAF picker and exact SDK pack bytes'

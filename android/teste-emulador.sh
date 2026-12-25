#!/usr/bin/env bash
# Instala o APK num celular virtual, com chave descartável, e guarda telas e registros em android/out/teste
set -uxo pipefail
cd "$(dirname "$0")"; T=out/teste; mkdir -p $T
keytool -genkeypair -keystore /tmp/d.jks -storepass teste123 -alias d -keyalg RSA -keysize 2048 -validity 30 -dname CN=teste
java -jar out/apksigner.jar sign --ks /tmp/d.jks --ks-pass pass:teste123 --out /tmp/t.apk out/alemanparks-unsigned.apk
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH
IMG="system-images;android-34;google_apis;x86_64"
yes | sdkmanager --install "$IMG" emulator platform-tools >/dev/null
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_5
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >/tmp/emu.log 2>&1 &
timeout 300 adb wait-for-device; for i in $(seq 90); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 15
adb install /tmp/t.apk
P=br.alemanparks.app; tela(){ adb exec-out screencap -p > $T/$1.png; }
adb logcat -c
# 1) primeira abertura sem internet: usa a cópia do APK
adb shell svc wifi disable; adb shell svc data disable; sleep 4
adb shell am start -W -n $P/.MainActivity; sleep 15; tela 1-sem-internet
adb shell am force-stop $P; adb shell svc wifi enable; adb shell svc data enable; sleep 15
# 2) com internet
adb shell am start -W -n $P/.MainActivity; sleep 25; tela 2-online
read W H < <(adb shell wm size | tr -d '\r' | sed 's/.*: //;s/x/ /')
adb shell input tap $((W/2)) $((H*855/1000)); sleep 5; tela 3-roteiro-montado
adb shell input tap $((W*6/100)) $((H*75/1000)); sleep 3; tela 4-barra-lateral
adb shell input keyevent 4; sleep 2; tela 5-voltar
# 3) fecha à força e reabre sem internet: o roteiro tem de continuar
adb shell am force-stop $P; adb shell svc wifi disable; adb shell svc data disable; sleep 4
adb shell am start -W -n $P/.MainActivity; sleep 15; tela 6-reaberto-sem-internet
adb logcat -d | grep -iE "alemanparks|chromium|AndroidRuntime" | tail -80 > $T/log.txt
adb shell dumpsys package com.google.android.webview | grep versionName | head -2 >> $T/log.txt
adb emu kill || true

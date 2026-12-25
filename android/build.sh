#!/usr/bin/env bash
# Monta o APK (sem assinatura) só com as ferramentas oficiais do Android SDK. Uso: ANDROID_HOME=... android/build.sh
set -euo pipefail
cd "$(dirname "$0")"
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[4-9]* | grep -v rc | sort -V | tail -1)
JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-9]*/android.jar | sort -V | tail -1)
rm -rf out; mkdir -p out/{cls,dex,gen,assets}; cp ../index.html out/assets/
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -o out/base.apk -I "$JAR" --manifest AndroidManifest.xml -A out/assets --java out/gen --min-sdk-version 26 --target-sdk-version 34 --version-code "$(cat versao)" --version-name "1.$(cat versao)" out/res.zip
javac -Xlint:-options -source 11 -target 11 -classpath "$JAR" -d out/cls $(find src out/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output out/dex $(find out/cls -name '*.class')
(cd out/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 out/base.apk out/alemanparks-unsigned.apk
cp "$BT/lib/apksigner.jar" out/
ls -l out/*.apk

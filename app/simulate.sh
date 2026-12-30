#!/bin/bash
# Opens the app on a large and a small simulated iPhone, keeps the log and takes a picture whenever the game asks for one
mkdir -p build/shots; APP=build/sim/Build/Products/Debug-iphonesimulator/App.app; bad=0
big=$(xcrun simctl list devices available | grep -oE "iPhone [0-9]+ Pro Max" | sort -V | tail -1)
small=$(xcrun simctl list devices available | grep -oE "iPhone (SE \(3rd generation\)|1[67]e|1[67])" | sort -V | head -1)
for name in "$big" "$small"; do
  [ -z "$name" ] && continue
  id=$(xcrun simctl list devices available | grep -F "$name (" | grep -oE "[0-9A-F-]{36}" | head -1); d="build/shots/${name// /-}"; mkdir -p "$d"; echo "== $name $id"
  xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b >/dev/null; xcrun simctl install "$id" "$APP"
  mkfifo pipe; (xcrun simctl launch --console-pty "$id" com.nohuddlefootball.app > pipe 2>&1) & run=$!
  (sleep 420; kill $run 2>/dev/null) & guard=$!
  while IFS= read -r line; do
    echo "$line" >> "$d/log.txt"
    case "$line" in
      *"SELFTEST SHOT "*) n=$(echo "${line##*SHOT }" | tr -cd 'a-z0-9-'); xcrun simctl io "$id" screenshot "$d/$n.png" >/dev/null 2>&1;;
      *"SELFTEST DONE"*) break;;
      *"SELFTEST"*) echo "${line#*SELFTEST }";;
    esac
  done < pipe
  rm -f pipe; kill $guard 2>/dev/null; xcrun simctl terminate "$id" com.nohuddlefootball.app; xcrun simctl shutdown "$id"
  grep -q "SELFTEST DONE" "$d/log.txt" || bad=1; grep -q "SELFTEST ERROR" "$d/log.txt" && bad=1
done
exit $bad

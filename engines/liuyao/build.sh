#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")"
export DART_SUPPRESS_ANALYTICS=true
command -v dart >/dev/null || { echo "缺少 Dart SDK，无法重新编译。" >&2; exit 1; }
target="bin/liuyao-$(node -p 'process.platform + "-" + process.arch')"
if test -f pubspec.lock; then
  dart pub get --offline --enforce-lockfile
else
  dart pub get --offline
fi
dart compile exe bin/calculate.dart -o "$target.build"
chmod 700 "$target.build"
mv -f "$target.build" "$target"

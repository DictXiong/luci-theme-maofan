#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
# This file was generated entirely by AI.
# It has not been reviewed line by line by a human.
#
# Read-only check on a running OpenWrt instance with MaoFan active.
# Sample across a full 30-second client refresh even without conntrack.
set -eu

fail() {
	printf 'FAIL: %s\n' "$1" >&2
	exit 1
}

collector_pid() {
	ubus -t 5 call service list '{"name":"maofan-collector"}' |
		jq -er '."maofan-collector".instances | map(select(.running) | .pid) |
			select(length == 1) | .[0] | numbers'
}

history=/tmp/maofan-history.json
pid=$(collector_pid) || fail 'collector is not running'
start=$(jq -er '.uptime | numbers' "$history") || fail 'missing collector sample'
interval=$(jq -er '.interval | numbers | select(. >= 1 and . <= 30) | ceil' "$history") ||
	fail 'invalid sample interval'
last=$start
begin=$(awk '{print $1}' /proc/uptime)
updates=0
remaining=$((30 + 2 * interval + 15))
while [ "$remaining" -gt 0 ]; do
	sleep 2
	remaining=$((remaining - 2))
	[ "$(collector_pid)" = "$pid" ] || fail 'collector exited or restarted'
	current=$(jq -er '.uptime | numbers' "$history") || fail 'missing collector sample'
	[ "$current" != "$last" ] || continue
	awk -v a="$last" -v b="$current" 'BEGIN { exit !(b > a) }' || fail 'sample clock moved back'
	last=$current
	updates=$((updates + 1))
	if [ "$updates" -ge 2 ] && awk -v a="$begin" -v b="$last" 'BEGIN { exit !(b - a >= 30) }'; then
		printf 'PASS: collector stayed running across %s history updates\n' "$updates"
		exit 0
	fi
done
fail 'collector history stalled'

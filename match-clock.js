function regulationMatchLength(match) {
  return 90 + (match.firstStoppage ?? 0) + (match.secondStoppage ?? 0);
}

function matchLength(match) {
  return regulationMatchLength(match) + (match.extraTime ? 30 : 0);
}

function extraTimeMinute(match) {
  return match.extraTime && match.minute > regulationMatchLength(match)
    ? 90 + match.minute - regulationMatchLength(match) : null;
}

function matchAtBreak(match) {
  return match.minute === matchHalfEnd(match) || Boolean(match.extraTime &&
    (match.minute === regulationMatchLength(match) || extraTimeMinute(match) === 105));
}

function matchHalfEnd(match) {
  return 45 + (match.firstStoppage ?? 0);
}

function matchClockMinute(match) {
  const minute = match.minute;
  const extra = extraTimeMinute(match);
  if (extra !== null) return extra + "′";
  if (minute > 45 && minute <= matchHalfEnd(match)) return "45+" + (minute - 45) + "′";
  const regular = minute > matchHalfEnd(match) ? minute - (match.firstStoppage ?? 0) : minute;
  return regular > 90 ? "90+" + (regular - 90) + "′" : regular + "′";
}

function matchEventMinute(event) {
  return event.clock ?? event.minute + "′";
}

function matchClockStatus(match) {
  if (match.minute >= matchLength(match)) return "Full time";
  if (match.minute === matchHalfEnd(match)) return "Half-time";
  if (match.extraTime && match.minute === regulationMatchLength(match)) return "Extra time";
  if (extraTimeMinute(match) === 105) return "Extra-time interval";
  if (extraTimeMinute(match) !== null) return "Extra time · " + matchClockMinute(match);
  return match.minute ? matchClockMinute(match) : "Kick-off";
}

function goalSideForMinute(home, away, duration, chance, sideDraw) {
  const total = home + away;
  return total > 0 && chance < -Math.expm1(-total / duration) ? Number(sideDraw >= home / total) : null;
}

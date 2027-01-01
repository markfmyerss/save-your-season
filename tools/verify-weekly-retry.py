"""The weekly player-data refresh retries daily only after a failed run."""
import os, pathlib, subprocess, tempfile, yaml
root = pathlib.Path(__file__).resolve().parents[1]
flow = yaml.safe_load((root / ".github/workflows/refresh-simulation-data.yml").read_text())
weekly, retry = [x["cron"] for x in flow[True]["schedule"]]
assert weekly.split()[-1] == "2" and retry.split()[-1] == "0,1,3-6"
steps = flow["jobs"]["refresh"]["steps"]
assert steps[0]["id"] == "due"
assert all("steps.due.outputs.run == 'true'" in s["if"] for s in steps[1:])
assert flow["permissions"]["actions"] == "read"
def decide(schedule, previous, fails=False):
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d)
        (d / "gh").write_text("#!/bin/sh\n" + ("exit 1" if fails else f"echo {previous}") + "\n"); (d / "gh").chmod(0o755)
        (d / "out").touch()
        env = dict(os.environ, PATH=f"{d}:{os.environ['PATH']}", SCHEDULE=schedule, GITHUB_REPOSITORY="o/r", GITHUB_OUTPUT=str(d / "out"))
        code = subprocess.run(["bash", "-e", "-c", steps[0]["run"]], env=env, capture_output=True).returncode
        return code, (d / "out").read_text().strip()
assert decide(weekly, "success") == (0, "run=true")
assert decide("", "success") == (0, "run=true")  # started by hand
assert decide(retry, "success") == (0, "run=false")
for bad in ("failure", "cancelled", "timed_out"): assert decide(retry, bad) == (0, "run=true")
assert decide(retry, "", fails=True)[0] != 0  # cannot tell: this run fails, so tomorrow retries
print("PASS weekly refresh retries daily after a failure, and only then")

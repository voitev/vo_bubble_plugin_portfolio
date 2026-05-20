import subprocess
import sys
import os

project_dir = "/vercel/share/v0-project"

print("Installing dependencies...")
install = subprocess.run(
    ["npm", "install"],
    cwd=project_dir,
    capture_output=True,
    text=True
)
print(install.stdout)
if install.returncode != 0:
    print("npm install failed:")
    print(install.stderr)
    sys.exit(1)

print("Running build...")
build = subprocess.run(
    ["npm", "run", "build"],
    cwd=project_dir,
    capture_output=True,
    text=True
)
print(build.stdout)
if build.returncode != 0:
    print("Build failed:")
    print(build.stderr)
    sys.exit(1)

print("\nBuild succeeded! Output files:")
dist_dir = os.path.join(project_dir, "dist")
for f in os.listdir(dist_dir):
    size = os.path.getsize(os.path.join(dist_dir, f))
    print(f"  dist/{f}  ({size:,} bytes)")

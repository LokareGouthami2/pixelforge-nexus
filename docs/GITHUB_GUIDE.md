# GitHub guide

The source directory is a local Git repository. Create an empty repository in an authorized GitHub account or organization. Review the working tree, then commit and push the project:

```sh
git status --short
git add .
git commit -m "Build PixelForge Nexus engineering workspace"
git branch -M main
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

The ignore file excludes local environment variables, build output, package installations and logs. Keep demo database dumps and API credentials outside source control. Render builds the frontend from the committed dependency lockfile and source.

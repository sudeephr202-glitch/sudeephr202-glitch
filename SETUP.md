# Sudeep H R · Animated portfolio and GitHub profile

Open **index.html** directly in a recent browser. It contains the whole website including fonts, artwork, data and the README preview. You can view it offline. Repository and social links open external sites when selected. Your GitHub profile displays the SVG cards from README.md. Hosting the interactive website separately is optional.

- Switch between Pixels, Dots and ASCII below the portrait. Use Replay to watch it form again or Pause to stop animation across the page. The site starts with motion off if your device requests reduced motion.
- Choose the grid or list in Selected projects. Click a project title to see more, choose Source to open its code, or press Escape to close a dialog.
- In GitHub activity, hover or tap a date or use the arrow keys on the graph. Choose View README for the GitHub layout.

Open **preview.html** for a separate, README-only view. The Dark and Light switches work offline. The preview includes 16 cards per theme and runs a 12-second loop. Your system's reduced-motion preference shows the completed cards. No profile changes happen when you preview it.

## Publish from Windows

Your GitHub username is **sudeephr202-glitch**. The special profile repository must be named **sudeephr202-glitch** under that same account.

1. Open [your profile repository](https://github.com/sudeephr202-glitch/sudeephr202-glitch). If it does not exist, [create it](https://github.com/new?name=sudeephr202-glitch) as a public repository and select **Add a README file**.
2. Open PowerShell in a folder outside the extracted ZIP. Clone the new repository and enter it.

   ```powershell
   git clone https://github.com/sudeephr202-glitch/sudeephr202-glitch.git
   Set-Location .\sudeephr202-glitch
   ```

3. If the repository already has a personal README, copy it somewhere safe first. Copy the contents of the extracted project folder into the cloned folder, including **.github** and **.gitignore**. The root should contain index.html, README.md, package.json, package-lock.json and profile. Avoid putting a second project folder inside the clone.
4. Check profile/config.json. Your email and social URLs will be public in the README. The supplied avatar is a small 40 × 40 grayscale face crop. Keep any full-resolution originals outside the repository.
5. Review the files and push when ready.

   ```powershell
   git add .github .gitignore profile index.html README.md package.json package-lock.json SETUP.md
   git status
   git commit -m "Build my animated profile README"
   git push origin main
   ```

6. Open [Actions](https://github.com/sudeephr202-glitch/sudeephr202-glitch/actions) and choose **Profile cards**. If needed, click **Run workflow** on main. The workflow only commits index.html, README.md and profile/cards when they change. If a write is refused, check repository Actions permissions and branch rules.
7. Check [your profile](https://github.com/sudeephr202-glitch) after the workflow succeeds. Allow time for cached images to refresh.

The footer is an animation. It does not run a Git command. The sample numbers disappear on a successful real-data render. No hosted service or third-party stats badge is required.

## Edit and test

Install Node.js 22 or newer. Run these commands in the profile repository.

```powershell
git pull
npm ci
npm test
npm run fetch
npm run render
npm run check
npm run preview
```

Open [the local preview](http://127.0.0.1:4173/) while the preview command is running. Stop it with Ctrl+C. The website is at the root and the [README preview](http://127.0.0.1:4173/preview.html) has its own route. Both HTML files also open directly.

- Edit **profile/config.json** for the bio, name, projects, stack, and contact links. Use up to eight Latin letters for the pixel header and at most sixteen tools. Keep four projects and four links. Each project has a title, category and detail for the site. Choose signal, route, leaf or bars as its art setting. The portfolio section sets the introduction, focus, time zone and contact message. The render command regenerates both views.
- To change the face, replace profile/avatar.jpg with a square crop. The renderer reduces it to 40 × 40. For an optional tighter crop, set portrait.crop to an object with left, top, width and height in source pixels. Any replacement photo you commit will be public.
- With no GITHUB_TOKEN, the fetch step exits successfully and leaves any cache alone. If no cache exists the renderer labels the relevant cards **Sample data**. GitHub Actions uses its built-in token. Never paste a token into a tracked file.
- The workflow runs at 01:17 UTC daily, on manual dispatch, and on main pushes to profile source files, package files or the workflow. Generated cards and local data do not trigger it. Pull before your next edit.

## What the numbers mean

- The calendar and commit, PR and issue contributions cover 365 UTC dates ending today. GitHub determines which activity is visible. Contributions can include anonymized activity if your profile shares it.
- A current streak may end yesterday while today is still open. The longest streak is limited to the displayed year. Ties favor the most recent run.
- Stars and repositories count public, owned, non-fork repositories. Followers are the public profile total. Activity tower heights use a logarithmic scale.
- Language shares use code bytes from those repositories. The five largest languages plus Other are shown when there are more than six. Largest-remainder rounding keeps the grid at 100 cells when code exists.
- The About section is a personal timeline. Its short IDs are generated from the message text. The projects and social links are separate clickable images.
- JetBrains Mono is embedded as per-card WOFF2 subsets. The font license is in profile/JetBrains-Mono-OFL.txt. The portfolio also uses Space Grotesk and DM Sans. Their licenses are in the profile folder. Logos use Simple Icons and custom line drawings.

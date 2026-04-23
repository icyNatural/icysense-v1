# IcySense

IcySense is a mobile-first visual scan app with a clean system UI. Open it on your phone, start the camera, tap **Scan**, and it returns a spoken result with saved identity preferences.

## What v1 includes
- Live camera preview
- On-demand scan flow
- Spoken output with alias/display-name logic
- Local scan history
- Fast static-site setup

## Important v1 note
This first version uses a **local demo classifier** so you can test the full interaction loop immediately.

That means:
- camera works
- scan works
- voice works
- history works
- identity settings work

But the actual identification is still a placeholder.

## What to change for real AI
In `assets/app.js`, replace `classifyDemoByBrightness()` with either:
- a backend call to your own Flask route, or
- a direct call to a vision API if you are okay exposing a client-side key during testing

Recommended long-term route:
1. keep this UI
2. add Flask backend
3. send captured image to backend
4. backend calls AI vision model
5. return `{ type, name, category, description }`
6. voice reads the structured result

## Run locally
### PowerShell quick start
```powershell
.\scripts\start.ps1
```

Or from Python directly:
```powershell
python -m http.server 8080
```
Then open:
```txt
http://localhost:8080
```

## Deploy flow
```powershell
.\scripts\deploy.ps1
```

## Package zip
```powershell
.\scripts\package.ps1
```

## Files
```txt
index.html
assets/
  style.css
  app.js
scripts/
  start.ps1
  deploy.ps1
  package.ps1
module.json
README.md
```

## Identity logic
- If Alias exists, voice uses Alias
- Else if Display Name exists, voice uses Display Name
- Else voice uses no name

## Good next upgrades
- real AI image analysis
- better voice selection
- scan modes
- result stat bars
- backend protection for keys

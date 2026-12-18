# Streamdeck-Archipelago
## Run before use:

``npm install && npm run build && cd com.d0kt0r007.archipelago-integration.sdPlugin && streamdeck link && cd - ``


## For Development:
```npm run build && npm run watch```


## Packages neu aufsetzen

```rm -rf node_modules package-lock.json && npm cache clean --force && npm install```




## releases: 

```
# 1. Versionsnummer in manifest.json / package.json anpassen und committen
git add .
git commit -m "Commit Message"
git push origin main

# 2. Tag erstellen und pushen -> DAS startet die GitHub Action
git tag v0.1.0.0
git push origin v0.1.0.0

```

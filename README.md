# Streamdeck-Archipelago
Run before use:

``npm install && npm run build && cd com.d0kt0r007.archipelago-integration.sdPlugin && streamdeck link && cd - ``


For Development:
```npm run build && npm run watch```


Packages neu aufsetzen

```rm -rf node_modules package-lock.json && npm cache clean --force && npm install```




releases: 

```
# 1. Versionsnummer in manifest.json / package.json anpassen und committen
git add .
git commit -m "chore: bump version to 0.1.0"
git push origin master

# 2. Tag erstellen und pushen -> DAS startet die GitHub Action
git tag v0.1.0
git push origin v0.1.0

```

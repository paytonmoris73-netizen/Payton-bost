# Setup and Quest build

1. **Install** Unity 6.3 LTS through Unity Hub, with *Android Build Support*, *OpenJDK* and *Android SDK & NDK*.
2. **Open** the `ProjectWild` folder. If Unity asks to change editor version or reports a package version that
   does not exist, accept the version it offers. The XR package pins exist in Unity's registry; the URP pin follows
   the editor version.
3. **Generate:** *Project Wild > Build Everything*. It sets URP, IL2CPP, ARM64, Vulkan, linear colour and
   writes everything under `Assets/ProjectWild/Generated`.
4. **Manual XR setup** (once, *Edit > Project Settings*):
   - *XR Plug-in Management*, Android tab: tick **OpenXR**.
   - *OpenXR*, Android tab: enable **Meta Quest Support**; add the **Oculus Touch Controller Profile**;
     for hand tracking enable **Hand Tracking Subsystem** and the **Meta Hand Tracking Aim** feature.
   - *OpenXR*: render mode **Single Pass Instanced**.
   - Run *Project Validation* and apply its fixes.
5. **Headset:** turn on Developer Mode (Meta Horizon phone app), connect USB, accept the debugging prompt.
6. **Build:** *Project Wild > Build APK > Game (lobby and all maps)* for the whole game: it starts in the
   Winter Lodge lobby, and the kiosks load the maps. (The per-map items under *Build APK* build one scene
   on its own, for quick testing.) The file lands in `Builds/`.

```bash
adb install -r Builds/ProjectWild.apk
```

To allow the voice-reactive faces, accept the microphone prompt the first time the game runs on the headset.

The app appears under *Unknown Sources* on the headset.

## Checks without Unity (.NET 8 SDK)

```bash
dotnet run -c Release --project Tools/CoreTests
```

```bash
dotnet build Tools/TypeCheck
```

With a Unity 6 install, point it at the real libraries:

```bash
dotnet build Tools/TypeCheck -p:UnityManaged=/path/to/Editor/Data/Managed
```

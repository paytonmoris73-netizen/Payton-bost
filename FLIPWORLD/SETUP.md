# FLIPWORLD — Phase 1 Setup Guide

## Requirements

- **Unity 2022.3 LTS** (or newer 2022.3.x)
- **Universal Render Pipeline (URP)** — installed via Package Manager
- **TextMeshPro** — installed via Package Manager
- **Target platforms**: iOS, Android (PC for testing)

## Step-by-Step Setup

### 1. Open in Unity

1. Open Unity Hub
2. Click **Add** → Browse to the `FLIPWORLD/` folder
3. Open the project
4. Unity will import packages from `Packages/manifest.json` automatically

### 2. Configure URP

1. Go to **Assets → Create → Rendering → URP Asset (with Universal Renderer)**
2. Name it `FlipWorldRenderPipeline`
3. Save in `Assets/Settings/`
4. Go to **Edit → Project Settings → Graphics**
5. Assign your new URP asset as the **Scriptable Render Pipeline Settings**
6. Go to **Edit → Project Settings → Quality**
7. For each quality level, assign the URP asset

### 3. Configure Tags and Layers

1. Go to **Edit → Project Settings → Tags and Layers**
2. Add tag: `Player`
3. Add tag: `Checkpoint`
4. Add layer: `Player` (layer 8)
5. Add layer: `Ground` (layer 9)

### 4. Create the Scene

1. Go to **File → New Scene** (Basic URP)
2. Save as `Assets/Scenes/TestLevel.unity`
3. Go to menu **FLIPWORLD → Build Test Environment**
   - This generates the entire test level with platforms, gravity zones, checkpoints, collectibles, and lighting

### 5. Create the Player

1. Create an empty GameObject named `Player`
2. Set tag to `Player`
3. Set position to (0, 2, 0)
4. Add components:
   - **Rigidbody**: Mass=1, Drag=0, Angular Drag=0, Use Gravity=OFF, Interpolate=Interpolate, Collision Detection=Continuous Dynamic, Freeze Rotation=All
   - **Capsule Collider**: Center=(0,1,0), Radius=0.4, Height=1.8
   - **GravityController** (FlipWorld.Core)
   - **GravityTransitionSystem** (FlipWorld.Core)
   - **PlayerMotor** (FlipWorld.Player)
   - **PlayerController** (FlipWorld.Player)
   - **InputController** (FlipWorld.Player)

5. Create a child object for the visual model:
   - Right-click Player → 3D Object → Capsule (temporary placeholder)
   - Name it `CharacterModel`
   - Remove its CapsuleCollider (the parent has one)
   - Assign a colorful material
   - Add **CharacterAnimationController** (FlipWorld.Player)
   - In PlayerController, assign this as `characterModel`

6. Add eyes (optional visual polish):
   - Create two small white Spheres as children of CharacterModel
   - Position them at roughly (±0.15, 1.5, 0.3)
   - Add small black Sphere pupils inside each

### 6. Create the Camera

1. Select the Main Camera
2. Add component: **CameraController** (FlipWorld.Camera)
3. Assign the Player transform as `Target`
4. Set Offset: (0, 3, -8)

### 7. Create System Objects

Create an empty GameObject named `GameSystems` and add:
- **LevelManager** (FlipWorld.Level)
  - Assign the SpawnPoint (created by test env builder) as `playerSpawnPoint`
- **AudioManager** (FlipWorld.Audio) — assign clips later
- **UIManager** (FlipWorld.UI) — connect UI elements later
- **SaveSystem** (FlipWorld.Systems)
- **SettingsManager** (FlipWorld.Systems)
- **ObjectPool** (FlipWorld.Systems) — configure pools later

### 8. Mobile Controls (Optional for Testing)

1. Create a Canvas (Screen Space - Overlay)
2. Add **MobileInputUI** component
3. Create UI elements:
   - Joystick area (left side of screen)
   - Jump button (bottom-right)
   - Flip button (above jump)
   - Dash button (left of jump)
4. Connect button events to MobileInputUI methods

### 9. Play Test

1. Press Play
2. **WASD** — Move
3. **Mouse** — Camera
4. **Space** — Jump
5. **F** — Toggle gravity (flip to opposite direction)
6. **1-6** — Direct gravity control (Down/Up/Left/Right/Forward/Back)
7. **Left Shift** — Dash

### 10. Build for Mobile

1. **File → Build Settings**
2. Switch platform to Android or iOS
3. **Player Settings**:
   - Company Name: your studio
   - Product Name: FLIPWORLD
   - Bundle Identifier: com.yourstudio.flipworld
   - Minimum API Level: Android 7.0 / iOS 14.0
   - Graphics APIs: Vulkan + OpenGLES3 (Android), Metal (iOS)
   - Color Space: Linear
4. Build and Run

## Project Architecture

```
Assets/
├── Scripts/
│   ├── Core/           — Gravity system (direction enum, controller, transitions)
│   ├── Player/         — Player controller, motor, animation, input
│   ├── Camera/         — Gravity-aware third-person camera
│   ├── Input/          — Keyboard/touch input abstraction
│   ├── Level/          — Level manager, checkpoints, collectibles, gravity zones
│   ├── Audio/          — Pooled audio manager
│   ├── UI/             — HUD, pause menu, level complete
│   └── Systems/        — Save/load, settings, object pooling
├── Editor/             — Test environment builder tool
├── Shaders/            — Custom cartoon cel shader (URP)
├── Prefabs/            — (Created during setup)
├── Materials/          — (Created during setup)
├── Scenes/             — TestLevel.unity
├── Textures/           — (Art assets)
└── Animations/         — (Character animations)
```

## Gravity System Overview

The gravity system is the core of FLIPWORLD:

- **GravityController** manages the current gravity direction, ground detection, and gravity force application. It replaces Unity's built-in gravity with a custom system supporting 6 directions.

- **GravityTransitionSystem** handles smooth rotation transitions when gravity changes. It includes velocity redirection (preserving momentum), time-slow effects, and animation curves for polished feel.

- **GravityZone** triggers are placed in the level to automatically change gravity when the player enters them.

- **PlayerMotor** handles all physics-based movement relative to the current gravity direction. Jump, dash, acceleration, and deceleration all respect the current "up" direction.

- **CameraController** smoothly aligns itself to the player's gravity orientation, so the camera rotates to match when gravity flips.

## Known Issues

1. **Placeholder visuals**: The test environment uses primitive shapes. Replace with proper 3D models and materials for the final look.
2. **No Animator Controller**: CharacterAnimationController expects an Animator with specific parameters. Create an Animator Controller with states for Idle, Run, Jump, Fall, Land, Dash, and GravityFlip.
3. **Audio clips not assigned**: AudioManager has serialized clip fields that need actual audio assets.
4. **UI not wired**: UIManager references need Canvas/UI elements created and assigned.
5. **Mobile controls untested on device**: MobileInputUI is built but needs real device testing for feel/sizing.
6. **Gravity zones use reflection**: TestEnvironmentBuilder sets private fields via reflection to configure gravity zones — this works in-editor but the zones can also be configured manually in the Inspector.

## Phase 2 Roadmap

1. **Character art**: Replace capsule with a proper cartoon character model with animations
2. **Environment art**: Replace primitive platforms with stylized 3D models, add vegetation, props, particles
3. **Sound design**: Create/source jump, land, flip, dash, collect, ambient sounds
4. **Tutorial system**: Guided first-play experience teaching gravity mechanics
5. **Adventure mode**: Progressive level design with increasing complexity
6. **Endless mode**: Procedurally extending obstacle course
7. **Time trial**: Leaderboards and ghost replay
8. **Menu system**: Main menu, level select, character customization
9. **Particle effects**: Gravity flip trails, landing dust, dash streaks, collect sparkles
10. **Post-processing**: Bloom, color grading, ambient occlusion for the premium cartoon look
11. **Performance profiling**: Mobile optimization pass, LOD system, shader variants
12. **Multiplayer foundation**: Netcode for race mode

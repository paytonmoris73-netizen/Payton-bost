using System;
using System.Collections.Generic;
using ProjectWild.Core;
using ProjectWild.Creatures;
using ProjectWild.Game;
using ProjectWild.Player;
using ProjectWild.UI;
using ProjectWild.World;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>Building blocks shared by the maps. Every solid gets a collider matching what you see.</summary>
    public partial class LevelKit
    {
        public readonly Transform World;

        /// <summary>Runs inside Finish, once the player and managers exist and before the scene is saved.
        /// The lobby uses it to wire its kiosks to the player's hands.</summary>
        public Action<VRPlayerController, GameManager> OnReady;
        public readonly List<LaunchPad> Pads = new List<LaunchPad>();
        public readonly Material Grass, Moss, Bark, Wood, Rock, DarkRock, Leaf, LeafLight, Rope, Ice, Bounce, Pad, Water, Marker;

        readonly string name;
        readonly Dictionary<string, Mesh> meshes = new Dictionary<string, Mesh>();
        readonly Dictionary<string, Mesh> boxes = new Dictionary<string, Mesh>();

        public LevelKit(string name)
        {
            this.name = name;
            EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            World = new GameObject("World").transform;
            Grass = ProjectBuilder.Stylized("Grass", "#6B9A4D");
            Moss = ProjectBuilder.Stylized("MossStone", "#5F7D4A");
            Bark = ProjectBuilder.Stylized("Bark", "#7A5B45");
            Wood = ProjectBuilder.Stylized("Wood", "#A8804F");
            Rock = ProjectBuilder.Stylized("Rock", "#8A8A88");
            DarkRock = ProjectBuilder.Stylized("DarkRock", "#545A66");
            Leaf = ProjectBuilder.Stylized("Leaf", "#498050");
            LeafLight = ProjectBuilder.Stylized("LeafLight", "#84AE59");
            Rope = ProjectBuilder.Stylized("Rope", "#C9A86A");
            Ice = ProjectBuilder.Stylized("Slide", "#A0D9E6", 0.22f, 0.35f);
            Bounce = ProjectBuilder.Stylized("Bouncy", "#D4628C", 0.15f, 0.25f);
            Pad = ProjectBuilder.Stylized("LaunchPad", "#EDB44A", 0.55f);
            Water = ProjectBuilder.Stylized("Water", "#BFEBFF", 0.6f, 0.3f);
            Marker = ProjectBuilder.Stylized("Marker", "#C45CFF", 0.9f);
        }

        /// <summary>
        /// A rounded box at its real size, cached so repeated sizes share one mesh.
        /// Shading is baked in: the underside is darker, so edges and contact read without any light in the scene.
        /// </summary>
        Mesh RoundBox(Vector3 size)
        {
            string key = "Box" + size.x.ToString("0.00") + "x" + size.y.ToString("0.00") + "x" + size.z.ToString("0.00");
            if (boxes.TryGetValue(key, out Mesh cached)) return cached;
            float smallest = Mathf.Min(size.x, Mathf.Min(size.y, size.z));
            float largest = Mathf.Max(size.x, Mathf.Max(size.y, size.z));
            // Detail follows size. A plank is a plain box: a 2 cm bevel on it would never be seen, and there
            // are hundreds of them. Only pieces big enough to stand on get rounded edges.
            int sides = smallest < 0.14f ? 4 : largest < 1.6f ? 6 : 10;
            int rings = smallest < 0.14f ? 2 : largest < 1.6f ? 4 : 7;
            var shape = Shape.RoundBox(size, Mathf.Clamp(smallest * 0.18f, 0.01f, 0.09f), sides, rings);
            // Baked shading: a cool shadow underneath. In Frostfall that reads as blue shade on snow.
            Color under = Winter ? new Color(0.46f, 0.54f, 0.68f) : new Color(0.58f, 0.6f, 0.66f);
            shape.Paint(v => Color.Lerp(under, Color.white, Mathf.Clamp01(v.y / Mathf.Max(size.y, 0.001f) + 0.62f)));
            return boxes[key] = ProjectBuilder.SaveMesh(shape.ToMesh(key), name + "_" + key);
        }

        GameObject Visual(string label, Mesh mesh, Material material, Vector3 position, Quaternion rotation, Vector3 scale)
        {
            var go = new GameObject(label);
            go.transform.SetParent(World, false);
            go.transform.SetPositionAndRotation(position, rotation);
            go.transform.localScale = scale;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = material;
            GameObjectUtility.SetStaticEditorFlags(go,
                StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccluderStatic | StaticEditorFlags.OccludeeStatic);
            return go;
        }

        static void Surface(GameObject go, SurfaceKind kind, bool climbable)
        {
            var s = go.AddComponent<ClimbableSurface>();
            s.kind = kind;
            s.climbable = climbable;
        }

        public GameObject Box(string label, Vector3 centre, Vector3 size, Material material, bool climbable = true,
            SurfaceKind kind = SurfaceKind.Normal, Quaternion? rotation = null)
        {
            var go = Visual(label, RoundBox(size), material, centre, rotation ?? Quaternion.identity, Vector3.one);
            go.AddComponent<BoxCollider>().size = size;
            Surface(go, kind, climbable);
            return go;
        }

        public void Decor(Vector3 centre, Vector3 size, Material material, Quaternion? rotation = null) =>
            Visual("Decor", RoundBox(size), material, centre, rotation ?? Quaternion.identity, Vector3.one);

        /// <summary>A thin bar between two points (branches, rails, ropes).</summary>
        public void Beam(Vector3 a, Vector3 b, float thickness, Material material, bool solid)
        {
            var rotation = Quaternion.LookRotation(b - a);
            var size = new Vector3(thickness, thickness, Vector3.Distance(a, b));
            if (solid) Box("Branch", (a + b) * 0.5f, size, material, true, SurfaceKind.Normal, rotation);
            else Decor((a + b) * 0.5f, size, material, rotation);
        }

        Mesh Saved(string key, Func<Shape> build)
        {
            if (!meshes.TryGetValue(key, out Mesh mesh))
                meshes[key] = mesh = ProjectBuilder.SaveMesh(build().ToMesh(key), name + "_" + key);
            return mesh;
        }

        GameObject Convex(string label, Mesh mesh, Material material, Vector3 position, Vector3 scale, float yaw, bool climbable)
        {
            var go = Visual(label, mesh, material, position, Quaternion.Euler(0f, yaw, 0f), scale);
            var c = go.AddComponent<MeshCollider>();
            c.sharedMesh = mesh;
            c.convex = true;
            Surface(go, SurfaceKind.Normal, climbable);
            return go;
        }

        /// <summary>A giant tree: ridged trunk, roots, hanging moss and a two level of detail canopy.</summary>
        public void Tree(Vector3 foot, float radius, float height, int seed)
        {
            var trunk = Saved("Trunk", () =>
            {
                // Smooth shaded: the ridges come from the colour, not from hard facets.
                var shape = Shape.Lathe(new[] { 1.3f, 1.02f, 0.94f, 0.9f, 0.86f, 0.84f },
                    new[] { 0f, 0.1f, 0.3f, 0.55f, 0.8f, 1f }, 20, 0.035f, 7);
                return shape.Paint(v =>
                {
                    float ridge = Noise(Mathf.Atan2(v.z, v.x) * 5f, v.y * 3f) * 0.6f + Noise(Mathf.Atan2(v.z, v.x) * 13f, v.y) * 0.4f;
                    Color bark = Color.Lerp(Hex("#584034"), Hex("#9C7A5A"), ridge);
                    return Color.Lerp(bark, Hex("#5C7F46"), Mathf.Clamp01((0.12f - v.y) * 6f) * 0.55f);
                });
            });
            Convex("Trunk", trunk, Paint, foot, new Vector3(radius, height, radius), seed * 47f, true);
            Shadow(foot, radius * 2.6f);

            var random = new System.Random(seed);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            for (int i = 0; i < 6; i++)
            {
                float a = i * 1.047f + Next(-0.3f, 0.3f);
                var out1 = V(Mathf.Cos(a), 0f, Mathf.Sin(a));
                Put(Paint, Shape.Tube(new[] { out1 * radius * 0.95f + Vector3.up * 0.9f, out1 * radius * 1.45f + Vector3.up * 0.2f,
                        out1 * radius * Next(1.9f, 2.5f) }, new[] { radius * 0.22f, radius * 0.14f, 0.02f }, 7),
                    foot, Quaternion.identity, Vector3.one, Hex("#6E472B"));
            }

            var near = new Shape();
            var low = new Shape();
            var clump = Shape.Ball(11, 8, 0.2f, seed); // smooth: hard facets are what read as "blocky"
            var rough = Shape.Ball(7, 5, 0.1f, seed).Faceted();
            var leaf = Shape.Leaf();
            Color under = Hex("#3E7B4D"), top = Hex(seed % 2 == 0 ? "#86B853" : "#669E55");
            for (int i = 0; i < 8; i++)
            {
                float a = i * 2.4f + seed, spread = i == 0 ? 0f : radius * Next(1.2f, 2.7f);
                var at = V(Mathf.Cos(a) * spread, Next(-0.4f, 1.6f) + (i == 0 ? 1.4f : 0f), Mathf.Sin(a) * spread);
                var size = V(1f, 0.62f, 1f) * radius * Next(2f, 2.9f);
                var blob = new Shape();
                blob.Add(clump, at, size, Color.white);
                blob.Paint(v => Color.Lerp(under, top, Mathf.Clamp01((v.y - at.y) / size.y + 0.55f)));
                near.Add(blob, Vector3.zero, Vector3.one, Color.white);
                if (i < 4) low.Add(rough, at, size * 1.15f, Color.Lerp(under, top, 0.55f));
                for (int n = 0; n < 34; n++) // leaves break up the outline
                {
                    var dir = V(Next(-1f, 1f), Next(-0.7f, 1f), Next(-1f, 1f)).normalized;
                    near.Add(leaf, at + Vector3.Scale(dir, size) * 0.47f,
                        Quaternion.FromToRotation(Vector3.up, (dir + Vector3.down * 0.5f).normalized), Vector3.one * Next(0.35f, 0.65f),
                        Color.Lerp(under, top, dir.y * 0.5f + 0.65f));
                }
            }
            var crown = new GameObject("Canopy");
            crown.transform.SetParent(World, false);
            crown.transform.position = foot + Vector3.up * (height + 0.7f);
            var high = Place("Leaves", near, Paint, crown.transform.position);
            var distant = Place("LeavesFar", low, Paint, crown.transform.position);
            high.transform.SetParent(crown.transform, true);
            distant.transform.SetParent(crown.transform, true);
            var lod = crown.AddComponent<LODGroup>();
            lod.SetLODs(new[]
            {
                new LOD(0.25f, new[] { high.GetComponent<Renderer>() }),
                new LOD(0.01f, new[] { distant.GetComponent<Renderer>() })
            });
            lod.RecalculateBounds();

            for (int i = 0; i < 7; i++) // hanging moss
            {
                float a = Next(0f, 6.28f), r = radius * Next(1.6f, 2.8f), drop = Next(0.8f, 2.6f);
                var from = foot + V(Mathf.Cos(a) * r, height + Next(0f, 0.6f), Mathf.Sin(a) * r);
                for (float y = 0f; y < drop; y += 0.22f)
                    Put(Foliage, leaf, from + Vector3.down * y, Quaternion.Euler(0f, y * 200f, 165f), Vector3.one * 0.27f, Hex("#7DB640"));
            }
        }

        public void Boulder(Vector3 foot, float radius, float height, int seed, bool climbable = true)
        {
            var mesh = Saved("Rock" + seed % 3, () =>
            {
                var shape = Shape.Lathe(new[] { 1f, 1.06f, 0.92f, 0.55f }, new[] { 0f, 0.32f, 0.72f, 1f }, 13, 0.13f, seed % 3).Faceted();
                for (int i = 0; i + 2 < shape.C.Count; i += 3)
                {
                    float y = (shape.V[i].y + shape.V[i + 1].y + shape.V[i + 2].y) / 3f;
                    Color stone = Winter
                        ? Color.Lerp(Hex("#45536B"), Hex("#7E8DA4"), y + Hash(i, seed) * 0.2f)
                        : Color.Lerp(Hex("#4F5663"), Hex("#8D8C93"), y + Hash(i, seed) * 0.2f);
                    if (y > 0.8f) stone = Hex(Winter ? "#EEF4FC" : "#5F9238") * (0.85f + Hash(i, 3) * 0.3f);
                    shape.C[i] = shape.C[i + 1] = shape.C[i + 2] = stone;
                }
                return shape;
            });
            Convex("Boulder", mesh, Paint, foot, new Vector3(radius, height, radius), seed * 71f, climbable);
            Shadow(foot, radius * 1.5f);
        }

        /// <summary>A sagging plank bridge with rope rails.</summary>
        public void Bridge(Vector3 from, Vector3 to, float width = 1.2f)
        {
            float length = Vector3.Distance(from, to);
            int planks = Mathf.Max(2, Mathf.CeilToInt(length / 0.55f));
            Vector3 side = Vector3.Cross(Vector3.up, to - from).normalized * (width * 0.5f);
            Vector3 previous = from;
            for (int i = 1; i <= planks; i++)
            {
                float t = i / (float)planks;
                Vector3 point = Vector3.Lerp(from, to, t) + Vector3.down * (Mathf.Sin(t * Mathf.PI) * length * 0.04f);
                var along = point - previous;
                Box("Plank", (point + previous) * 0.5f + Vector3.down * 0.06f, new Vector3(width, 0.12f, along.magnitude * 0.92f),
                    Wood, true, SurfaceKind.Normal, Quaternion.LookRotation(along));
                for (int s = -1; s <= 1; s += 2)
                {
                    Beam(previous + side * s + Vector3.up * 0.7f, point + side * s + Vector3.up * 0.7f, 0.07f, Rope, false);
                    if (i % 3 == 0) Beam(point + side * s, point + side * s + Vector3.up * 0.7f, 0.05f, Rope, false);
                }
                previous = point;
            }
        }

        public void Vine(Vector3 pivot, float length)
        {
            var go = new GameObject("Vine");
            go.transform.SetParent(World, false);
            go.transform.position = pivot;
            var trigger = go.AddComponent<CapsuleCollider>();
            trigger.isTrigger = true;
            trigger.radius = 0.12f;
            trigger.height = length;
            trigger.center = Vector3.down * length * 0.5f;
            go.AddComponent<SwingAnchor>().length = length;
            Beam(pivot, pivot + Vector3.down * length, 0.08f, LeafLight, false);
            Decor(pivot + Vector3.down * length, Vector3.one * 0.22f, Marker);
        }

        public void LaunchPad(Vector3 position, Vector3 landing, float arc = 2f)
        {
            Box("Launch Pad", position + Vector3.up * 0.08f, new Vector3(1.6f, 0.16f, 1.6f), Pad, false);
            var go = new GameObject("Launch Pad Trigger");
            go.transform.position = position + Vector3.up * 0.16f;
            var target = new GameObject("Target").transform;
            target.SetParent(go.transform, true);
            // The launch is solved for the head, which rides above the feet.
            target.position = landing + Vector3.up * 0.2f;
            var pad = go.AddComponent<LaunchPad>();
            pad.target = target;
            pad.arcHeight = arc;
            Pads.Add(pad);
        }

        /// <summary>Adds the player, menus, spawns and managers, then saves the scene.</summary>
        public void Finish(GameObject playerPrefab, CreatureDefinition[] creatures, Vector3[] spawnPoints, Vector3 board,
            params (string route, Vector3[] points)[] routes)
        {
            var spawns = new GameObject("Spawns").AddComponent<SpawnManager>();
            foreach (var p in spawnPoints)
            {
                var point = new GameObject("Spawn").transform;
                point.SetParent(spawns.transform, false);
                point.position = p;
            }

            var instance = (GameObject)PrefabUtility.InstantiatePrefab(playerPrefab);
            var player = instance.GetComponent<VRPlayerController>();
            player.spawns = spawns;

            var game = new GameObject("GameManager").AddComponent<GameManager>();
            game.player = player;
            game.creatures = creatures;

            var environment = new GameObject("EnvironmentManager").AddComponent<EnvironmentManager>();
            environment.player = player;
            environment.launchPads = Pads.ToArray();

            var main = Menu<MainMenu>("MainMenu", player);
            main.transform.position = board;
            main.game = game;
            var pause = Menu<PauseMenu>("PauseMenu", player);
            var settings = Menu<SettingsMenu>("SettingsMenu", player);
            pause.settings = settings;
            settings.pause = pause;
            main.pause = pause;
            settings.gameObject.SetActive(false);

            // The four WILDS on show beside the menu board.
            for (int i = 0; i < creatures.Length; i++)
            {
                var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(
                    ProjectBuilder.Root + "/Prefabs/" + creatures[i].displayName + ".prefab");
                var display = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
                display.transform.SetPositionAndRotation(new Vector3(-2.2f - i * 0.9f, 0.08f, board.z),
                    Quaternion.Euler(0f, 180f, 0f));
                // Talk and the try-on WILDS pull faces with you: louder is goofier.
                var voiceFace = display.AddComponent<VoiceFace>();
                voiceFace.source = player.GetComponent<VoiceLevel>();
                voiceFace.target = display.GetComponent<WildCreature>();
            }

            // A mirror by the board: your own WILD copies you, so you can see yourself and your faces.
            var mirrorSurface = new GameObject("MirrorSurface").transform;
            mirrorSurface.position = new Vector3(board.x + 2.6f, 0f, board.z - 0.1f);
            mirrorSurface.rotation = Quaternion.identity;   // forward (+z) is the reflecting normal, facing the player
            var mirror = new GameObject("Mirror").AddComponent<MirrorStand>();
            mirror.player = player;
            mirror.voice = player.GetComponent<VoiceLevel>();
            mirror.session = game;
            mirror.creatures = creatures;
            mirror.surface = mirrorSurface;

            foreach (var (route, points) in routes)
            {
                var r = new GameObject("Route " + route).AddComponent<ChallengeRoute>();
                r.routeName = route;
                r.player = player;
                foreach (var p in points)
                {
                    var checkpoint = new GameObject("Checkpoint").transform;
                    checkpoint.SetParent(r.transform, false);
                    checkpoint.position = p;
                    Decor(p + Vector3.up * 0.7f, new Vector3(0.18f, 0.18f, 0.18f), Marker);
                }
                // Not a child of the route: children are checkpoints.
                r.board = WorldButton.Label(World, Vector3.zero, route);
                r.board.transform.position = points[0] + Vector3.up * 1.2f;
            }

            OnReady?.Invoke(player, game);

            Flush();
            StaticOcclusionCulling.Compute();
            EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene(), ProjectBuilder.Root + "/Scenes/" + name + ".unity");
        }

        /// <summary>A poke panel placed in the world: the lobby's mode kiosks and map boards.</summary>
        public T Panel<T>(string label, VRPlayerController player, Vector3 position, float yaw) where T : MenuPanel
        {
            var panel = Menu<T>(label, player);
            panel.transform.SetPositionAndRotation(position, Quaternion.Euler(0f, yaw, 0f));
            return panel;
        }

        T Menu<T>(string label, VRPlayerController player) where T : MenuPanel
        {
            var menu = new GameObject(label).AddComponent<T>();
            menu.player = player;
            menu.buttonMaterial = ProjectBuilder.Stylized("Button", "#35285E", 0.8f, 0f);
            menu.buttonMesh = RoundBox(Vector3.one);
            return menu;
        }
    }
}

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
        public readonly List<LaunchPad> Pads = new List<LaunchPad>();
        public readonly Material Grass, Moss, Bark, Wood, Rock, DarkRock, Leaf, LeafLight, Rope, Ice, Bounce, Pad, Water, Marker;

        readonly string name;
        readonly Dictionary<string, Mesh> meshes = new Dictionary<string, Mesh>();
        readonly Mesh cube;

        public LevelKit(string name)
        {
            this.name = name;
            EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            World = new GameObject("World").transform;
            Grass = ProjectBuilder.Stylized("Grass", "#6DA544");
            Moss = ProjectBuilder.Stylized("MossStone", "#5F7D4A");
            Bark = ProjectBuilder.Stylized("Bark", "#7A5236");
            Wood = ProjectBuilder.Stylized("Wood", "#B07C46");
            Rock = ProjectBuilder.Stylized("Rock", "#7F8488");
            DarkRock = ProjectBuilder.Stylized("DarkRock", "#545A66");
            Leaf = ProjectBuilder.Stylized("Leaf", "#3F8F4A");
            LeafLight = ProjectBuilder.Stylized("LeafLight", "#86BC4E");
            Rope = ProjectBuilder.Stylized("Rope", "#C9A86A");
            Ice = ProjectBuilder.Stylized("Slide", "#8FE0F0", 0.3f, 0.4f);
            Bounce = ProjectBuilder.Stylized("Bouncy", "#E2598B", 0.2f, 0.3f);
            Pad = ProjectBuilder.Stylized("LaunchPad", "#FFC23C", 0.7f);
            Water = ProjectBuilder.Stylized("Water", "#BFEBFF", 0.6f, 0.3f);
            Marker = ProjectBuilder.Stylized("Marker", "#C45CFF", 0.9f);
            cube = ProjectBuilder.SaveMesh(Cube(), name + "_Cube");
        }

        // A unit cube with baked shading: darker underside and lower edges.
        static Mesh Cube()
        {
            var v = new List<Vector3>();
            var c = new List<Color>();
            var t = new List<int>();
            Vector3[] normals = { Vector3.up, Vector3.down, Vector3.left, Vector3.right, Vector3.forward, Vector3.back };
            foreach (var n in normals)
            {
                Vector3 a = Mathf.Abs(n.y) > 0.5f ? Vector3.right : Vector3.up;
                Vector3 b = Vector3.Cross(n, a);
                int i = v.Count;
                v.Add((n - a - b) * 0.5f); v.Add((n + a - b) * 0.5f); v.Add((n + a + b) * 0.5f); v.Add((n - a + b) * 0.5f);
                for (int k = 0; k < 4; k++) c.Add(Color.Lerp(new Color(0.62f, 0.62f, 0.7f), Color.white, v[i + k].y + 0.5f));
                t.Add(i); t.Add(i + 1); t.Add(i + 2); t.Add(i); t.Add(i + 2); t.Add(i + 3);
            }
            var mesh = new Mesh { name = "Cube" };
            mesh.SetVertices(v);
            mesh.SetColors(c);
            mesh.SetTriangles(t, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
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
            var go = Visual(label, cube, material, centre, rotation ?? Quaternion.identity, size);
            go.AddComponent<BoxCollider>();
            Surface(go, kind, climbable);
            return go;
        }

        public void Decor(Vector3 centre, Vector3 size, Material material, Quaternion? rotation = null) =>
            Visual("Decor", cube, material, centre, rotation ?? Quaternion.identity, size);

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
                var shape = Shape.Lathe(new[] { 1.25f, 1f, 0.93f, 0.9f, 0.85f }, new[] { 0f, 0.12f, 0.4f, 0.7f, 1f }, 14, 0.05f, 7).Faceted();
                for (int i = 0; i + 2 < shape.C.Count; i += 3)
                {
                    Vector3 mid = (shape.V[i] + shape.V[i + 1] + shape.V[i + 2]) / 3f;
                    float ridge = Noise(Mathf.Atan2(mid.z, mid.x) * 4f, mid.y * 2f);
                    Color bark = Color.Lerp(Hex("#5A3822"), Hex("#A06D42"), ridge);
                    if (mid.y < 0.14f) bark = Color.Lerp(bark, Hex("#4F7A30"), 0.5f);
                    shape.C[i] = shape.C[i + 1] = shape.C[i + 2] = bark;
                }
                return shape;
            });
            Convex("Trunk", trunk, Paint, foot, new Vector3(radius, height, radius), seed * 47f, true);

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
            var clump = Shape.Ball(11, 8, 0.2f, seed).Faceted();
            var rough = Shape.Ball(7, 5, 0.1f, seed).Faceted();
            var leaf = Shape.Leaf();
            Color under = Hex("#3A8A4E"), top = Hex(seed % 2 == 0 ? "#8FCB45" : "#63B04A");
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
                var shape = Shape.Lathe(new[] { 1f, 1.05f, 0.88f, 0.5f }, new[] { 0f, 0.35f, 0.75f, 1f }, 9, 0.18f, seed % 3).Faceted();
                for (int i = 0; i + 2 < shape.C.Count; i += 3)
                {
                    float y = (shape.V[i].y + shape.V[i + 1].y + shape.V[i + 2].y) / 3f;
                    Color stone = Color.Lerp(Hex("#4F5663"), Hex("#8D8C93"), y + Hash(i, seed) * 0.2f);
                    if (y > 0.8f) stone = Hex("#5F9238") * (0.85f + Hash(i, 3) * 0.3f);
                    shape.C[i] = shape.C[i + 1] = shape.C[i + 2] = stone;
                }
                return shape;
            });
            Convex("Boulder", mesh, Paint, foot, new Vector3(radius, height, radius), seed * 71f, climbable);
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
            }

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

            Flush();
            StaticOcclusionCulling.Compute();
            EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene(), ProjectBuilder.Root + "/Scenes/" + name + ".unity");
        }

        T Menu<T>(string label, VRPlayerController player) where T : MenuPanel
        {
            var menu = new GameObject(label).AddComponent<T>();
            menu.player = player;
            menu.buttonMaterial = ProjectBuilder.Stylized("Button", "#35285E", 0.8f, 0f);
            menu.buttonMesh = cube;
            return menu;
        }
    }
}

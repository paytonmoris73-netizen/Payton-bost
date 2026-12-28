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
    public class LevelKit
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
                for (int k = 0; k < 4; k++) c.Add(Color.Lerp(new Color(0.72f, 0.72f, 0.76f), Color.white, v[i + k].y + 0.5f));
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

        Mesh Lathe(string key, float[] radius, float[] height, int sides, float wobble, int seed)
        {
            if (!meshes.TryGetValue(key, out Mesh mesh))
                meshes[key] = mesh = ProjectBuilder.SaveMesh(CreatureMeshes.Lathe(radius, height, sides,
                    new Color(0.65f, 0.65f, 0.7f), Color.white, wobble, seed), name + "_" + key);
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

        /// <summary>A giant tree: flared trunk plus a two level of detail canopy.</summary>
        public void Tree(Vector3 foot, float radius, float height, int seed)
        {
            var trunk = Lathe("Trunk", new[] { 1.25f, 1f, 0.85f }, new[] { 0f, 0.12f, 1f }, 12, 0.06f, 7);
            Convex("Trunk", trunk, Bark, foot, new Vector3(radius, height, radius), seed * 47f, true);

            var near = Lathe("Canopy", new[] { 0.4f, 0.9f, 1f, 0.75f, 0.2f }, new[] { -0.45f, -0.25f, 0f, 0.3f, 0.5f }, 11, 0.16f, 3);
            var far = Lathe("CanopyFar", new[] { 0.5f, 1f, 0.3f }, new[] { -0.4f, 0f, 0.5f }, 6, 0.1f, 3);
            var random = new System.Random(seed);
            for (int i = 0; i < 3; i++)
            {
                float a = i * 2.1f + seed;
                var at = foot + new Vector3(Mathf.Cos(a) * radius * 1.6f, height + 0.6f + i * 0.8f, Mathf.Sin(a) * radius * 1.6f);
                float r = radius * (2.4f - i * 0.35f) + (float)random.NextDouble() * 0.4f;
                var scale = new Vector3(r, r * 0.9f, r);
                var material = i == 1 ? LeafLight : Leaf;
                var group = new GameObject("Canopy");
                group.transform.SetParent(World, false);
                group.transform.position = at;
                var high = Visual("High", near, material, at, Quaternion.identity, scale);
                var low = Visual("Low", far, material, at, Quaternion.identity, scale);
                high.transform.SetParent(group.transform, true);
                low.transform.SetParent(group.transform, true);
                var lod = group.AddComponent<LODGroup>();
                lod.SetLODs(new[]
                {
                    new LOD(0.25f, new[] { high.GetComponent<Renderer>() }),
                    new LOD(0.01f, new[] { low.GetComponent<Renderer>() })
                });
                lod.RecalculateBounds();
            }
        }

        public void Boulder(Vector3 foot, float radius, float height, int seed, Material material = null, bool climbable = true)
        {
            var mesh = Lathe("Rock" + seed % 3, new[] { 1f, 1.05f, 0.85f, 0.45f }, new[] { 0f, 0.35f, 0.75f, 1f }, 9, 0.18f, seed % 3);
            Convex("Boulder", mesh, material != null ? material : Rock, foot, new Vector3(radius, height, radius), seed * 71f, climbable);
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

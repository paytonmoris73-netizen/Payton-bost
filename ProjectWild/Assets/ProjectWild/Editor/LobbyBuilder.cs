using ProjectWild.Core;
using ProjectWild.Creatures;
using ProjectWild.Game;
using ProjectWild.UI;
using ProjectWild.World;
using UnityEditor;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// The TREEHOUSE FOREST: the lobby every session starts in. A giant tree in a canyon clearing
    /// with treehouse cabins, waterfalls, glowing crystals, wooden bridges and a cave entrance.
    /// No signs. Everything is climbable and the locomotion is unchanged.
    /// </summary>
    public static class LobbyBuilder
    {
        const string Models = "Assets/Models/Lobby/";

        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static Vector3 Ring(float angle, float radius, float y = 0f) =>
            Quaternion.Euler(0f, angle, 0f) * V(0f, 0f, radius) + Vector3.up * y;

        public static GameModeDefinition[] Modes()
        {
            return new[]
            {
                ProjectBuilder.Asset<GameModeDefinition>("Config/ModeTag.asset", m =>
                {
                    m.key = "tag"; m.displayName = "TAG"; m.tagline = "One tagger. Everyone runs.";
                    m.accent = Shape.Hex("#4FA3FF"); m.rulesBuilt = true;
                }),
                ProjectBuilder.Asset<GameModeDefinition>("Config/ModePvp.asset", m =>
                {
                    m.key = "pvp"; m.displayName = "PVP"; m.tagline = "Knock rivals off the high ground.";
                    m.accent = Shape.Hex("#FF5C7A"); m.rulesBuilt = false;
                }),
                ProjectBuilder.Asset<GameModeDefinition>("Config/ModeMining.asset", m =>
                {
                    m.key = "mining"; m.displayName = "MINING"; m.tagline = "Cut crystals out of the ice.";
                    m.accent = Shape.Hex("#FFC24A"); m.rulesBuilt = false;
                }),
                ProjectBuilder.Asset<GameModeDefinition>("Config/ModeDoom.asset", m =>
                {
                    m.key = "doom"; m.displayName = "DOOM"; m.tagline = "The doomed hunt. Last one clean wins.";
                    m.accent = Shape.Hex("#A05CFF"); m.rulesBuilt = true;
                })
            };
        }

        static GameObject PlaceModel(Transform parent, string subfolder, string file,
            Vector3 position, float yaw, Vector3 scale, bool solid = true)
        {
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(Models + subfolder + "/" + file);
            if (prefab == null) { Debug.LogWarning("Model not found: " + subfolder + "/" + file); return null; }
            var go = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
            go.name = subfolder;
            go.transform.SetParent(parent, false);
            go.transform.SetPositionAndRotation(position, Quaternion.Euler(0f, yaw, 0f));
            go.transform.localScale = scale;
            if (solid)
            {
                var mf = go.GetComponentInChildren<MeshFilter>();
                if (mf != null)
                {
                    var col = go.AddComponent<MeshCollider>();
                    col.sharedMesh = mf.sharedMesh;
                    col.convex = true;
                }
                var surf = go.AddComponent<ClimbableSurface>();
                surf.climbable = true;
            }
            GameObjectUtility.SetStaticEditorFlags(go,
                StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccluderStatic | StaticEditorFlags.OccludeeStatic);
            return go;
        }

        /// <summary>
        /// A treehouse cabin: wooden deck, climbable bark columns, a leaf covered roof and an
        /// imported cabin model for visual detail. No sign board.
        /// Returns the centre of its roof, for the bridges.
        /// </summary>
        static Vector3 Treehouse(LevelKit k, float angle, float distance, float width, float depth, float height)
        {
            var centre = Ring(angle, distance);
            var turn = Quaternion.Euler(0f, angle, 0f);
            var right = turn * Vector3.right;
            var back = turn * Vector3.forward;

            k.Box("Deck", centre + Vector3.up * 0.3f, V(width, 0.6f, depth), k.Wood, false,
                SurfaceKind.Normal, turn);

            float halfW = width * 0.5f - 0.6f, halfD = depth * 0.5f - 0.6f;
            for (int sx = -1; sx <= 1; sx += 2)
                for (int sz = -1; sz <= 1; sz += 2)
                {
                    var foot = centre + right * (halfW * sx) + back * (halfD * sz);
                    k.Box("Column", foot + Vector3.up * (height * 0.5f), V(0.44f, height, 0.44f), k.Bark, true,
                        SurfaceKind.Normal, turn);
                }

            var wall = centre + back * (depth * 0.5f) + Vector3.up * (height * 0.5f + 0.2f);
            k.Box("Wall", wall, V(width + 0.8f, height * 0.9f, 0.4f), k.Wood, true, SurfaceKind.Normal, turn);

            float pitch = 30f;
            float run = depth * 0.33f;
            float rise = run * Mathf.Tan(pitch * Mathf.Deg2Rad);
            var roof = centre + Vector3.up * (height + 0.3f + rise);
            for (int s = -1; s <= 1; s += 2)
            {
                var slope = turn * Quaternion.Euler(pitch * s, 0f, 0f);
                var at = centre + back * (run * s) + Vector3.up * (height + 0.3f + rise * 0.5f);
                k.Box("Roof", at, V(width + 0.9f, 0.3f, depth * 0.72f), k.Leaf, true,
                    SurfaceKind.Normal, slope);
            }
            k.Box("Ridge", roof, V(width + 1.1f, 0.3f, 0.34f), k.Bark, true, SurfaceKind.Normal, turn);

            PlaceModel(k.World, "TreehouseCabin", "treehouse_cabin.fbx",
                centre + Vector3.up * (height * 0.4f), angle, V(2.8f, 2.8f, 2.8f), false);

            return roof;
        }

        public static void Build(GameObject player, CreatureDefinition[] creatures)
        {
            var k = new LevelKit("Lobby") { Winter = false };
            var modes = Modes();

            k.Ground(Vector3.zero, 66f, 66f,
                Ring(0f, 23f), Ring(90f, 23f), Ring(135f, 24f), Ring(180f, 23f), Ring(225f, 24f), Ring(270f, 23f));
            k.Horizon();
            k.Plants(Vector3.zero, 50f, 50f, 500, 42);

            // --- the giant tree at the centre ---
            PlaceModel(k.World, "GiantTree", "giant_tree.fbx", V(0f, 0f, 0f),
                0f, V(4f, 5f, 4f));
            k.Tree(V(0f, 0f, 0f), 2.5f, 11f, 7);

            // --- the six treehouses ---
            var modeDeck = Treehouse(k, 0f, 17.5f, 15f, 7f, 5.2f);
            var mapDeck = Treehouse(k, 180f, 17f, 11f, 6f, 4.6f);
            var marketDeck = Treehouse(k, 270f, 17f, 10f, 7f, 4.8f);
            var boardDeck = Treehouse(k, 90f, 17f, 9f, 6f, 4.6f);
            var studioDeck = Treehouse(k, 225f, 18f, 9f, 6f, 4.6f);
            var rewardDeck = Treehouse(k, 135f, 18f, 9f, 6f, 4.6f);

            // Mode kiosks under the Game Modes treehouse
            string[] accents = { "#4FA3FF", "#FF5C7A", "#FFC24A", "#A05CFF" };
            for (int i = 0; i < accents.Length; i++)
            {
                float x = -5.4f + i * 3.6f;
                var face = ProjectBuilder.Stylized("Mode" + i, accents[i], 0.45f, 0.3f);
                k.Box("Kiosk Plinth", V(x, 0.55f, 15.4f), V(3.1f, 1.1f, 1.1f), k.Wood);
                k.Box("Kiosk Panel", V(x, 1.95f, 15.5f), V(2.9f, 1.7f, 0.3f), face, false);
            }

            // Map boards on the Maps treehouse
            for (int i = 0; i < 4; i++)
            {
                float x = -4.2f + i * 2.8f;
                k.Box("Map Plinth", V(x, 0.5f, -14.9f), V(2.4f, 1f, 1f), k.Wood);
                k.Box("Map Panel", V(x, 1.75f, -14.9f), V(2.3f, 1.5f, 0.28f), k.Moss, false);
            }

            // Wooden bridges between treehouse roofs
            k.Bridge(modeDeck + V(-5f, 0f, 0f), marketDeck + V(0f, 0f, 4f));
            k.Bridge(marketDeck + V(0f, 0f, -4f), studioDeck + V(0f, 0f, 3f));
            k.Bridge(studioDeck + V(3f, 0f, 0f), mapDeck + V(-4f, 0f, 0f));
            k.Bridge(mapDeck + V(4f, 0f, 0f), rewardDeck + V(0f, 0f, -3f));
            k.Bridge(rewardDeck + V(0f, 0f, 3f), boardDeck + V(0f, 0f, -3f));
            k.Bridge(boardDeck + V(0f, 0f, 3f), modeDeck + V(5f, 0f, 0f));

            // Imported bridge models along some walkways
            PlaceBridgeModel(k.World, modeDeck + V(-5f, 0f, 0f), marketDeck + V(0f, 0f, 4f));
            PlaceBridgeModel(k.World, studioDeck + V(3f, 0f, 0f), mapDeck + V(-4f, 0f, 0f));
            PlaceBridgeModel(k.World, rewardDeck + V(0f, 0f, 3f), boardDeck + V(0f, 0f, -3f));

            k.LaunchPad(V(0f, 0.25f, 6.5f), modeDeck + V(0f, 0.4f, 0f), 3f);

            // --- canyon walls with imported cliff models ---
            k.Cliff(0f, 34f, 33f, 15f, 3);
            k.Cliff(90f, 34f, 33f, 13f, 4);
            k.Cliff(180f, 34f, 33f, 14f, 5);
            k.Cliff(270f, 34f, 33f, 13f, 6);
            for (int i = 0; i < 6; i++)
            {
                float angle = i * 60f;
                PlaceModel(k.World, "CliffWall", "cliff_wall.fbx", Ring(angle, 31f, 1f),
                    angle + 180f, V(5f, 5f, 3f), false);
            }

            // --- waterfall on the back cliff ---
            k.Waterfall(Ring(200f, 30f), 20f, 7f, 13f);
            PlaceModel(k.World, "Waterfall", "waterfall.fbx", Ring(200f, 29f, 2f),
                20f, V(3.5f, 4f, 3.5f), false);

            // --- glowing crystals scattered around the clearing ---
            for (int i = 0; i < 8; i++)
            {
                var at = Ring(i * 45f + 15f, 8f + (i % 3) * 3f);
                float s = 0.7f + (i % 3) * 0.3f;
                PlaceModel(k.World, "Crystal", "crystal.fbx", at, i * 47f, V(s, s, s), false);
                k.Crystals(at + V(0f, s * 0.4f, 0f), "#7FD9FF", s * 0.5f);
            }

            // --- cave entrance ---
            PlaceModel(k.World, "CaveEntrance", "cave_entrance.fbx", Ring(225f, 22f),
                45f, V(3.5f, 3.5f, 3.5f));

            // Forest trees around the perimeter
            for (int i = 0; i < 28; i++)
            {
                float angle = i * 12.86f + (i % 3) * 3f;
                float radius = 24f + (i % 4) * 2.5f;
                k.Tree(Ring(angle, radius), 1.6f + (i % 4) * 0.6f, 6f + (i % 5) * 1.5f, 300 + i);
            }

            // Boulders for variety
            for (int i = 0; i < 10; i++)
            {
                float angle = i * 36f + 18f;
                k.Boulder(Ring(angle, 19f + (i % 3) * 2.5f), 1.5f + (i % 3) * 0.5f,
                    1.2f + (i % 2) * 0.6f, 50 + i);
            }

            // Vines hanging from the treehouse area
            for (int i = 0; i < 8; i++)
            {
                float angle = i * 45f;
                k.Vine(Ring(angle, 15f, 7f + (i % 3) * 0.6f), 4f + (i % 2) * 1.5f);
            }

            var spawns = new Vector3[8];
            for (int i = 0; i < spawns.Length; i++) spawns[i] = Ring(i * 45f + 22f, 6.6f, 0.3f);

            var board = V(-6f, 1.45f, -13.6f);

            k.OnReady = (vr, game) =>
            {
                var session = new GameObject("LobbySession").AddComponent<LobbySession>();
                session.modes = modes;

                var readout = WorldButton.Label(k.World, Vector3.zero, "");
                readout.transform.SetPositionAndRotation(V(0f, 2.5f, 7.6f), Quaternion.Euler(0f, 180f, 0f));
                readout.fontSize = 70;
                session.readout = readout;

                for (int i = 0; i < modes.Length; i++)
                {
                    float x = -5.4f + i * 3.6f;
                    var kiosk = k.Panel<LobbyKiosk>("Kiosk " + modes[i].displayName, vr,
                        V(x, 1.95f, 15.3f), 180f);
                    kiosk.mode = modes[i];
                    kiosk.session = session;
                }

                var maps = new[]
                {
                    ("Lost Jungle", "LostJungle", "canopy, cliffs, waterfalls", true),
                    ("Frostfall", "Frostfall", "frozen canyon, ice climb", true),
                    ("Movement Lab", "MovementLab", "practice routes", true),
                    ("Neon City", "", "", false)
                };
                for (int i = 0; i < maps.Length; i++)
                {
                    var (label, scene, blurb, built) = maps[i];
                    float x = -4.2f + i * 2.8f;
                    var panel = k.Panel<MapBoard>("Map " + label, vr, V(x, 1.7f, -14.6f), 0f);
                    panel.session = session;
                    panel.mapName = label;
                    panel.sceneName = scene;
                    panel.blurb = blurb;
                    panel.built = built;
                }
            };

            k.Finish(player, creatures, spawns, board);
        }

        static void PlaceBridgeModel(Transform parent, Vector3 from, Vector3 to)
        {
            var mid = (from + to) * 0.5f;
            var dir = to - from;
            PlaceModel(parent, "WoodBridge", "wood_bridge.fbx", mid,
                Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg, V(1.5f, 1.5f, 1.5f), false);
        }
    }
}

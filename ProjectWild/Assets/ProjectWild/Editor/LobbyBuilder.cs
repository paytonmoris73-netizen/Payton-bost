using ProjectWild.Core;
using ProjectWild.Creatures;
using ProjectWild.Game;
using ProjectWild.UI;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// The WINTER LODGE: the lobby every session starts in. A snowed-in timber village around a lit
    /// tree, with a kiosk per game mode, map boards, and the try-on stand for the WILDS.
    /// Everything here is our own design; it is not a copy of another game's hub.
    /// It is a real level, not a flat menu: the whole village is climbable and the locomotion is unchanged.
    /// </summary>
    public static class LobbyBuilder
    {
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static Vector3 Ring(float angle, float radius, float y = 0f) =>
            Quaternion.Euler(0f, angle, 0f) * V(0f, 0f, radius) + Vector3.up * y;

        public static GameModeDefinition[] Modes()
        {
            // rulesBuilt is true only where ProjectWild.Core really has the rules. Tag and the infection
            // chase (DOOM) are implemented and unit tested; PVP and MINING are names on a board so far.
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

        public static void Build(GameObject player, CreatureDefinition[] creatures)
        {
            var k = new LevelKit("Lobby") { Winter = true };
            var modes = Modes();

            k.Ground(Vector3.zero, 66f, 66f,
                Ring(0f, 23f), Ring(90f, 23f), Ring(135f, 24f), Ring(180f, 23f), Ring(225f, 24f), Ring(270f, 23f));
            k.Horizon();

            // --- the plaza: two squares crossed, so it reads as an eight sided court ---
            k.Box("Plaza", V(0f, 0.12f, 0f), V(17f, 0.24f, 17f), k.Paving, false);
            k.Box("Plaza", V(0f, 0.12f, 0f), V(17f, 0.24f, 17f), k.Paving, false, SurfaceKind.Normal,
                Quaternion.Euler(0f, 45f, 0f));
            k.Box("Hearth Step", V(0f, 0.3f, 0f), V(5.4f, 0.36f, 5.4f), k.Paving, false);
            k.Box("Hearth Step", V(0f, 0.3f, 0f), V(5.4f, 0.36f, 5.4f), k.Paving, false, SurfaceKind.Normal,
                Quaternion.Euler(0f, 45f, 0f));

            k.ChristmasTree(V(0f, 0.48f, 0f), 9.5f, 7);
            for (int i = 0; i < 14; i++)
            {
                var at = Ring(i * 26f + 7f, 2.6f + (i % 3) * 0.5f, 0.48f);
                k.Gift(at, 0.3f + (i % 4) * 0.08f, 40 + i);
            }

            // Benches around the hearth, low enough to vault.
            for (int i = 0; i < 4; i++)
            {
                var at = Ring(i * 90f + 45f, 4.4f, 0.24f);
                k.Box("Bench", at + Vector3.up * 0.3f, V(2.6f, 0.26f, 0.7f), k.TimberBlock, true,
                    SurfaceKind.Normal, Quaternion.Euler(0f, i * 90f + 45f, 0f));
            }

            // --- the ring terrace: a raised walk with railings, candy posts and strung lights ---
            BuildTerrace(k);

            // --- the six buildings ---
            var modeDeck = Lodge(k, 0f, 17.5f, 15f, 7f, 5.2f, "Game Modes");
            var mapDeck = Lodge(k, 180f, 17f, 11f, 6f, 4.6f, "Maps");
            var marketDeck = Lodge(k, 270f, 17f, 10f, 7f, 4.8f, "Wild Market");
            var boardDeck = Lodge(k, 90f, 17f, 9f, 6f, 4.6f, "Standings");
            var studioDeck = Lodge(k, 225f, 18f, 9f, 6f, 4.6f, "Try-On Stand");
            var rewardDeck = Lodge(k, 135f, 18f, 9f, 6f, 4.6f, "Winter Event");

            // The mode kiosks themselves: a lit cabinet each, under the pavilion roof.
            string[] accents = { "#4FA3FF", "#FF5C7A", "#FFC24A", "#A05CFF" };
            for (int i = 0; i < accents.Length; i++)
            {
                float x = -5.4f + i * 3.6f;
                var face = ProjectBuilder.Stylized("Mode" + i, accents[i], 0.45f, 0.3f);
                k.Box("Kiosk Plinth", V(x, 0.55f, 15.4f), V(3.1f, 1.1f, 1.1f), k.TimberBlock);
                k.Box("Kiosk Panel", V(x, 1.95f, 15.5f), V(2.9f, 1.7f, 0.3f), face, false);
                k.Decor(V(x, 1.95f, 15.3f), V(2.55f, 1.4f, 0.18f), k.Snow);
                k.LanternPost(V(x - 1.7f, 2.9f, 15.3f));
                k.LanternPost(V(x + 1.7f, 2.9f, 15.3f));
            }

            Market(k);
            for (int i = 0; i < 4; i++)
            {
                float x = -4.2f + i * 2.8f;
                k.Box("Map Plinth", V(x, 0.5f, -14.9f), V(2.4f, 1f, 1f), k.TimberBlock);
                k.Box("Map Panel", V(x, 1.75f, -14.9f), V(2.3f, 1.5f, 0.28f), i < 3 ? k.IceBlock : k.ColdRock, false);
                k.Decor(V(x, 1.75f, -14.78f), V(2f, 1.2f, 0.18f), k.Snow);
            }

            Rewards(k);

            // Rope bridges between the roofs: the high route around the village.
            k.Bridge(modeDeck + V(-5f, 0f, 0f), marketDeck + V(0f, 0f, 4f));
            k.Bridge(marketDeck + V(0f, 0f, -4f), studioDeck + V(0f, 0f, 3f));
            k.Bridge(studioDeck + V(3f, 0f, 0f), mapDeck + V(-4f, 0f, 0f));
            k.Bridge(mapDeck + V(4f, 0f, 0f), rewardDeck + V(0f, 0f, -3f));
            k.Bridge(rewardDeck + V(0f, 0f, 3f), boardDeck + V(0f, 0f, -3f));
            k.Bridge(boardDeck + V(0f, 0f, 3f), modeDeck + V(5f, 0f, 0f));

            // A launch pad back up to the mode pavilion roof, for when you fall off the high route.
            k.LaunchPad(V(0f, 0.25f, 6.5f), modeDeck + V(0f, 0.4f, 0f), 3f);

            // --- the valley around the village ---
            k.Cliff(0f, 34f, 33f, 15f, 3);
            k.Cliff(90f, 34f, 33f, 13f, 4);
            k.Cliff(180f, 34f, 33f, 14f, 5);
            k.Cliff(270f, 34f, 33f, 13f, 6);
            for (int i = 0; i < 34; i++)
            {
                float angle = i * 10.6f + (i % 3) * 4f;
                float radius = 25f + (i % 4) * 2.2f;
                k.Pine(Ring(angle, radius), 4.5f + (i % 5) * 1.3f, 300 + i, i % 3 == 0);
            }
            for (int i = 0; i < 10; i++) k.Drift(Ring(i * 36f + 18f, 21f + (i % 3) * 3f), 2.4f, 60 + i);
            // Braziers: the warm light sources at ground level.
            for (int i = 0; i < 4; i++)
            {
                var at = Ring(i * 90f + 45f, 9.2f, 0.25f);
                k.Box("Brazier", at + Vector3.up * 0.4f, V(0.9f, 0.8f, 0.9f), k.ColdRock, true);
                k.Decor(at + Vector3.up * 0.85f, V(0.72f, 0.2f, 0.72f), k.Pad);
                k.Crystals(at + Vector3.up * 0.95f, "#FFB65C", 0.4f);
            }

            k.SnowFolk(V(-6.5f, 0f, 9.5f), 1.8f, 11);
            k.SnowFolk(V(8.5f, 0f, -7.5f), 1.6f, 12);

            var spawns = new Vector3[8];
            for (int i = 0; i < spawns.Length; i++) spawns[i] = Ring(i * 45f + 22f, 6.6f, 0.3f);

            // The try-on board, where Finish also stands the four WILDS on show.
            var board = V(-6f, 1.45f, -13.6f);

            k.OnReady = (vr, game) =>
            {
                var session = new GameObject("LobbySession").AddComponent<LobbySession>();
                session.modes = modes;

                var readout = WorldButton.Label(k.World, Vector3.zero, "");
                readout.transform.SetPositionAndRotation(V(0f, 2.5f, 7.6f), Quaternion.Euler(0f, 180f, 0f));
                readout.fontSize = 70;
                session.readout = readout;

                // Four kiosks under the pavilion, each with its own PLAY button.
                for (int i = 0; i < modes.Length; i++)
                {
                    float x = -5.4f + i * 3.6f;
                    var kiosk = k.Panel<LobbyKiosk>("Kiosk " + modes[i].displayName, vr, V(x, 1.95f, 15.3f), 180f);
                    kiosk.mode = modes[i];
                    kiosk.session = session;
                }

                // Map boards. Only the two that exist can be chosen.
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

        /// <summary>The raised ring walk around the plaza, with rails, posts and strung lights.</summary>
        static void BuildTerrace(LevelKit k)
        {
            const float radius = 11.5f;
            var posts = new Vector3[8];
            for (int i = 0; i < 8; i++)
            {
                float angle = i * 45f;
                var at = Ring(angle, radius);
                posts[i] = at;
                k.Box("Terrace", at + Vector3.up * 0.45f, V(7.4f, 0.9f, 2.6f), k.SnowBlock, true,
                    SurfaceKind.Normal, Quaternion.Euler(0f, angle, 0f));
                var post = at + Ring(angle, 1.5f);
                k.CandyPost(post, 3.2f);
                k.Decor(post + Ring(angle, 0.17f) + Vector3.up * 2.1f, V(0.7f, 1.3f, 0.06f),
                    i % 2 == 0 ? k.FestiveRed : k.FestiveGreen, Quaternion.Euler(0f, angle, 0f));
            }
            for (int i = 0; i < 8; i++)
            {
                var a = posts[i] + Ring(i * 45f, 1.5f) + Vector3.up * 3f;
                var b = posts[(i + 1) % 8] + Ring((i + 1) * 45f, 1.5f) + Vector3.up * 3f;
                k.StringLights(a, b, 9, 0.5f);
                k.Garland(posts[i] + Vector3.up * 1f, posts[(i + 1) % 8] + Vector3.up * 1f, 70 + i);
            }
        }

        /// <summary>
        /// A timber lodge: deck, climbable columns, a snow covered roof and a hanging sign.
        /// Returns the centre of its roof, for the bridges.
        /// </summary>
        static Vector3 Lodge(LevelKit k, float angle, float distance, float width, float depth, float height, string sign)
        {
            var centre = Ring(angle, distance);
            var turn = Quaternion.Euler(0f, angle, 0f);
            var right = turn * Vector3.right;
            var back = turn * Vector3.forward;

            k.Box(sign + " Deck", centre + Vector3.up * 0.3f, V(width, 0.6f, depth), k.TimberBlock, false,
                SurfaceKind.Normal, turn);
            float halfW = width * 0.5f - 0.6f, halfD = depth * 0.5f - 0.6f;
            for (int sx = -1; sx <= 1; sx += 2)
                for (int sz = -1; sz <= 1; sz += 2)
                {
                    var foot = centre + right * (halfW * sx) + back * (halfD * sz);
                    k.Box("Column", foot + Vector3.up * (height * 0.5f), V(0.44f, height, 0.44f), k.TimberBlock, true,
                        SurfaceKind.Normal, turn);
                }

            // A back wall, so the lodge reads as a building and the lit windows carry at night.
            var wall = centre + back * (depth * 0.5f) + Vector3.up * (height * 0.5f + 0.2f);
            k.Box(sign + " Wall", wall, V(width + 0.8f, height * 0.9f, 0.4f), k.TimberBlock, true, SurfaceKind.Normal, turn);
            for (int w = -1; w <= 1; w += 2)
            {
                var window = wall - back * 0.22f + right * (width * 0.26f * w) + Vector3.up * (height * 0.12f);
                k.Decor(window, V(1.1f, 1.3f, 0.12f), k.Lantern, turn);
                k.Decor(window, V(1.34f, 1.54f, 0.08f), k.FestiveGreen, turn);
            }

            // A pitched roof: two slopes to a ridge, each one snowed over and climbable.
            float pitch = 34f;   // steep, so snow reads as a ridge and not a white field
            float run = depth * 0.33f;
            float rise = run * Mathf.Tan(pitch * Mathf.Deg2Rad);
            var roof = centre + Vector3.up * (height + 0.3f + rise);
            for (int s = -1; s <= 1; s += 2)
            {
                var slope = turn * Quaternion.Euler(pitch * s, 0f, 0f);
                var at = centre + back * (run * s) + Vector3.up * (height + 0.3f + rise * 0.5f);
                k.Box(sign + " Roof", at, V(width + 0.9f, 0.34f, depth * 0.72f), k.TimberBlock, true, SurfaceKind.Normal, slope);
                // Snow sits short of the eave, so a band of dark timber edges the roof.
                k.Decor(at + slope * V(0f, 0.25f, -0.12f * s), V(width + 0.92f, 0.16f, depth * 0.62f), k.Snow, slope);
                k.Decor(at + slope * V(0f, 0.04f, depth * 0.36f * s), V(width + 0.94f, 0.3f, 0.18f), k.Bark, slope);
            }
            k.Box(sign + " Ridge", roof, V(width + 1.1f, 0.3f, 0.34f), k.Bark, true, SurfaceKind.Normal, turn);
            k.Decor(roof + Vector3.up * 0.2f, V(width + 1.1f, 0.14f, 0.4f), k.Snow, turn);

            // Icicles along the front eave.
            var eaveY = height + 0.3f + rise * 0.5f - run * Mathf.Tan(pitch * Mathf.Deg2Rad) * 0.5f;
            k.Icicles(centre + right * (width * 0.46f) - back * (depth * 0.52f) + Vector3.up * eaveY,
                centre - right * (width * 0.46f) - back * (depth * 0.52f) + Vector3.up * eaveY, 0.5f, (int)angle + 9);
            k.Garland(roof + right * (width * 0.5f) - back * (depth * 0.5f) + Vector3.down * 0.3f,
                roof - right * (width * 0.5f) - back * (depth * 0.5f) + Vector3.down * 0.3f, (int)angle + 3);
            k.Wreath(centre - back * (depth * 0.5f + 0.1f) + Vector3.up * (height * 0.72f), angle + 180f, 0.55f);
            k.LanternPost(centre + right * (width * 0.5f - 0.2f) - back * (depth * 0.5f - 0.2f) + Vector3.up * 2.3f, 1f);
            k.LanternPost(centre - right * (width * 0.5f - 0.2f) - back * (depth * 0.5f - 0.2f) + Vector3.up * 2.3f, 1f);

            // The hanging sign board, lit, facing the plaza.
            var plate = centre - back * (depth * 0.5f + 0.3f) + Vector3.up * (height * 0.82f);
            k.Beam(plate + right * (width * 0.28f) + Vector3.up * 0.5f, plate + right * (width * 0.28f), 0.07f, k.Rope, false);
            k.Beam(plate - right * (width * 0.28f) + Vector3.up * 0.5f, plate - right * (width * 0.28f), 0.07f, k.Rope, false);
            k.Decor(plate, V(width * 0.6f, 0.7f, 0.18f), k.FestiveGreen, turn);
            var label = WorldButton.Label(k.World, Vector3.zero, sign.ToUpperInvariant());
            label.transform.SetPositionAndRotation(plate - back * 0.12f, Quaternion.Euler(0f, angle + 180f, 0f));
            label.fontSize = 80;
            return roof;
        }

        /// <summary>The market: shelves of cosmetics. Decoration, and the sign says so.</summary>
        static void Market(LevelKit k)
        {
            var centre = Ring(270f, 17f);
            var turn = Quaternion.Euler(0f, 270f, 0f);
            for (int shelf = 0; shelf < 3; shelf++)
            {
                var at = centre + turn * V(0f, 0.9f + shelf * 1.1f, 2.2f);
                k.Decor(at, V(8f, 0.12f, 1.1f), k.TimberBlock, turn);
                for (int i = 0; i < 9; i++)
                {
                    var item = at + turn * V(-3.4f + i * 0.85f, 0.3f, 0f);
                    k.Gift(item - Vector3.up * 0.25f, 0.26f, shelf * 10 + i);
                }
            }
            var note = WorldButton.Label(k.World, Vector3.zero, "WILD MARKET\nnothing for sale yet:\nno shop, no currency, no online");
            note.transform.SetPositionAndRotation(centre + turn * V(0f, 1.6f, -2.6f), Quaternion.Euler(0f, 90f, 0f));

            var standings = Ring(90f, 17f);
            var empty = WorldButton.Label(k.World, Vector3.zero,
                "STANDINGS\nempty until online play exists\nno scores are recorded yet");
            empty.transform.SetPositionAndRotation(standings + V(-2.4f, 1.9f, 0f), Quaternion.Euler(0f, 270f, 0f));
        }

        /// <summary>The winter event corner: a gift pile and an honest notice.</summary>
        static void Rewards(LevelKit k)
        {
            var centre = Ring(135f, 18f);
            for (int i = 0; i < 16; i++)
            {
                var at = centre + Ring(i * 47f, 1f + (i % 4) * 0.7f) + Vector3.up * (0.6f + (i % 3) * 0.35f);
                k.Gift(at, 0.34f + (i % 3) * 0.1f, 200 + i);
            }
            k.Crystals(centre + V(0f, 0.65f, -2.2f), "#7FD9FF", 1.1f);
            var note = WorldButton.Label(k.World, Vector3.zero,
                "WINTER EVENT\ndecoration only:\nno rewards, no daily streak, no crystals to earn");
            note.transform.SetPositionAndRotation(centre + V(0f, 2.1f, -2.8f), Quaternion.Euler(0f, 315f, 0f));
        }
    }
}

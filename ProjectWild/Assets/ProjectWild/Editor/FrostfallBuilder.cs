using ProjectWild.Core;
using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// FROSTFALL: a frozen mountain canyon. One basin, seven areas, all reachable from each other by climbing:
    /// the Central Base in the middle, the Frozen Fall and High Cliff Network to the north, Ice Caverns west,
    /// Pine Forest north west, the Frozen Outpost south west and the Snowy Mountain south east.
    ///
    /// Layout rules used throughout:
    ///  - Rock and timber are climbable. Smooth ice walls and the canyon walls are not, so there is always a
    ///    chosen way up rather than a free climb out of the map.
    ///  - No perch is reachable by only one route, so a tagger can always follow.
    ///  - Nothing encloses a player: every tunnel and cave has two mouths.
    /// </summary>
    public static class FrostfallBuilder
    {
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

        public static void Build(GameObject player, CreatureDefinition[] creatures)
        {
            var k = new LevelKit("Frostfall") { Winter = true };

            // ---- the canyon floor -------------------------------------------------------------
            // Trampled snow leads from the courtyard to each area's entrance.
            k.Ground(V(0, 0, 0), 76, 92, V(-22, 0, 14), V(20, 0, -20), V(-20, 0, -18), V(4, 0, 30));
            k.Horizon();
            for (int i = 0; i < 90; i++)
            {
                float a = i * 137.5f, r = 8f + (i % 17) * 2.2f;
                var at = V(Mathf.Cos(a * Mathf.Deg2Rad) * r, 0f, Mathf.Sin(a * Mathf.Deg2Rad) * r * 1.2f);
                if (at.magnitude > 9f && i % 2 == 0) k.Drift(at, 1.3f + (i % 5) * 0.6f, i);
            }

            // ---- canyon walls -----------------------------------------------------------------
            // High and unclimbable: you leave the floor by the routes below, not by the walls.
            k.Cliff(0f, 39f, 45.5f, 26f, 2);     // north, behind the frozen fall
            k.Cliff(180f, 39f, 45.5f, 22f, 3);   // south
            k.Cliff(90f, 46f, 37.5f, 24f, 4);    // east
            k.Cliff(270f, 46f, 37.5f, 24f, 5);   // west
            for (int side = 0; side < 4; side++)
            {
                var turn = Quaternion.Euler(0f, side * 90f, 0f);
                for (int i = -4; i <= 4; i++)
                    k.Boulder(turn * V(i * 8f + (side % 2) * 3f, 0, side % 2 == 0 ? 34f : 29f),
                        2f + Mathf.Abs(i % 3) * 0.7f, 2.4f + Mathf.Abs((i * 5 + side) % 4) * 1.1f, i + 30 + side, false);
            }

            // ---- 1. CENTRAL BASE ---------------------------------------------------------------
            // An open courtyard you can see right across, ringed by timber that is all climbable.
            k.Box("Courtyard Step", V(0, 0.2f, 0), V(16, 0.4f, 16), k.SnowBlock);
            k.SnowCap(V(0, 0.4f, 0), V(16, 0, 16), 1);
            foreach (var corner in new[] { V(-7, 0, -7), V(7, 0, -7), V(-7, 0, 7), V(7, 0, 7) })
            {
                k.Box("Lodge Post", corner + V(0, 2.2f, 0), V(0.5f, 4.4f, 0.5f), k.TimberBlock);
                k.LanternPost(corner + V(0, 4.1f, 0));
            }
            // The lodge: a roofed shelter on the east side, like the one in the reference.
            k.Box("Lodge Floor", V(10, 0.45f, 2), V(9, 0.5f, 10), k.TimberBlock);
            k.DeckTrim(V(10, 0.7f, 2), 9f);
            for (float z = -2.4f; z <= 6.4f; z += 4.4f)
            {
                k.Box("Lodge Column", V(6.2f, 2.6f, z), V(0.55f, 4.6f, 0.55f), k.TimberBlock);
                k.LanternPost(V(6.2f, 4.4f, z));
            }
            k.Box("Lodge Roof", V(10.4f, 5.1f, 2), V(10, 0.45f, 11), k.TimberBlock, true, SurfaceKind.Normal,
                Quaternion.Euler(0f, 0f, 9f));
            k.SnowCap(V(10.4f, 5.4f, 2), V(9.6f, 0, 10.6f), 4);
            k.Beam(V(6.2f, 4.9f, -2.4f), V(6.2f, 4.9f, 6.4f), 0.3f, k.TimberBlock, true);

            // Gathering spots: benches and a fire ring you can stand on.
            for (int i = 0; i < 4; i++)
            {
                float a = 90f * i + 45f;
                var at = V(Mathf.Cos(a * Mathf.Deg2Rad), 0f, Mathf.Sin(a * Mathf.Deg2Rad)) * 4.6f;
                k.Box("Bench", at + V(0, 0.65f, 0), V(2.4f, 0.4f, 0.7f), k.TimberBlock, true, SurfaceKind.Normal,
                    Quaternion.Euler(0f, -a, 0f));
            }
            for (int i = 0; i < 9; i++)
            {
                float a = i * 40f * Mathf.Deg2Rad;
                k.Boulder(V(Mathf.Cos(a) * 1.5f, 0.4f, Mathf.Sin(a) * 1.5f), 0.4f, 0.45f, i + 60, false);
            }
            k.LanternPost(V(0, 0.4f, 0), 0.9f);

            // Elevated walkways out of the base, one to each neighbouring area.
            k.Box("Walkway North", V(-1, 5.6f, 13), V(3, 0.4f, 14), k.TimberBlock);
            k.Box("Walkway West", V(-13, 4.4f, 1), V(14, 0.4f, 3), k.TimberBlock);
            for (int i = 0; i < 4; i++)
            {
                k.Box("Trestle", V(-1, 2.8f, 7.5f + i * 3.6f), V(0.45f, 5.6f, 0.45f), k.TimberBlock);
                k.Box("Trestle", V(-7.5f - i * 3.6f, 2.2f, 1), V(0.45f, 4.4f, 0.45f), k.TimberBlock);
                k.Beam(V(-2.4f, 5.4f, 7.5f + i * 3.6f), V(0.4f, 5.4f, 7.5f + i * 3.6f), 0.14f, k.TimberBlock, false);
            }
            k.LanternPost(V(-1, 5.8f, 9), 1.4f);
            k.LanternPost(V(-9, 4.6f, 1), 1.4f);
            // Stepped crates and a ramp, so the walkways can be reached without a perfect climb.
            for (int i = 0; i < 4; i++)
                k.Box("Crate", V(3.2f + i * 1.3f, 0.6f + i * 1.2f, 10), V(1.5f, 1.2f + i * 1.2f, 1.5f), k.TimberBlock);
            k.Box("Ramp", V(-6, 2.2f, 6.5f), V(5, 0.4f, 4), k.TimberBlock, true, SurfaceKind.Normal, Quaternion.Euler(0f, 20f, -22f));

            // ---- 2. FROZEN WATERFALL (north) ---------------------------------------------------
            // The landmark: a 20 m fall of ice you can climb, with ledges beside it for the way down.
            k.FrozenFall(V(4, 0, 38.5f), 0f, 12f, 22f, 9);
            k.Icicles(V(-2, 14.5f, 37f), V(10, 14.5f, 37f), 1.9f, 11);
            for (int i = 0; i < 6; i++)   // staggered ice ledges, the easy way up beside the fall
            {
                float x = 12.5f + (i % 2) * 2.2f;
                k.Box("Ice Ledge", V(x, 2.4f + i * 2.9f, 37.5f - i * 1.1f), V(3.4f, 0.5f, 2.4f), k.IceBlock);
                k.SnowCap(V(x, 2.65f + i * 2.9f, 37.5f - i * 1.1f), V(3.4f, 0, 2.4f), i);
                // A brace down to the rock below: these are ledges on the wall, not floating steps.
                k.Box("Ledge Brace", V(x + 1.2f, 1.2f + i * 2.9f, 38.4f - i * 1.1f), V(0.5f, 2.9f, 0.5f), k.ColdRock);
            }
            k.Box("Fall Basin", V(4, 0.1f, 34), V(15, 0.2f, 7), k.Ice, false, SurfaceKind.Slide);   // slick frozen pool
            k.Box("Shelf Behind Fall", V(4, 11f, 40.8f), V(13, 0.6f, 3f), k.IceBlock);                // hidden shelf
            k.LanternPost(V(10, 11.3f, 40.4f), 1.2f);

            // ---- 3. HIGH CLIFF NETWORK ---------------------------------------------------------
            // A ring of ledges at 9 to 16 m, joined by bridges and beams: the chase route above the floor.
            Vector3[] ledges =
            {
                V(-24, 9f, 30), V(-33, 11.5f, 9), V(-30, 13f, -16), V(2, 15f, -36),
                V(27, 13.5f, -18), V(33, 11f, 7), V(24, 9.5f, 28)
            };
            for (int i = 0; i < ledges.Length; i++)
            {
                k.Box("Cliff Ledge", ledges[i], V(6, 0.7f, 5), k.ColdRock);
                k.SnowCap(ledges[i] + V(0, 0.35f, 0), V(6, 0, 5), i + 2);
                k.Icicles(ledges[i] + V(-2.8f, -0.4f, 2.4f), ledges[i] + V(2.8f, -0.4f, 2.4f), 1.1f, i);
                if (i > 0) k.Bridge(ledges[i - 1] + V(0, 0.45f, 0), ledges[i] + V(0, 0.45f, 0));
                // A pillar down to the floor: every ledge can be climbed to, and dropped from.
                k.Box("Cliff Pillar", new Vector3(ledges[i].x, ledges[i].y * 0.5f, ledges[i].z + 1.5f),
                    V(1.6f, ledges[i].y, 1.6f), k.ColdRock);
            }
            k.Bridge(ledges[ledges.Length - 1] + V(0, 0.45f, 0), V(10.4f, 5.4f, 7));   // down onto the lodge roof
            k.Bridge(ledges[0] + V(0, 0.45f, 0), V(-1, 5.9f, 19));   // the long span home                     // down onto the north walkway

            // ---- 4. ICE CAVERNS (west) ---------------------------------------------------------
            // A tunnel right through a rock mass, with a second mouth, so it is a shortcut and not a trap.
            k.Box("Cavern Mass", V(-27, 6f, 2), V(14, 12, 16), k.ColdRock);
            k.RockFace(V(-27, 6f, 2), V(14, 12, 16), 31);
            k.Box("Tunnel Floor", V(-27, 0.6f, 2), V(16, 1.2f, 4.5f), k.Ice, true, SurfaceKind.Slide);
            k.Box("Tunnel Roof", V(-27, 3.4f, 2), V(16, 0.6f, 4.5f), k.IceBlock);
            for (int side = -1; side <= 1; side += 2)
                k.Box("Tunnel Wall", V(-27, 2f, 2 + side * 2.9f), V(16, 3, 1.4f), k.IceBlock);
            k.Icicles(V(-20, 3.1f, 0.2f), V(-20, 3.1f, 3.8f), 0.9f, 13);
            k.Icicles(V(-34, 3.1f, 0.2f), V(-34, 3.1f, 3.8f), 0.9f, 14);
            k.LanternPost(V(-27, 3.1f, 2));
            k.LanternPost(V(-22, 3.1f, 2));
            k.LanternPost(V(-32, 3.1f, 2));
            // Hidden ice cave above the tunnel: a crawl space with a crystal, reachable from two sides.
            k.Box("Cave Floor", V(-27, 7.4f, -5), V(7, 0.6f, 6), k.IceBlock);
            k.Box("Cave Roof", V(-27, 10.2f, -5), V(7, 0.5f, 6), k.IceBlock);
            k.Box("Cave Back", V(-30.2f, 8.8f, -5), V(0.8f, 3, 6), k.IceBlock);
            k.Crystals(V(-28.5f, 7.7f, -6), "#7FD2E6", 1.3f);
            k.Crystals(V(-25.5f, 7.7f, -3.6f), "#9ED4EC", 0.9f);
            for (int i = 0; i < 4; i++)   // holds up the outside of the mass
                k.Box("Rock Hold", V(-20.2f, 1.6f + i * 1.9f, -2 + (i % 2) * 3f), V(0.7f, 0.3f, 1.6f), k.ColdRock);

            // ---- 5. PINE FOREST (north west) ----------------------------------------------------
            for (int i = 0; i < 26; i++)
            {
                float a = i * 137.5f * Mathf.Deg2Rad, r = 4f + (i % 9) * 2.3f;
                var at = V(-24, 0, 24) + V(Mathf.Cos(a) * r, 0f, Mathf.Sin(a) * r * 0.85f);
                bool big = i % 3 == 0;
                k.Pine(at, big ? Mathf.Lerp(7f, 12f, (i % 7) / 7f) : Mathf.Lerp(2.5f, 5f, (i % 5) / 5f), i + 1, big);
            }
            // Platforms strung between the big pines: a climbing route up to the cliff ledges.
            Vector3[] perches = { V(-20, 5f, 20), V(-25, 7.5f, 25), V(-19, 10f, 27), V(-18.5f, 9.6f, 24) };
            for (int i = 0; i < perches.Length; i++)
            {
                k.Box("Pine Perch", perches[i], V(3, 0.35f, 3), k.TimberBlock);
                if (i > 0) k.Bridge(perches[i - 1] + V(0, 0.3f, 0), perches[i] + V(0, 0.3f, 0), 1f);
            }
            k.Bridge(perches[3] + V(0, 0.3f, 0), ledges[0] + V(0, 0.45f, 0));
            k.Vine(V(-22, 9.4f, 22), 4.2f);
            k.Vine(V(-16, 8.2f, 18), 3.6f);

            // ---- 6. ABANDONED FROZEN OUTPOST (south west) ---------------------------------------
            k.Box("Outpost Deck", V(-22, 1.2f, -20), V(14, 0.5f, 12), k.TimberBlock);
            k.DeckTrim(V(-22, 1.45f, -20), 12f);
            k.SnowCap(V(-22, 1.45f, -20), V(13, 0, 11), 7);
            for (int i = 0; i < 5; i++)   // collapsed roof beams, leaning and climbable
                k.Beam(V(-28 + i * 3f, 1.4f, -25.5f), V(-26 + i * 3f, 4.4f + (i % 2), -17f), 0.3f, k.TimberBlock, true);
            k.Box("Broken Wall", V(-28.5f, 3f, -20), V(0.6f, 4, 11), k.TimberBlock);
            k.Box("Broken Wall", V(-22, 2.6f, -25.6f), V(9, 3.2f, 0.6f), k.TimberBlock);
            // The watchtower: four levels, a ladder of beams, a lantern at the top.
            for (int i = 0; i < 4; i++)
            {
                float y = 2.2f + i * 3.2f;
                k.Box("Tower Floor", V(-15, y, -22), V(4.5f, 0.4f, 4.5f), k.TimberBlock);
                foreach (var c in new[] { V(-2, 0, -2), V(2, 0, -2), V(-2, 0, 2), V(2, 0, 2) })
                    k.Box("Tower Post", V(-15, y + 1.6f, -22) + c, V(0.4f, 3.2f, 0.4f), k.TimberBlock);
                k.Beam(V(-17.2f, y + 1.1f, -19.8f), V(-12.8f, y + 1.1f, -19.8f), 0.16f, k.TimberBlock, true);
            }
            k.Box("Tower Roof", V(-15, 14.6f, -22), V(5.5f, 0.4f, 5.5f), k.TimberBlock);
            k.SnowCap(V(-15, 14.8f, -22), V(5.5f, 0, 5.5f), 8);
            k.LanternPost(V(-15, 14.4f, -22));
            k.LanternPost(V(-18.5f, 1.45f, -16), 2.4f);
            k.Bridge(V(-15, 14.9f, -22), ledges[2] + V(0, 0.45f, 0));

            // ---- 7. SNOWY MOUNTAIN (south east) --------------------------------------------------
            // Stepped shoulders you can run up, with a lookout on top and a slide back down.
            for (int i = 0; i < 7; i++)
            {
                float y = 1.6f + i * 2.9f, inset = i * 1.6f;
                k.Box("Mountain Step", V(22 + inset * 0.4f, y * 0.5f, -22 + inset * 0.3f),
                    V(20 - inset * 1.6f, y, 18 - inset * 1.5f), k.ColdRock);
                k.SnowCap(V(22 + inset * 0.4f, y, -22 + inset * 0.3f), V(19 - inset * 1.6f, 0, 17 - inset * 1.5f), i + 20);
            }
            k.Box("Lookout", V(24.5f, 21f, -17.5f), V(7, 0.5f, 7), k.TimberBlock);
            k.DeckTrim(V(24.5f, 21.25f, -17.5f), 7f);
            foreach (var c in new[] { V(-3, 0, -3), V(3, 0, -3), V(-3, 0, 3), V(3, 0, 3) })
            {
                k.Box("Lookout Post", V(24.5f, 22.6f, -17.5f) + c, V(0.4f, 3.2f, 0.4f), k.TimberBlock);
                k.Beam(V(24.5f, 23.9f, -17.5f) + c, V(24.5f, 23.9f, -17.5f) + new Vector3(-c.x, 0, c.z), 0.14f, k.TimberBlock, false);
            }
            k.Box("Lookout Roof", V(24.5f, 24.3f, -17.5f), V(8, 0.4f, 8), k.TimberBlock);
            k.SnowCap(V(24.5f, 24.5f, -17.5f), V(8, 0, 8), 9);
            k.LanternPost(V(24.5f, 24.1f, -17.5f));
            k.LanternPost(V(21.6f, 21.25f, -14.6f), 2.2f);
            for (int i = 0; i < 5; i++) k.Pine(V(14 + i * 2.6f, 0, -31 + (i % 3) * 3f), 5f + (i % 3) * 2f, i + 40, i % 2 == 0);
            // The long ice slide: the quick way off the mountain, back towards the courtyard.
            k.Box("Ice Slide", V(13, 7.5f, -10), V(4.5f, 0.5f, 22), k.Ice, false, SurfaceKind.Slide,
                Quaternion.Euler(-19f, 24f, 0f));
            k.Bridge(V(24.5f, 21.4f, -21), ledges[4] + V(0, 0.45f, 0));

            // ---- the ice arch, over the middle of the canyon --------------------------------------
            k.IceArch(V(-6, 0, -12), 24f, 26f, 15f, 1.5f, 17);
            k.Crystals(V(-6, 0.3f, -12), "#7FD2E6", 1.1f);

            // ---- launch pads, spawns, menu --------------------------------------------------------
            k.LaunchPad(V(-4, 0.45f, -6), V(-24, 9.7f, 29));        // floor to the pine forest ledge
            k.LaunchPad(V(14, 0.1f, 14), V(10.4f, 5.6f, 2));        // floor to the lodge roof
            k.LaunchPad(V(-27, 1.3f, 8.6f), V(-15, 15f, -22));      // cavern top to the watchtower

            Vector3[] spawns =
            {
                V(-3, 0.5f, -3), V(3, 0.5f, -3), V(-3, 0.5f, 3), V(3, 0.5f, 3),
                V(0, 0.5f, 6), V(-6, 0.5f, 0), V(6, 0.5f, -6), V(0, 0.5f, -6)
            };
            k.Finish(player, creatures, spawns, V(1.4f, 1.1f, -7.4f),
                ("Canyon Loop", new[] { V(0, 0.5f, 0), V(-1, 6f, 13), V(-24, 9.7f, 30), V(-33, 11.6f, 9), V(-27, 1.3f, 2), V(0, 0.5f, 0) }),
                ("Summit Run", new[] { V(0, 0.5f, 0), V(14, 0.3f, 14), V(20, 1.8f, -8), V(24.5f, 21.5f, -17.5f), V(13, 7.8f, -10), V(0, 0.5f, 0) }));
        }
    }
}

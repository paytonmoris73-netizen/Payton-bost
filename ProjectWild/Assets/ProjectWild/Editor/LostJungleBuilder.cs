using ProjectWild.Core;
using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>The first map: a sunken jungle basin ringed by cliffs.</summary>
    public static class LostJungleBuilder
    {
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

        public static void Build(GameObject player, CreatureDefinition[] creatures)
        {
            var k = new LevelKit("LostJungle");
            k.Box("Ground", V(0, -0.5f, 0), V(56, 1, 56), k.Grass, false);

            // Cliff ring. Ledged and uneven at the foot, too smooth to climb out.
            for (int side = 0; side < 4; side++)
            {
                var turn = Quaternion.Euler(0f, side * 90f, 0f);
                k.Box("Cliff", turn * V(0, 7, 28.5f), V(58, 14, 1), k.DarkRock, false, SurfaceKind.Normal, turn);
                for (int i = -4; i <= 4; i++)
                    k.Boulder(turn * V(i * 6.4f, 0, 27.5f), 2.6f + Mathf.Abs(i % 3) * 0.5f, 3f + Mathf.Abs((i * 7 + side) % 4) * 1.4f,
                        i + 10 + side, k.DarkRock, false);
            }

            // Five giant trees with platforms at three heights.
            Vector3[] trees = { V(-10, 0, 8), V(9, 0, 10), V(12, 0, -8), V(-12, 0, -10), V(0, 0, 18) };
            float[] heights = { 9f, 8f, 10f, 7f, 13f };
            for (int i = 0; i < trees.Length; i++) k.Tree(trees[i], 1.3f, heights[i], i + 1);

            Vector3 deckA = V(-10, 3f, 8), deckB = V(9, 3f, 10), deckC = V(12, 5.5f, -8), deckD = V(-12, 4f, -10), deckE = V(0, 6f, 18);
            foreach (var d in new[] { deckA, deckB, deckC, deckD, deckE })
                k.Box("Deck", d + Vector3.down * 0.15f, V(4.4f, 0.3f, 4.4f), k.Wood);
            k.Box("Nest", V(0, 10f, 18), V(3.6f, 0.3f, 3.6f), k.Rope);      // hidden above the tallest canopy floor
            k.Box("Crow Nest", V(12, 8.5f, -8), V(3f, 0.25f, 3f), k.Wood);

            k.Bridge(deckA + V(2.2f, 0, 0), deckB + V(-2.2f, 0, 0));
            k.Bridge(deckB + V(1f, 0, -2.2f), deckC + V(-0.5f, 0, 2.2f));
            k.Bridge(deckA + V(-0.5f, 0, -2.2f), deckD + V(0, 0, 2.2f));
            k.Bridge(deckB + V(-2.2f, 0, 1.5f), deckE + V(2.2f, 0, -1f));

            // Branches to hop between levels.
            k.Beam(V(-9, 1.6f, 7), V(-5, 2.2f, 4), 0.4f, k.Bark, true);
            k.Beam(V(8, 1.4f, 9), V(5, 2.0f, 5), 0.4f, k.Bark, true);
            k.Beam(V(11, 3.4f, -7), V(7, 2.6f, -3), 0.45f, k.Bark, true);
            k.Beam(V(-11, 2.2f, -9), V(-7, 2.6f, -5), 0.45f, k.Bark, true);
            k.Beam(V(0, 8.2f, 17), V(3, 8.4f, 14), 0.35f, k.Bark, true);

            // Climbing crag with ledges.
            k.Box("Crag", V(-19, 3.5f, 0), V(4, 7, 8), k.Moss);
            k.Box("Ledge", V(-16.6f, 2f, -2), V(0.8f, 0.25f, 2f), k.Rock);
            k.Box("Ledge", V(-16.6f, 4.2f, 1.5f), V(0.8f, 0.25f, 2f), k.Rock);
            k.Box("Ledge", V(-16.6f, 5.8f, -1), V(0.8f, 0.25f, 2f), k.Rock);

            // Waterfall with a hidden grotto behind it: walk through the water.
            k.Box("Grotto Left", V(17.5f, 2f, 7), V(5, 4, 1), k.DarkRock);
            k.Box("Grotto Right", V(17.5f, 2f, 1), V(5, 4, 1), k.DarkRock);
            k.Box("Grotto Back", V(20.5f, 2f, 4), V(1, 4, 7), k.DarkRock);
            k.Box("Grotto Roof", V(17.5f, 4.25f, 4), V(7, 0.5f, 7), k.Moss);
            for (int i = 0; i < 9; i++) k.Decor(V(14.9f, 2.25f, 1.9f + i * 0.52f), V(0.06f, 4.5f, 0.32f), k.Water);
            k.Box("Treasure Stump", V(19, 0.4f, 4), V(0.9f, 0.8f, 0.9f), k.Wood);

            // Mud-slick slide from the high deck down to the clearing.
            k.Box("Slide", V(7f, 2.75f, -8), V(7.5f, 0.3f, 1.8f), k.Ice, false, SurfaceKind.Slide, Quaternion.Euler(0, 0, 35f));

            // Obstacles in the open ground.
            k.Box("Fallen Log", V(3, 0.45f, 2), V(5, 0.9f, 0.9f), k.Bark, true, SurfaceKind.Normal, Quaternion.Euler(0, 25, 0));
            k.Box("Fallen Log", V(-5, 0.35f, -4), V(4, 0.7f, 0.7f), k.Bark, true, SurfaceKind.Normal, Quaternion.Euler(0, -40, 0));
            k.Boulder(V(-3, 0, 9), 1.3f, 1.6f, 4);
            k.Boulder(V(6, 0, -14), 1.8f, 2.4f, 5);
            k.Boulder(V(-16, 0, 15), 2f, 3f, 6);
            k.Box("Bounce Fungus", V(-3, 1.4f, -15), V(3, 2.8f, 0.6f), k.Bounce, false, SurfaceKind.Bouncy);
            k.Box("Bounce Fungus", V(3, 1.4f, -18), V(3, 2.8f, 0.6f), k.Bounce, false, SurfaceKind.Bouncy);

            k.Vine(V(-3, 9, 6), 6.5f);
            k.Vine(V(2.5f, 9.5f, 9), 6.8f);
            k.Vine(V(3, 11, -8), 7.5f);

            k.LaunchPad(V(-6, 0, -12), V(-12, 4.4f, -10), 2.5f);
            k.LaunchPad(V(6, 0, 3), V(9, 3.4f, 10), 2.5f);
            k.LaunchPad(V(0, 0, 12), V(0, 6.4f, 18), 2f);

            k.Finish(player, creatures,
                new[] { V(0, 0, -2), V(-2, 0, -2), V(2, 0, -2), V(0, 0, -4), V(-4, 0, 0), V(4, 0, 0) },
                V(1.2f, 1.1f, -0.8f));
        }
    }
}

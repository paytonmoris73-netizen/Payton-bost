using ProjectWild.Core;
using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>Greybox-style test course: one station per mechanic plus two timed routes.</summary>
    public static class MovementLabBuilder
    {
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

        public static void Build(GameObject player, CreatureDefinition[] creatures)
        {
            var k = new LevelKit("MovementLab");
            k.Ground(V(0, 0, 10), 50, 60);
            k.Plants(V(-23, 0, 10), 4, 56, 300, 8);
            k.Plants(V(23, 0, 10), 4, 56, 300, 9);
            k.Horizon();
            k.TreeLine(V(0, 0, 10), 25, 30, 46, 6);
            for (int m = 5; m <= 30; m += 5) k.Decor(V(0, 0.005f, m), V(6, 0.01f, 0.1f), k.Rope); // distance marks

            // Walls of 1, 2, 3 and 5 metres: left row.
            float[] walls = { 1f, 2f, 3f, 5f };
            for (int i = 0; i < walls.Length; i++)
                k.Box("Wall " + walls[i] + "m", V(-10, walls[i] * 0.5f, 3 + i * 4), V(3, walls[i], 0.5f), k.Rock);
            k.Box("Smooth Wall (no grip)", V(-15, 1.5f, 3), V(3, 3, 0.5f), k.DarkRock, false);

            // Climbing tower with alternating ledges.
            k.Box("Tower", V(-18, 4, 14), V(3, 8, 3), k.Moss);
            for (int i = 1; i <= 7; i++)
                k.Box("Hold", V(-18 + (i % 2 == 0 ? 0.8f : -0.8f), i, 12.35f), V(0.6f, 0.12f, 0.3f), k.Wood);

            // Tree branches.
            k.Tree(V(-20, 0, 26), 1.2f, 9f, 2);
            for (int i = 0; i < 6; i++)
                k.Beam(V(-19, 1.2f + i, 26), V(-19 + 3f * Mathf.Cos(i), 1.3f + i, 26 + 3f * Mathf.Sin(i)), 0.3f, k.Bark, true);

            // Platforms with growing gaps: 1, 2, 3, 4 m.
            float x = 8f;
            float[] gaps = { 0f, 1f, 2f, 3f, 4f };
            float z = 3f;
            foreach (float gap in gaps)
            {
                z += gap + 2f;
                k.Box("Gap Platform", V(x, 0.5f, z - 1f), V(2.5f, 1f, 2f), k.Wood);
            }

            // Wall push corridor: alternate sides.
            for (int i = 0; i < 6; i++)
                k.Box("Push Wall", V(15 + (i % 2 == 0 ? -1.6f : 1.6f), 1.5f, 5 + i * 2.5f), V(0.4f, 3, 2.2f), k.Bounce, false, SurfaceKind.Bouncy);

            // Obstacle slalom: vault the low ones, round the tall ones.
            for (int i = 0; i < 7; i++)
            {
                if (i % 2 == 0) k.Box("Vault", V(3.5f, 0.3f + i * 0.04f, 8 + i * 3), V(2.5f, 0.6f + i * 0.08f, 0.5f), k.Bark);
                else k.Box("Post", V(3.5f + (i % 4 == 1 ? -0.8f : 0.8f), 1.2f, 8 + i * 3), V(0.6f, 2.4f, 0.6f), k.Bark);
            }

            // Ice strip and a slope.
            k.Box("Ice Strip", V(-4, 0.02f, 14), V(2.5f, 0.04f, 10), k.Ice, false, SurfaceKind.Slide);
            k.Box("Ramp", V(-4, 1.2f, 23), V(2.5f, 0.3f, 5), k.Ice, false, SurfaceKind.Slide, Quaternion.Euler(-28, 0, 0));

            // Vine crossing and launch pad.
            k.Box("Swing Start", V(-2, 1f, 29), V(3, 2, 2), k.Rock);
            k.Box("Swing End", V(-2, 1f, 39), V(3, 2, 2), k.Rock);
            k.Vine(V(-2, 9, 32), 6.2f);
            k.Vine(V(-2, 9, 36), 6.2f);
            k.LaunchPad(V(-8, 0, 30), V(-8, 0, 38), 3f);

            k.Finish(player, creatures, new[] { V(0, 0, 0), V(-2, 0, 0), V(2, 0, 0) }, V(1.2f, 1.1f, 1.2f),
                ("Gap Run", new[] { V(8, 1.0f, 2.2f), V(8, 1.8f, 7), V(8, 1.8f, 15), V(8, 1.8f, 25), V(3, 1f, 30) }),
                ("Wall Chain", new[] { V(15, 0.8f, 2), V(15, 1.2f, 10), V(15, 1.2f, 20), V(10, 0.8f, 22) }));
        }
    }
}

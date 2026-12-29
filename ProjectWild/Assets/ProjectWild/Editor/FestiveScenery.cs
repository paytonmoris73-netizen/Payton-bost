using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// Winter holiday dressing for the lobby: a lit tree, strung lights, wreaths, garlands,
    /// gifts, candy posts and snow folk. All of it is merged decoration except the pieces
    /// you are meant to climb, which get their own collider.
    /// </summary>
    public partial class LevelKit
    {
        Material paving, festiveRed, festiveGreen, gold;

        public Material Paving => paving != null ? paving : paving = ProjectBuilder.Stylized("Paving", "#98A1B2");
        public Material FestiveRed => festiveRed != null ? festiveRed : festiveRed = ProjectBuilder.Stylized("FestiveRed", "#C0414E");
        public Material FestiveGreen => festiveGreen != null ? festiveGreen : festiveGreen = ProjectBuilder.Stylized("FestiveGreen", "#2E7A4E");
        public Material Gold => gold != null ? gold : gold = ProjectBuilder.Stylized("Gold", "#F2C65C", 0.5f, 0.3f);

        static readonly string[] BaubleHex = { "#E2524F", "#F2C65C", "#5FB7E8", "#E07FC0", "#8FD66B" };

        /// <summary>A lit evergreen. The trunk and four stub branches are climbable; the needles are not.</summary>
        public void ChristmasTree(Vector3 foot, float height, int seed)
        {
            var random = new System.Random(seed);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);

            var trunk = Saved("FestiveTrunk", () => Shape
                .Lathe(new[] { 1f, 0.82f, 0.6f, 0.38f }, new[] { 0f, 0.35f, 0.72f, 1f }, 9, 0.05f, seed)
                .Paint(v => Color.Lerp(Hex("#4A3426"), Hex("#7A5B45"), Mathf.Clamp01(v.y * 0.6f + 0.4f))));
            Convex("Tree Trunk", trunk, Timber, foot, new Vector3(height * 0.075f, height * 0.92f, height * 0.075f), 0f, true);

            var cone = Saved("FestiveCone", () => Shape.Lathe(new[] { 1f, 0.72f, 0f }, new[] { 0f, 0.45f, 1f }, 10).Faceted());
            var ball = Shape.Ball(7, 5);

            int tiers = Mathf.Clamp(Mathf.RoundToInt(height * 0.7f), 4, 7);
            for (int i = 0; i < tiers; i++)
            {
                float t = i / (float)(tiers - 1);
                float y = height * 0.16f + t * height * 0.72f;
                float radius = Mathf.Lerp(height * 0.30f, height * 0.07f, t);
                float thick = Mathf.Lerp(height * 0.22f, height * 0.10f, t);
                var at = foot + new Vector3(0f, y, 0f);
                var spin = Quaternion.Euler(0f, Next(0f, 360f), 0f);

                Put(Snow, Shape.Lathe(new[] { 1f, 0.72f, 0f }, new[] { 0f, 0.45f, 1f }, 10).Faceted(),
                    at, spin, new Vector3(radius, thick, radius), Hex("#2C6B48") * Mathf.Lerp(0.8f, 1.1f, t));
                // Snow settles on the upper face of each tier.
                Put(Snow, Shape.Lathe(new[] { 1f, 0.7f, 0f }, new[] { 0f, 0.4f, 1f }, 10).Faceted(),
                    at + new Vector3(0f, thick * 0.34f, 0f), spin,
                    new Vector3(radius * 0.86f, thick * 0.5f, radius * 0.86f), Hex("#F4F8FF"));

                // Baubles and bulbs hang around the rim of the tier.
                int count = Mathf.Max(3, 8 - i);
                for (int b = 0; b < count; b++)
                {
                    float angle = (b / (float)count) * 360f + Next(-12f, 12f);
                    var out3 = Quaternion.Euler(0f, angle, 0f) * Vector3.forward;
                    var rim = at + out3 * radius * Next(0.6f, 0.9f) - new Vector3(0f, thick * 0.1f, 0f);
                    Put(Snow, ball, rim, Quaternion.identity, Vector3.one * Next(0.06f, 0.1f) * height * 0.1f,
                        Hex(BaubleHex[random.Next(BaubleHex.Length)]));
                    Put(Lantern, ball, rim + out3 * 0.12f + Vector3.up * 0.08f, Quaternion.identity,
                        Vector3.one * height * 0.006f, Hex(b % 2 == 0 ? "#FFD79A" : "#FFF0CF"));
                }

                if (i < 4)
                {
                    // A stub branch you can grip, so the tree is a climbing route and not scenery.
                    var dir = Quaternion.Euler(0f, 90f * i + 35f, 0f) * Vector3.forward;
                    Beam(at, at + dir * radius * 0.8f + Vector3.up * 0.1f, 0.12f, Timber, true);
                }
            }

            // The star.
            var top = foot + new Vector3(0f, height * 0.94f, 0f);
            Put(Lantern, ball, top, Quaternion.identity, Vector3.one * height * 0.035f, Hex("#FFDE8A"));
            for (int s = 0; s < 5; s++)
                Put(Lantern, ball, top + Quaternion.Euler(0f, 0f, s * 72f) * Vector3.up * height * 0.055f,
                    Quaternion.Euler(0f, 0f, s * 72f), new Vector3(height * 0.012f, height * 0.03f, height * 0.012f),
                    Hex("#FFD36B"));

            Shadow(foot, height * 0.32f, 0.5f);
        }

        /// <summary>A sagging string of bulbs between two points.</summary>
        public void StringLights(Vector3 a, Vector3 b, int bulbs, float sag)
        {
            var ball = Shape.Ball(6, 4);
            Vector3 Point(float t)
            {
                var straight = Vector3.Lerp(a, b, t);
                return straight - Vector3.up * (sag * 4f * t * (1f - t));
            }
            int segments = Mathf.Max(bulbs, 6);
            for (int i = 0; i < segments; i++)
                Beam(Point(i / (float)segments), Point((i + 1) / (float)segments), 0.025f, Rope, false);
            for (int i = 1; i < bulbs; i++)
            {
                var at = Point(i / (float)bulbs) - Vector3.up * 0.07f;
                Put(Lantern, ball, at, Quaternion.identity, new Vector3(0.05f, 0.07f, 0.05f),
                    Hex(BaubleHex[i % BaubleHex.Length]) * 1.3f);
            }
        }

        /// <summary>A needle wreath with a bow, flat against a wall.</summary>
        public void Wreath(Vector3 at, float yaw, float radius)
        {
            var turn = Quaternion.Euler(0f, yaw, 0f);
            var ball = Shape.Ball(6, 4);
            for (int i = 0; i < 16; i++)
            {
                float angle = i / 16f * Mathf.PI * 2f;
                var on = at + turn * new Vector3(Mathf.Cos(angle) * radius, Mathf.Sin(angle) * radius, 0f);
                Put(Snow, ball, on, turn, Vector3.one * radius * 0.42f,
                    Hex(i % 4 == 0 ? "#3E8A58" : "#2C6B48"));
            }
            var bow = at + turn * new Vector3(0f, -radius, 0f);
            Put(Snow, ball, bow, turn, new Vector3(radius * 0.7f, radius * 0.4f, radius * 0.3f), Hex("#C0414E"));
        }

        /// <summary>A garland draped along a rail.</summary>
        public void Garland(Vector3 a, Vector3 b, int seed)
        {
            var random = new System.Random(seed);
            var ball = Shape.Ball(6, 4);
            int steps = Mathf.Max(6, Mathf.RoundToInt(Vector3.Distance(a, b) * 2.5f));
            for (int i = 0; i <= steps; i++)
            {
                float t = i / (float)steps;
                var at = Vector3.Lerp(a, b, t) - Vector3.up * (0.12f * 4f * t * (1f - t));
                Put(Snow, ball, at, Quaternion.identity, new Vector3(0.14f, 0.1f, 0.14f),
                    Hex(i % 5 == 0 ? "#3E8A58" : "#2C6B48"));
                if (i % 4 == 2)
                    Put(Snow, ball, at - Vector3.up * 0.08f, Quaternion.identity, Vector3.one * 0.06f,
                        Hex(BaubleHex[random.Next(BaubleHex.Length)]));
            }
        }

        /// <summary>A wrapped gift box with a ribbon cross.</summary>
        public void Gift(Vector3 foot, float size, int seed)
        {
            var random = new System.Random(seed);
            var paper = Hex(BaubleHex[random.Next(BaubleHex.Length)]);
            var ribbon = Hex(random.Next(2) == 0 ? "#F2C65C" : "#FFFFFF");
            float yaw = (float)random.NextDouble() * 60f - 30f;
            var turn = Quaternion.Euler(0f, yaw, 0f);
            var centre = foot + new Vector3(0f, size * 0.5f, 0f);
            var box = Shape.RoundBox(Vector3.one, 0.06f, 6, 4);
            Put(Snow, box, centre, turn, Vector3.one * size, paper);
            Put(Snow, box, centre, turn, new Vector3(size * 1.03f, size * 1.03f, size * 0.2f), ribbon);
            Put(Snow, box, centre, turn, new Vector3(size * 0.2f, size * 1.03f, size * 1.03f), ribbon);
            Put(Snow, Shape.Ball(6, 4), centre + new Vector3(0f, size * 0.52f, 0f), turn,
                new Vector3(size * 0.3f, size * 0.2f, size * 0.3f), ribbon);
            // Snow has drifted against the box.
            Put(Snow, Shape.Ball(6, 4), foot + new Vector3(0f, size * 0.04f, 0f), turn,
                new Vector3(size * 0.8f, size * 0.14f, size * 0.8f), Hex("#EFF5FF"));
        }

        /// <summary>A striped post you can climb, with a lantern on top.</summary>
        public void CandyPost(Vector3 foot, float height)
        {
            Box("Candy Post", foot + new Vector3(0f, height * 0.5f, 0f), new Vector3(0.22f, height, 0.22f), FestiveRed);
            int bands = Mathf.Max(3, Mathf.RoundToInt(height * 1.6f));
            var band = Shape.RoundBox(Vector3.one, 0.1f, 6, 4);
            for (int i = 0; i < bands; i++)
            {
                float y = (i + 0.5f) / bands * height;
                Put(Snow, band, foot + new Vector3(0f, y, 0f), Quaternion.Euler(0f, 0f, 24f),
                    new Vector3(0.245f, height / bands * 0.5f, 0.245f), Hex("#F7FAFF"));
            }
            LanternPost(foot + new Vector3(0f, height, 0f));
            Shadow(foot, 0.4f, 0.3f);
        }

        /// <summary>Three stacked snowballs, a carrot and a bucket hat.</summary>
        public void SnowFolk(Vector3 foot, float height, int seed)
        {
            var ball = Shape.Ball(8, 6, 0.08f, seed);
            float r = height * 0.26f;
            Put(Snow, ball, foot + new Vector3(0f, r, 0f), Quaternion.identity, Vector3.one * r, Hex("#F4F8FF"));
            Put(Snow, ball, foot + new Vector3(0f, r * 2.5f, 0f), Quaternion.identity, Vector3.one * r * 0.74f, Hex("#F7FAFF"));
            var head = foot + new Vector3(0f, r * 3.7f, 0f);
            Put(Snow, ball, head, Quaternion.identity, Vector3.one * r * 0.52f, Hex("#FBFDFF"));
            var eye = Shape.Ball(5, 4);
            Put(Snow, eye, head + new Vector3(-0.09f, 0.06f, -r * 0.44f), Quaternion.identity, Vector3.one * 0.035f, Hex("#2B3242"));
            Put(Snow, eye, head + new Vector3(0.09f, 0.06f, -r * 0.44f), Quaternion.identity, Vector3.one * 0.035f, Hex("#2B3242"));
            Put(Snow, Shape.Lathe(new[] { 1f, 0.5f, 0f }, new[] { 0f, 0.5f, 1f }, 6).Faceted(),
                head + new Vector3(0f, 0f, -r * 0.5f), Quaternion.Euler(-90f, 0f, 0f),
                new Vector3(0.06f, 0.28f, 0.06f), Hex("#E8832F"));
            Put(Snow, Shape.RoundBox(Vector3.one, 0.1f, 6, 4), head + new Vector3(0f, r * 0.52f, 0f),
                Quaternion.identity, new Vector3(r * 0.7f, r * 0.45f, r * 0.7f), Hex("#39404F"));
            Put(Snow, Shape.RoundBox(Vector3.one, 0.1f, 6, 4), head + new Vector3(0f, r * 0.34f, 0f),
                Quaternion.identity, new Vector3(r * 1.05f, r * 0.1f, r * 1.05f), Hex("#39404F"));
            Beam(foot + new Vector3(r * 0.5f, r * 2.5f, 0f), foot + new Vector3(r * 1.5f, r * 3.2f, 0f), 0.05f, Timber, false);
            Beam(foot + new Vector3(-r * 0.5f, r * 2.5f, 0f), foot + new Vector3(-r * 1.5f, r * 3.1f, 0f), 0.05f, Timber, false);
            Shadow(foot, r * 1.3f, 0.4f);
        }
    }
}

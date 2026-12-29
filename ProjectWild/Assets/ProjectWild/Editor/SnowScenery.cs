using ProjectWild.Core;
using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// The Frostfall set: snow, ice, pines and lantern-lit timber. Everything here is built from the same
    /// vertex coloured shapes as the jungle, so one material covers a whole area and draw calls stay low.
    /// </summary>
    public partial class LevelKit
    {
        Material snowMat, iceMat, lanternMat, timberMat, snowBlock, iceBlock, timberBlock, coldRock;

        public Material Snow => snowMat != null ? snowMat : snowMat = ProjectBuilder.Stylized("Snow", "#FFFFFF", 0f, 0.1f);
        /// <summary>Thick glacier ice. The kit's <see cref="Ice"/> is the slippery slide surface instead.</summary>
        public Material Glacier => iceMat != null ? iceMat : iceMat = ProjectBuilder.Stylized("Glacier", "#FFFFFF", 0.25f, 0.55f);
        public Material Lantern => lanternMat != null ? lanternMat : lanternMat = ProjectBuilder.Stylized("Lantern", "#FFFFFF", 1f, 0f);
        public Material Timber => timberMat != null ? timberMat : timberMat = ProjectBuilder.Stylized("Timber", "#FFFFFF", 0f, 0.12f);

        // Decoration above carries its colour in the vertices. Blocks below carry it in the material,
        // because Box bakes only light and shade into its vertices.
        public Material SnowBlock => snowBlock != null ? snowBlock : snowBlock = ProjectBuilder.Stylized("SnowBlock", "#E4EDF9", 0f, 0.1f);
        public Material IceBlock => iceBlock != null ? iceBlock : iceBlock = ProjectBuilder.Stylized("IceBlock", "#7FBEDE", 0.18f, 0.5f);
        public Material TimberBlock => timberBlock != null ? timberBlock : timberBlock = ProjectBuilder.Stylized("TimberBlock", "#8C6239", 0f, 0.12f);
        public Material ColdRock => coldRock != null ? coldRock : coldRock = ProjectBuilder.Stylized("ColdRock", "#5C6B80", 0f, 0.12f);

        /// <summary>
        /// A snow-covered pine. Trunks over 4 m get a climbable collider; the needles never do, so a pine
        /// is a climb up the middle rather than a ladder on its outside.
        /// </summary>
        public void Pine(Vector3 foot, float height, int seed, bool climbable = true)
        {
            var random = new System.Random(seed * 31 + 7);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            float radius = Mathf.Max(0.16f, height * 0.045f);

            if (climbable && height >= 4f)
            {
                var trunk = Saved("PineTrunk", () =>
                    Shape.Lathe(new[] { 1.4f, 1f, 0.8f, 0.6f }, new[] { 0f, 0.12f, 0.55f, 1f }, 10, 0.06f, 5)
                        .Paint(v => Color.Lerp(Hex("#3E332B"), Hex("#6A5848"), Noise(Mathf.Atan2(v.z, v.x) * 4f, v.y * 4f))));
                Convex("Pine Trunk", trunk, Paint, foot, new Vector3(radius, height, radius), seed * 53f, true);
            }
            else
            {
                var stem = Shape.Lathe(new[] { 1.2f, 0.7f }, new[] { 0f, 1f }, 7);
                Put(Paint, stem, foot, Quaternion.identity, new Vector3(radius, height, radius), Hex("#4A3C32"));
            }
            Shadow(foot, Mathf.Max(1.1f, height * 0.26f), 0.3f);

            // Tiers of needles, each capped with snow. Wider at the bottom, like a real spruce.
            var tier = Shape.Lathe(new[] { 1f, 0.72f, 0.3f, 0.01f }, new[] { 0f, 0.3f, 0.7f, 1f }, 9).Faceted();
            var cap = Shape.Lathe(new[] { 1f, 0.66f, 0.26f, 0.01f }, new[] { 0f, 0.32f, 0.72f, 1f }, 9).Faceted();
            int tiers = Mathf.Clamp(Mathf.RoundToInt(height * 0.5f), 3, 7);
            for (int i = 0; i < tiers; i++)
            {
                float t = (float)i / (tiers - 1);
                float y = height * (0.2f + t * 0.82f);
                float spread = Mathf.Lerp(height * 0.3f, height * 0.08f, t) * Next(0.92f, 1.08f);
                float tall = Mathf.Lerp(height * 0.26f, height * 0.16f, t);
                var at = foot + new Vector3(Next(-0.05f, 0.05f), y, Next(-0.05f, 0.05f));
                Put(Paint, tier, at, Quaternion.Euler(0f, Next(0f, 360f), 0f), new Vector3(spread, tall, spread),
                    Color.Lerp(Hex("#23423F"), Hex("#39665A"), t * 0.8f + Next(0f, 0.2f)));
                Put(Snow, cap, at + Vector3.up * tall * 0.16f, Quaternion.Euler(0f, Next(0f, 360f), 0f),
                    new Vector3(spread * 0.93f, tall * 0.82f, spread * 0.93f), Hex("#F2F7FD"));
            }
        }

        /// <summary>A frozen waterfall: fluted columns of ice down a face. Solid, and climbable by the flutes.</summary>
        public void FrozenFall(Vector3 foot, float yaw, float width, float height, int seed)
        {
            var turn = Quaternion.Euler(0f, yaw, 0f);
            int columns = Mathf.Max(4, Mathf.RoundToInt(width / 0.9f));
            var sheet = new Shape();
            Color deep = Hex("#2E6FA8"), mid = Hex("#5EA8D8"), pale = Hex("#CDEBFA");

            for (int c = 0; c < columns; c++)
            {
                float u = -width * 0.5f + width * (c + 0.5f) / columns;
                float bulge = 0.25f + Noise(c * 1.3f, seed) * 0.45f;
                float top = height * (0.86f + Noise(c * 0.7f + 3f, seed) * 0.14f);
                var flute = Shape.Lathe(new[] { 1f, 0.95f, 0.82f, 0.74f, 0.7f }, new[] { 0f, 0.22f, 0.55f, 0.86f, 1f }, 9).Faceted();
                var tinted = new Shape();
                tinted.Add(flute, Vector3.zero, new Vector3(width / columns * 0.78f, top, bulge * 2f), Color.white);
                tinted.Paint(v =>
                {
                    float t = Mathf.Clamp01(v.y / top);
                    Color ice = Color.Lerp(deep, mid, Mathf.Clamp01(t * 1.5f + Noise(v.x * 4f, v.y) * 0.5f));
                    return Color.Lerp(ice, pale, Mathf.Clamp01((Noise(v.x * 9f + c, v.y * 0.8f) - 0.45f) * 2.6f));
                });
                sheet.Add(tinted, turn * new Vector3(u, 0f, 0f) + foot, turn, Vector3.one, Color.white);
                // Snow settles on the lip where the water froze mid-fall.
                Put(Snow, Shape.Ball(7, 5, 0.2f, c), foot + turn * new Vector3(u, top, 0f), turn,
                    new Vector3(width / columns * 0.95f, 0.5f, bulge * 2.2f), Hex("#F2F8FF"));
            }
            var go = Place("FrozenFall", sheet, Glacier, Vector3.zero);
            var collider = go.AddComponent<MeshCollider>();
            collider.sharedMesh = go.GetComponent<MeshFilter>().sharedMesh;   // concave: static scenery only
            Surface(go, SurfaceKind.Normal, true);

            // Broken ice and a frozen pool at the foot.
            var chunk = Shape.Ball(7, 5, 0.3f, seed).Faceted();
            var random = new System.Random(seed);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            for (int i = 0; i < columns * 2; i++)
                Put(Glacier, chunk, foot + turn * new Vector3(Next(-0.6f, 0.6f) * width, 0f, Next(0.2f, 1.9f)),
                    Quaternion.Euler(Next(-20f, 20f), Next(0f, 360f), Next(-20f, 20f)),
                    Vector3.one * Next(0.35f, 1.1f), Color.Lerp(mid, pale, Next(0f, 1f)));
            var pool = Shape.Lathe(new[] { 1f, 0.97f }, new[] { 0f, 1f }, 26, 0.09f, seed);
            Put(Glacier, pool, foot + turn * new Vector3(0f, 0.01f, 1.6f), turn, new Vector3(width * 0.8f, 0.02f, 3.2f), Hex("#9ED4EC"));
        }

        /// <summary>Icicles hanging from a lip. Decoration only: nothing to catch a hand on.</summary>
        public void Icicles(Vector3 from, Vector3 to, float drop, int seed)
        {
            var spike = Shape.Lathe(new[] { 0.5f, 0.3f, 0.01f }, new[] { 0f, 0.55f, 1f }, 6).Faceted();
            int count = Mathf.Max(3, Mathf.RoundToInt(Vector3.Distance(from, to) / 0.4f));
            for (int i = 0; i < count; i++)
            {
                float t = (i + 0.5f) / count;
                float length = drop * (0.35f + Hash(i, seed) * 0.95f);
                Put(Glacier, spike, Vector3.Lerp(from, to, t), Quaternion.Euler(180f, 0f, 0f),
                    new Vector3(0.16f + Hash(i, 2) * 0.12f, length, 0.16f + Hash(i, 2) * 0.12f), Hex("#BEE4F6"));
            }
        }

        /// <summary>A natural arch of ice and rock: the map's landmark, climbable over the top.</summary>
        public void IceArch(Vector3 centre, float yaw, float span, float height, float thickness, int seed)
        {
            var turn = Quaternion.Euler(0f, yaw, 0f);
            const int steps = 9;
            var previous = Vector3.zero;
            for (int i = 0; i <= steps; i++)
            {
                float t = (float)i / steps, a = Mathf.PI * t;
                var at = centre + turn * new Vector3(-Mathf.Cos(a) * span * 0.5f, Mathf.Sin(a) * height, 0f);
                float width = thickness * (1.25f - Mathf.Sin(a) * 0.4f);
                if (i > 0)
                {
                    var mid = (previous + at) * 0.5f;
                    var along = at - previous;
                    var block = Box("Arch", mid, new Vector3(along.magnitude * 1.1f, width, thickness * 1.6f),
                        Glacier, true, SurfaceKind.Normal, Quaternion.LookRotation(Vector3.Cross(along, Vector3.up), along));
                    block.GetComponent<MeshRenderer>().enabled = false;   // the collider; the shell below is the look
                    var shell = Shape.Ball(9, 7, 0.22f, seed + i).Faceted();
                    Put(Glacier, shell, mid, Quaternion.LookRotation(along), new Vector3(width * 1.5f, width * 1.5f, along.magnitude * 1.2f),
                        Color.Lerp(Hex("#3F82B8"), Hex("#CDEBFA"), 0.3f + Hash(i, seed) * 0.5f));
                    Put(Snow, shell, mid + Vector3.up * width * 0.55f, Quaternion.LookRotation(along),
                        new Vector3(width * 1.25f, width * 0.5f, along.magnitude * 1.15f), Hex("#F4F9FF"));
                }
                previous = at;
            }
        }

        /// <summary>A snow drift: soft mounds that break up flat ground. No collision, ankle deep.</summary>
        public void Drift(Vector3 at, float radius, int seed)
        {
            var mound = Shape.Ball(7, 5, 0.14f, seed);
            var random = new System.Random(seed);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            for (int i = 0; i < 4; i++)
                Put(Snow, mound, at + new Vector3(Next(-radius, radius), -0.1f, Next(-radius, radius)), Quaternion.identity,
                    new Vector3(Next(0.8f, 1.9f) * radius, Next(0.3f, 0.75f), Next(0.8f, 1.9f) * radius), Hex("#F7FAFF"));
        }

        /// <summary>Lays snow on top of a block, so wood and rock read as snow covered.</summary>
        public void SnowCap(Vector3 top, Vector3 size, int seed = 0)
        {
            var slab = Shape.RoundBox(new Vector3(size.x, 0.22f, size.z), 0.1f);
            Put(Snow, slab, top + Vector3.up * 0.06f, Quaternion.identity, Vector3.one, Hex("#F6FAFF"));
            var lump = Shape.Ball(6, 4, 0.25f, seed).Faceted();
            for (int i = 0; i < 3; i++)
                Put(Snow, lump, top + new Vector3((Hash(i, seed) - 0.5f) * size.x, 0.1f, (Hash(i, seed + 5) - 0.5f) * size.z),
                    Quaternion.identity, new Vector3(size.x * 0.35f, 0.2f, size.z * 0.35f), Hex("#FFFFFF"));
        }

        /// <summary>A hanging lantern on a post or beam: the only warm light in Frostfall.</summary>
        public void LanternPost(Vector3 at, float height = 0f)
        {
            if (height > 0f)
            {
                var post = Shape.Lathe(new[] { 0.5f, 0.42f }, new[] { 0f, 1f }, 7);
                Put(Timber, post, at, Quaternion.identity, new Vector3(0.18f, height, 0.18f), Hex("#6B5138"));
            }
            Vector3 lamp = at + Vector3.up * (height > 0f ? height : 0f);
            var cage = Shape.Lathe(new[] { 0.15f, 0.5f, 0.5f, 0.3f }, new[] { 0f, 0.18f, 0.78f, 1f }, 6).Faceted();
            Put(Timber, cage, lamp, Quaternion.identity, new Vector3(0.3f, 0.42f, 0.3f), Hex("#4A3828"));
            Put(Lantern, Shape.Ball(8, 6), lamp + Vector3.up * 0.2f, Quaternion.identity, Vector3.one * 0.22f, Hex("#FFC271"));
            // A pool of warm light on whatever is under it, since there is no real light in the scene.
            if (height > 0f)
            {
                var glow = Shape.Lathe(new[] { 0.5f, 0.5f }, new[] { 0f, 0.01f }, 12);
                Put(Lantern, glow, lamp + Vector3.down * (height - 0.02f), Quaternion.identity,
                    new Vector3(2.2f, 1f, 2.2f), new Color(0.34f, 0.22f, 0.09f));
            }
        }
    }
}
